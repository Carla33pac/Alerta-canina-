import React from 'react';
import {Download} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
export const PWAInstallButton:React.FC<{variant?:'header'|'panel'}>=({variant='header'})=>{
 const {isInstallable,isInstalled,isIOS,install}=usePWAInstall();
 if(isInstalled)return null;
 if(!isInstallable&&!isIOS)return variant==='panel'?<p className="text-xs text-[#4A5960]">En el menú del navegador elegí «Agregar a pantalla de inicio» o «Instalar aplicación».</p>:null;
 return <button type="button" onClick={()=>{if(isInstallable)void install();else alert('En Safari: Compartir → Agregar a pantalla de inicio.');}} className={variant==='header'?'inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE2E0] bg-white px-3 text-xs font-semibold':'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C5C] text-sm font-semibold text-white'}><Download className="h-4 w-4"/> {variant==='header'?'Instalar':'Instalar Alerta Canina'}</button>;
};
