import React,{Component,type ReactNode} from 'react';
import {AlertTriangle,RotateCcw} from 'lucide-react';
export class ErrorBoundary extends Component<{children:ReactNode},{hasError:boolean,message:string}> {
 state={hasError:false,message:''};
 static getDerivedStateFromError(error:Error){return {hasError:true,message:error.message?.slice(0,180)||'Ocurrió un error inesperado.'};}
 componentDidCatch(error:Error){console.error('Alerta Canina:',error);}
 render(){if(this.state.hasError)return <main className="flex min-h-screen items-center justify-center bg-[#F7F8F7] p-6"><section className="w-full max-w-md rounded-2xl border border-[#DCE2E0] bg-white p-6 shadow-sm"><AlertTriangle className="h-7 w-7 text-red-700"/><h1 className="mt-3 text-xl font-bold">Algo salió mal</h1><p className="mt-2 text-sm text-[#4A5960]">{this.state.message}</p><button onClick={()=>window.location.reload()} className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F5C5C] text-sm font-semibold text-white"><RotateCcw className="h-4 w-4"/>Recargar</button></section></main>;return this.props.children;}
}
