import {spawn} from 'node:child_process';
import path from 'node:path';
export async function routeCalculation(prompt:string,root:string,signal?:AbortSignal):Promise<string|null>{
 const match=prompt.trim().match(/^(?:calcula(?:r)?|calcular localmente|calculadora:)\s*[: ]?\s*([0-9+*/().%\s-]{1,250})[?=]?$/i);
 const sym=prompt.trim().match(/^sympy:\s*(.{1,1000})$/is);
 if(!match&&!sym)return null;
 const source=(match?.[1]||sym?.[1]||'').trim();
 if(signal?.aborted)throw Error('Cancelado');
 return new Promise((resolve,reject)=>{
 const exe=process.env.OMNIVERSO_PYTHON||path.join(root,'.venv',process.platform==='win32'?'Scripts/python.exe':'bin/python');
 const child=spawn(exe,['-I','-X','utf8',path.join(root,'tools','local_tools.py')],{cwd:root,windowsHide:true});let out='',done=false;
 const finish=(err?:string,value?:string)=>{if(done)return;done=true;clearTimeout(timer);signal?.removeEventListener('abort',cancel);err?reject(Error(err)):resolve(value!);};
 const cancel=()=>{child.kill();finish('Cancelado');};const timer=setTimeout(()=>{child.kill();finish('Tiempo máximo de herramienta excedido');},15000);signal?.addEventListener('abort',cancel,{once:true});
 child.stdout.setEncoding('utf8');
  child.stdout.on('data',b=>{out+=b;if(out.length>100000){child.kill();finish('Salida excesiva');}});child.stderr.resume();child.stdin.on('error',()=>{});child.on('error',()=>finish('Python no disponible; ejecute PrepararHerramientas.cmd'));child.on('close',()=>{try{const d=JSON.parse(out);if(d.error)finish(d.error);else finish(undefined,`**Resultado calculado localmente (${sym?'SymPy':'Calculadora'})**\n\n${d.latex?'$$'+d.latex+'$$':String(d.text)}\n\nNo se utilizó Ollama para este cálculo.`);}catch{finish('Resultado local inválido');}});child.stdin.end(JSON.stringify({mode:sym?'symbolic':'calculator',source}));
 });
}
