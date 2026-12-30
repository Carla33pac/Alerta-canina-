import {
  collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp,
  setDoc, Timestamp, updateDoc, where, writeBatch, type Unsubscribe
} from 'firebase/firestore';
import {
  FIELD_LIMITS, type DogReport, type ListScope, type ModerationReason, type ModerationRequest,
  type ModerationStatus, type ReportCategory, type ReportDraft, type ReportStatus,
  type ReportUpdate, type RiskLevel, type VoteAction
} from '../types/alert';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { isWithinUruguay, roundTo100m } from './geo';
import { inspectPublicText, sanitizeSingleLine, validateReportText } from './privacy';

const REPORTS='reports', UPDATES='reportUpdates', MODERATION='moderationRequests';
function makeId(prefix:string){return prefix+'_'+(crypto.randomUUID?.().replace(/-/g,'').slice(0,20)||Math.random().toString(36).slice(2)+Date.now());}
function mapReport(id:string,d:any):DogReport {
 return {id,category:d.category as ReportCategory,riskLevel:d.riskLevel as RiskLevel,behaviorSummary:String(d.behaviorSummary||''),zoneLabel:String(d.zoneLabel||''),lat:Number(d.lat),lng:Number(d.lng),locationPrecisionM:Number(d.locationPrecisionM||100),animalPresent:Boolean(d.animalPresent),injuryOccurred:Boolean(d.injuryOccurred),status:d.status as ReportStatus,stillThereCount:Number(d.stillThereCount||0),notSeenCount:Number(d.notSeenCount||0),createdAt:d.createdAt as Timestamp,updatedAt:d.updatedAt as Timestamp,lastConfirmedAt:d.lastConfirmedAt as Timestamp,expiresAt:d.expiresAt as Timestamp,resolutionNote:typeof d.resolutionNote==='string'?d.resolutionNote:undefined,moderatedAt:d.moderatedAt as Timestamp|undefined};
}
function mapUpdate(id:string,d:any):ReportUpdate{return {id,reportId:String(d.reportId||''),action:d.action,note:typeof d.note==='string'?d.note:undefined,createdAt:d.createdAt as Timestamp};}
function indexError(e:any){return String(e?.message||e).includes('index')||e?.code==='failed-precondition';}
export function subscribeActiveReports(onReports:(reports:DogReport[])=>void,onError:(error:Error)=>void):Unsubscribe {
 return onSnapshot(query(collection(db,REPORTS),where('status','==','active'),limit(100)),snap=>{
  const now=Date.now(),list=snap.docs.map(d=>mapReport(d.id,d.data())).filter(r=>(r.expiresAt?.toMillis?.()||0)>now).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
  onReports(list);
 },e=>onError(e));
}
export async function fetchReports(scope:ListScope):Promise<DogReport[]>{
 try{
  if(scope==='active'){
   const s=await getDocs(query(collection(db,REPORTS),where('status','==','active'),limit(100)));
   return s.docs.map(d=>mapReport(d.id,d.data())).filter(r=>(r.expiresAt?.toMillis?.()||0)>Date.now()).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
  }
  if(scope==='resolved'){
   const s=await getDocs(query(collection(db,REPORTS),where('status','==','resolved'),orderBy('updatedAt','desc'),limit(60)));
   return s.docs.map(d=>mapReport(d.id,d.data()));
  }
  const [expired,oldActive]=await Promise.all([
   getDocs(query(collection(db,REPORTS),where('status','==','expired'),limit(50))),
   getDocs(query(collection(db,REPORTS),where('status','==','active'),where('expiresAt','<=',Timestamp.now()),limit(50)))
  ]);
  return [...expired.docs,...oldActive.docs].map(d=>mapReport(d.id,d.data())).sort((a,b)=>(b.expiresAt?.toMillis?.()||0)-(a.expiresAt?.toMillis?.()||0));
 }catch(e){if(indexError(e)&&scope==='resolved'){try{const s=await getDocs(query(collection(db,REPORTS),where('status','==','resolved'),limit(60)));return s.docs.map(d=>mapReport(d.id,d.data())).sort((a,b)=>(b.updatedAt?.toMillis?.()||0)-(a.updatedAt?.toMillis?.()||0));}catch(e2){handleFirestoreError(e2,OperationType.LIST,REPORTS);}}handleFirestoreError(e,OperationType.LIST,REPORTS);}
}
export async function fetchAllReportsForAdmin():Promise<DogReport[]>{
 try{const s=await getDocs(query(collection(db,REPORTS),limit(120)));return s.docs.map(d=>mapReport(d.id,d.data())).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));}
 catch(e){handleFirestoreError(e,OperationType.LIST,REPORTS);}
}
export async function createDogReport(draft:ReportDraft):Promise<string>{
 if(!auth.currentUser)throw new Error('Se necesita una sesión activa para publicar.');
 const validation=validateReportText(draft.behaviorSummary,draft.zoneLabel);if(validation)throw new Error(validation);
 const lat=roundTo100m(draft.lat),lng=roundTo100m(draft.lng);if(!isWithinUruguay(lat,lng))throw new Error('La ubicación debe estar dentro de Uruguay.');
 const idReport=makeId('rep'),expiresAt=Timestamp.fromMillis(Date.now()+Math.min(168,Math.max(2,draft.expirationHours))*3600000);
 const payload={category:draft.category,riskLevel:draft.riskLevel,behaviorSummary:draft.behaviorSummary.trim().slice(0,FIELD_LIMITS.behaviorSummaryMax),zoneLabel:draft.zoneLabel.trim().slice(0,FIELD_LIMITS.zoneLabelMax),lat,lng,locationPrecisionM:FIELD_LIMITS.locationPrecisionM,animalPresent:draft.animalPresent,injuryOccurred:draft.injuryOccurred,status:'active',stillThereCount:0,notSeenCount:0,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),lastConfirmedAt:serverTimestamp(),expiresAt};
 try{await setDoc(doc(db,REPORTS,idReport),payload);return idReport;}catch(e){handleFirestoreError(e,OperationType.CREATE,REPORTS+'/'+idReport);}
}
export async function fetchMyVote(reportId:string):Promise<VoteAction|null>{
 const uid=auth.currentUser?.uid;if(!uid)return null;
 try{const s=await getDoc(doc(db,REPORTS,reportId,'votes',uid));if(!s.exists())return null;const a=s.data().action;return a==='still_there'||a==='not_seen'?a:null;}
 catch(e){handleFirestoreError(e,OperationType.GET,REPORTS+'/'+reportId+'/votes/'+uid);}
}
export async function corroborateReport(report:DogReport,action:VoteAction,note?:string):Promise<{stillThereCount:number;notSeenCount:number;myVote:VoteAction}>{
 const uid=auth.currentUser?.uid;if(!uid)throw new Error('Iniciá una sesión para confirmar.');
 if(report.status!=='active'||(report.expiresAt?.toMillis?.()||0)<=Date.now())throw new Error('Esta alerta ya no está activa.');
 const vote=await fetchMyVote(report.id);if(vote===action)throw new Error('Ya registraste esta misma observación.');
 const ref=doc(db,REPORTS,report.id),voteRef=doc(db,REPORTS,report.id,'votes',uid),snap=await getDoc(ref);
 if(!snap.exists())throw new Error('La alerta ya no está disponible.');
 const data=snap.data();let still=Number(data.stillThereCount||0),not=Number(data.notSeenCount||0);
 if(vote==='still_there')still=Math.max(0,still-1);if(vote==='not_seen')not=Math.max(0,not-1);
 if(action==='still_there')still++;else not++;
 const clean=note?sanitizeSingleLine(note,FIELD_LIMITS.updateNoteMax):'';
 if(clean&&inspectPublicText(clean).blockingError)throw new Error(inspectPublicText(clean).blockingError!);
 const batch=writeBatch(db);batch.set(voteRef,{action,updatedAt:serverTimestamp()});
 batch.update(ref,{stillThereCount:still,notSeenCount:not,lastConfirmedAt:serverTimestamp(),updatedAt:serverTimestamp()});
 batch.set(doc(db,UPDATES,makeId('upd')),{reportId:report.id,action,createdAt:serverTimestamp(),...(clean?{note:clean}:{})});
 try{await batch.commit();return {stillThereCount:still,notSeenCount:not,myVote:action};}catch(e){handleFirestoreError(e,OperationType.WRITE,REPORTS+'/'+report.id);}
}
export async function fetchReportUpdates(reportId:string):Promise<ReportUpdate[]>{
 try{const s=await getDocs(query(collection(db,UPDATES),where('reportId','==',reportId),where('action','in',['still_there','not_seen','status_changed']),orderBy('createdAt','desc'),limit(30)));return s.docs.map(d=>mapUpdate(d.id,d.data()));}
 catch(e){if(indexError(e)){try{const s=await getDocs(query(collection(db,UPDATES),where('reportId','==',reportId),where('action','in',['still_there','not_seen','status_changed']),limit(30)));return s.docs.map(d=>mapUpdate(d.id,d.data())).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));}catch(e2){handleFirestoreError(e2,OperationType.LIST,UPDATES);}}handleFirestoreError(e,OperationType.LIST,UPDATES);}
}
export async function submitModerationRequest(reportId:string,reason:ModerationReason,details?:string):Promise<string>{
 if(!auth.currentUser)throw new Error('Iniciá sesión para enviar un aviso a moderación.');
 const idMod=makeId('mod'),clean=details?.trim().slice(0,FIELD_LIMITS.moderationDetailsMax)||'';
 try{await setDoc(doc(db,MODERATION,idMod),{reportId,reason,status:'open',createdAt:serverTimestamp(),...(clean?{details:clean}:{})});return idMod;}
 catch(e){handleFirestoreError(e,OperationType.CREATE,MODERATION+'/'+idMod);}
}
export async function fetchModerationRequests(statusFilter?:ModerationStatus):Promise<ModerationRequest[]>{
 try{const c:any[]=[];if(statusFilter)c.push(where('status','==',statusFilter));c.push(limit(80));const s=await getDocs(query(collection(db,MODERATION),...c));return s.docs.map(d=>({...d.data(),id:d.id}) as ModerationRequest).sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));}
 catch(e){handleFirestoreError(e,OperationType.LIST,MODERATION);}
}
export async function adminUpdateReportStatus(reportId:string,updates:{status:ReportStatus;animalPresent?:boolean;resolutionNote?:string}):Promise<void>{
 const note=updates.resolutionNote?sanitizeSingleLine(updates.resolutionNote,FIELD_LIMITS.resolutionNoteMax):'';
 if(note&&inspectPublicText(note).blockingError)throw new Error(inspectPublicText(note).blockingError!);
 const patch:any={status:updates.status,updatedAt:serverTimestamp(),moderatedAt:serverTimestamp()};
 if(typeof updates.animalPresent==='boolean')patch.animalPresent=updates.animalPresent;if(note)patch.resolutionNote=note;
 try{const batch=writeBatch(db);batch.update(doc(db,REPORTS,reportId),patch);batch.set(doc(db,UPDATES,makeId('upd')),{reportId,action:'status_changed',note:note||'Estado actualizado por moderación.',createdAt:serverTimestamp()});await batch.commit();}
 catch(e){handleFirestoreError(e,OperationType.UPDATE,REPORTS+'/'+reportId);}
}
export async function adminResolveModerationRequest(requestId:string,status:ModerationStatus,resolutionNote?:string):Promise<void>{
 const note=resolutionNote?sanitizeSingleLine(resolutionNote,FIELD_LIMITS.moderationResolutionMax):'';
 try{await updateDoc(doc(db,MODERATION,requestId),{status,updatedAt:serverTimestamp(),...(note?{resolutionNote:note}:{})});}
 catch(e){handleFirestoreError(e,OperationType.UPDATE,MODERATION+'/'+requestId);}
}
