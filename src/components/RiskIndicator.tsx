import React from 'react';
import { AlertCircle, AlertOctagon, AlertTriangle, Info } from 'lucide-react';
import { RISK_META, type RiskLevel } from '../types/alert';
export const RiskIcon:React.FC<{level:RiskLevel;className?:string}> = ({level,className='h-4 w-4'}) => {
 const props={className,style:{color:RISK_META[level].color},'aria-hidden':true as const};
 if(level==='informational')return <Info {...props}/>;
 if(level==='attention')return <AlertCircle {...props}/>;
 if(level==='high')return <AlertTriangle {...props}/>;
 return <AlertOctagon {...props}/>;
};
export const RiskIndicator:React.FC<{level:RiskLevel;compact?:boolean}> = ({level,compact=false}) =>
 <span className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${compact?'text-xs':'text-sm'}`} style={{color:RISK_META[level].textColor}}>
  <RiskIcon level={level} className={compact?'h-3.5 w-3.5':'h-4 w-4'}/><span>{compact?RISK_META[level].shortLabel:`Riesgo ${RISK_META[level].label.toLowerCase()}`}</span>
 </span>;
