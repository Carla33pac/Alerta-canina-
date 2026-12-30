import { URUGUAY_BOUNDS } from '../types/alert';

export const DEFAULT_TILE_URL = import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const DEFAULT_TILE_ATTRIBUTION = import.meta.env.VITE_MAP_TILE_ATTRIBUTION || '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
const TILE_STORAGE_KEY='alerta_canina_tile_config_v1';
export interface TileProviderConfig { url:string; attribution:string; label:string }
export const PRESET_TILE_PROVIDERS: TileProviderConfig[] = [
 {label:'OpenStreetMap Estándar',url:DEFAULT_TILE_URL,attribution:DEFAULT_TILE_ATTRIBUTION},
 {label:'OpenStreetMap Humanitario (HOT)',url:'https://tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',attribution:'© OpenStreetMap contributors, Tiles style by Humanitarian OpenStreetMap Team'}
];
export function isSafeTileUrl(url:string):boolean {
 try { const u=new URL(url.replace('{z}','1').replace('{x}','1').replace('{y}','1')); return u.protocol==='https:' && ['{z}','{x}','{y}'].every(x=>url.includes(x)); } catch { return false; }
}
export function loadTileProvider():TileProviderConfig {
 try { const p=JSON.parse(localStorage.getItem(TILE_STORAGE_KEY)||'null') as Partial<TileProviderConfig>|null; if(p?.url&&isSafeTileUrl(p.url)&&typeof p.attribution==='string') return {url:p.url,attribution:p.attribution.slice(0,200),label:(p.label||'Personalizado').slice(0,60)}; } catch {}
 return PRESET_TILE_PROVIDERS[0];
}
export function saveTileProvider(config:TileProviderConfig):void { try { localStorage.setItem(TILE_STORAGE_KEY,JSON.stringify(config)); } catch {} }
export function roundTo100m(value:number):number { return Math.round(value*1000)/1000; }
export function isWithinUruguay(lat:number,lng:number):boolean {
 return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=URUGUAY_BOUNDS.latMin&&lat<=URUGUAY_BOUNDS.latMax&&lng>=URUGUAY_BOUNDS.lngMin&&lng<=URUGUAY_BOUNDS.lngMax;
}
export function formatApproxCoords(lat:number,lng:number):string { return roundTo100m(lat).toFixed(3)+', '+roundTo100m(lng).toFixed(3); }
export function formatRelativeTimeUy(date:Date):string {
 const diff=Date.now()-date.getTime(), mins=Math.round(Math.abs(diff)/60000), future=diff<0;
 if(mins<1)return future?'en instantes':'hace instantes';
 if(mins<60)return future?`en ${mins} min`:`hace ${mins} min`;
 const hrs=Math.round(mins/60); if(hrs<48)return future?`en ${hrs} h`:`hace ${hrs} h`;
 const days=Math.round(hrs/24); return future?`en ${days} días`:`hace ${days} días`;
}
export function formatDateTimeUy(date:Date):string { return new Intl.DateTimeFormat('es-UY',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(date); }
export interface GeoRequestResult {lat:number;lng:number;accuracyM:number}
export function requestCurrentPosition():Promise<GeoRequestResult> {
 return new Promise((resolve,reject)=>{
  if(!navigator.geolocation){reject(new Error('Tu navegador no admite GPS. Ajustá el pin manualmente.'));return;}
  navigator.geolocation.getCurrentPosition(pos=>resolve({lat:roundTo100m(pos.coords.latitude),lng:roundTo100m(pos.coords.longitude),accuracyM:Math.round(pos.coords.accuracy)}),err=>reject(new Error(err.code===1?'Permiso de ubicación denegado. Mové el pin manualmente.':'No pudimos obtener GPS. Mové el pin manualmente.' )),{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
 });
}
