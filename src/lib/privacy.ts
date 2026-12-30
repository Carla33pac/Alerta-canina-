import { FIELD_LIMITS } from '../types/alert';
const EMAIL=/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE=/(?:\+?598[\s-]?|0)9\d[\s-]?\d{3}[\s-]?\d{3}\b|\b\d{4}[\s-]?\d{4}\b/;
const CI=/\b\d\.\d{3}\.\d{3}-?\d\b|\bc\.?\s*i\.?\s*:?\s*\d{6,8}\b/i;
const DOOR=/\b(?:apto|apartamento|casa|puerta|n[°º]|nro\.?)\s*\d+\b/i;
const URL=/https?:\/\/|www\./i;
const BREED=/\b(pitbull|pit\s?bull|rottweiler|doberman|dogo|bull\s?terrier|pastor\s?alem[aá]n|cimarron|cimarr[oó]n|galgo|mestizo|cruza\s+de|raza)\b/i;
export interface PrivacyCheckResult {blockingError:string|null;advisoryWarning:string|null}
export function sanitizeSingleLine(value:string,maxLength:number):string {return value.replace(/\s+/g,' ').trim().slice(0,maxLength);}
export function sanitizeTextBlock(value:string,maxLength:number):string {return value.replace(/\r\n/g,'\n').replace(/[ \t]+/g,' ').trim().slice(0,maxLength);}
export function inspectPublicText(text:string):PrivacyCheckResult {
 const s=text.trim(); if(!s)return {blockingError:null,advisoryWarning:null};
 if(EMAIL.test(s))return {blockingError:'No incluyas correos electrónicos en reportes públicos.',advisoryWarning:null};
 if(PHONE.test(s))return {blockingError:'No incluyas teléfonos en reportes públicos.',advisoryWarning:null};
 if(CI.test(s))return {blockingError:'No incluyas documentos de identidad.',advisoryWarning:null};
 if(DOOR.test(s))return {blockingError:'Evitá números de puerta o apartamento. Indicá solo una zona aproximada.',advisoryWarning:null};
 if(URL.test(s))return {blockingError:'No incluyas enlaces externos en el reporte.',advisoryWarning:null};
 if(BREED.test(s))return {blockingError:null,advisoryWarning:'Clasificá la conducta observada, no la raza ni la apariencia.'};
 return {blockingError:null,advisoryWarning:null};
}
export function validateReportText(summary:string,zone:string):string|null {
 const s=sanitizeTextBlock(summary,FIELD_LIMITS.behaviorSummaryMax),z=sanitizeSingleLine(zone,FIELD_LIMITS.zoneLabelMax);
 if(z.length<FIELD_LIMITS.zoneLabelMin)return 'Indicá una zona aproximada de al menos 3 caracteres.';
 if(s.length<FIELD_LIMITS.behaviorSummaryMin)return 'Describí la conducta observada con al menos 10 caracteres.';
 return inspectPublicText(z).blockingError||inspectPublicText(s).blockingError;
}
