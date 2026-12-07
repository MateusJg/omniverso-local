import {spawn} from 'node:child_process';
import path from 'node:path';
import type {Express} from 'express';
export function registerDocumentExport(app:Express,root:string){
 const types:Record<string,string>={pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',pdf:'application/pdf',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
 let busy=false;
 app.post('/api/documents/export',(req,res)=>{
  const {format,title,content,table,template,cover,author,toc,header,pages,numeric,formulas}=req.body||{};
  if(!Object.hasOwn(types,format)||typeof title!=='string'||title.length>150||typeof content!=='string'||!content.trim()||content.length>200000){res.status(400).json({error:'Entrada inválida'});return;}
  if(busy){res.status(429).json({error:'Otra exportación en curso'});return;}
  busy=true;
  const child=spawn(process.env.OMNIVERSO_PYTHON||path.join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python'),['-I','-X','utf8',path.join(root,'tools','document_export.py')],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']});
  let chunks:Buffer[]=[],size=0,err='',done=false;
  const finish=(status:number,message?:string)=>{if(done)return;done=true;busy=false;clearTimeout(timer);if(res.destroyed)return;if(status!==200){res.status(status).json({error:message});return;}res.setHeader('Content-Type',types[format]);res.setHeader('Content-Disposition',`attachment; filename="OmniVerso.${format}"`);res.send(Buffer.concat(chunks));};
  const timer=setTimeout(()=>{child.kill();finish(408,'Tiempo máximo excedido');},30000);
  child.stdout.on('data',(b:Buffer)=>{size+=b.length;if(size>20*1024*1024){child.kill();finish(400,'Archivo demasiado grande');}else chunks.push(b);});
  child.stderr.setEncoding('utf8');child.stderr.on('data',b=>{err=(err+b).slice(-1000);});
  child.on('error',()=>finish(503,'Ejecute PrepararHerramientas.cmd'));
  child.on('close',code=>finish(code===0&&size>0?200:400,err||'No se pudo generar el documento'));
  child.stdin.on('error',()=>{});res.on('close',()=>{if(!done){child.kill();finish(499,'Cancelado');}});
  child.stdin.end(JSON.stringify({format,title,content,table:table===true,template,cover:cover===true,author:typeof author==='string'?author.slice(0,200):'',toc:toc===true,header:typeof header==='string'?header.slice(0,150):'',pages:pages===true,numeric:numeric===true,formulas:formulas===true}));
 });
}
