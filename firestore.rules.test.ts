import { test } from 'node:test';
import fs from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, Timestamp, where, writeBatch } from 'firebase/firestore';

const PROJECT_ID='alerta-canina-rules-test';
const DATABASE_ID='ai-studio-b7888149-0556-48a0-9bec-49f336ca488b';
const validReport=()=>({
 category:'chasing_barking',riskLevel:'attention',
 behaviorSummary:'Avanza ladrando detrás de ciclistas cerca de la esquina.',
 zoneLabel:'Zona Parque del Río Olimar',lat:-33.232,lng:-54.384,
 locationPrecisionM:100,animalPresent:true,injuryOccurred:false,status:'active',
 stillThereCount:0,notSeenCount:0,createdAt:serverTimestamp(),updatedAt:serverTimestamp(),
 lastConfirmedAt:serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+6*60*60*1000)
});
test('Firestore rules validate report privacy, voting and moderation access',async()=>{
 const rules=fs.readFileSync('firestore.rules','utf8');
 const env=await initializeTestEnvironment({projectId:PROJECT_ID,firestore:{rules,databaseId:DATABASE_ID}});
 try {
  const a=env.authenticatedContext('tester_a',{firebase:{sign_in_provider:'anonymous'}}).firestore();
  const b=env.authenticatedContext('tester_b',{firebase:{sign_in_provider:'anonymous'}}).firestore();
  const admin=env.authenticatedContext('admin_user',{admin:true}).firestore();
  const pub=env.unauthenticatedContext().firestore();
  await assertSucceeds(setDoc(doc(a,'reports','rep_001'),validReport()));
  await assertSucceeds(getDoc(doc(pub,'reports','rep_001')));
  await assertSucceeds(getDocs(query(collection(pub,'reports'),where('status','==','active'))));
  await assertFails(setDoc(doc(a,'reports','rep_email'),{...validReport(),behaviorSummary:'Contacto usuario@example.com por este problema.'}));
  await assertFails(setDoc(doc(a,'reports','rep_precise'),{...validReport(),lat:-33.231742}));
  await assertFails(setDoc(doc(a,'reports','rep_foreign'),{...validReport(),lat:40.712,lng:-74.006}));
  await assertFails(setDoc(doc(a,'reports','rep_count'),{...validReport(),stillThereCount:99}));
  await assertFails(getDocs(collection(b,'moderationRequests')));
  const batch=writeBatch(a);
  batch.set(doc(a,'reports','rep_001','votes','tester_a'),{action:'still_there',updatedAt:serverTimestamp()});
  batch.update(doc(a,'reports','rep_001'),{stillThereCount:1,lastConfirmedAt:serverTimestamp(),updatedAt:serverTimestamp()});
  batch.set(doc(a,'reportUpdates','upd_001'),{reportId:'rep_001',action:'still_there',createdAt:serverTimestamp()});
  await assertSucceeds(batch.commit());
  await assertFails(setDoc(doc(b,'reports','rep_001','votes','tester_a'),{action:'still_there',updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(doc(b,'moderationRequests','mod_001'),{reportId:'rep_001',reason:'false_report',status:'open',createdAt:serverTimestamp()}));
  await assertSucceeds(getDocs(collection(admin,'moderationRequests')));
 } finally { await env.cleanup(); }
});
