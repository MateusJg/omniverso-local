// Local browser history; bounded and explicitly erasable. No source code stored.
export type ToolEntry={engine:string; output:string; error?:string; durationMs?:number; at:string};
const key='omniverso.toolHistory.v1';
export function readToolHistory():ToolEntry[]{try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
export function recordTool(engine:string,output:string,error?:string,durationMs?:number){try{localStorage.setItem(key,JSON.stringify([{engine,output:output.slice(0,12000),error:error?.slice(0,2000),durationMs,at:new Date().toISOString()},...readToolHistory()].slice(0,30)));}catch{/* storage unavailable */}}
export function clearToolHistory(){try{localStorage.removeItem(key);}catch{}}
export function downloadToolResult(text:string,name='omniverso-resultado.txt'){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
