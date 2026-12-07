import {provenance,toolNames,compareValue} from './provenance.mjs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import type {Express} from 'express';
export function registerLocalTools(app:Express, root:string,audit:any){
 let busy=false;
 app.post('/api/local-tools',(req,res)=>{
  const {mode,source,expected}=req.body||{};
  if(!['calculator','symbolic','python','sql'].includes(mode)||typeof source!=='string'||source.length>12000){res.status(400).json({error:'Entrada inválida'});return;}
  if(busy){res.status(429).json({error:'Otra herramienta está en ejecución'});return;}
  busy=true;
  const executable=process.env.OMNIVERSO_PYTHON || path.join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
  const child=spawn(executable,['-I','-X','utf8',path.join(root,'tools','local_tools.py')],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']});
  let out='',err='',finished=false; const start=Date.now();
  const finish=(status:number,data:any)=>{if(finished)return;finished=true;busy=false;clearTimeout(timer);const elapsedMs=Date.now()-start;const meta=audit.record(provenance("local",toolNames[mode],status===200?"executed":status===400?"rejected":"failed",elapsedMs),data.text);if(!res.destroyed)res.status(status).json({...data,elapsedMs,provenance:meta,...(status===200&&typeof expected==='string'?{comparison:compareValue(data.text,expected)}:{})});};
  const timer=setTimeout(()=>{child.kill();finish(408,{error:'Tiempo máximo de 15 segundos excedido'});},15000);
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',b=>{out+=b;if(out.length>1000000){child.kill();finish(400,{error:'Salida demasiado grande'});}});
  child.stderr.setEncoding('utf8');
  child.stderr.on('data',b=>{err=(err+b).slice(-2000);});
  child.on('error',()=>finish(503,{error:'Python no disponible. Ejecute PrepararHerramientas.cmd'}));
  child.stdin.on('error',()=>{});
  child.on('close',()=>{try{const data=JSON.parse(out);finish(data.error?400:200,data);}catch{finish(500,{error:err||'No se obtuvo un resultado válido'});}});
  res.on('close',()=>{if(!finished){child.kill();finish(499,{error:'Cancelado'});}});
  child.stdin.end(JSON.stringify({mode,source}));
 });
}
