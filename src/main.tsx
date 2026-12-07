import React from 'react';
import {createRoot} from 'react-dom/client';
import {installModels,configureWorkflows} from './data/models';
import './index.css';
import 'katex/dist/katex.min.css';

class ErrorBoundary extends React.Component<{children:React.ReactNode},{error:string}>{state={error:''};static getDerivedStateFromError(e:Error){return {error:e.message};}render(){return this.state.error?<div style={{padding:24,color:'white',background:'#0f172a'}}><h2>Error de interfaz</h2><p>{this.state.error}</p><button onClick={()=>location.reload()}>Recargar sin borrar datos</button></div>:this.props.children;}}
const root=createRoot(document.getElementById('root')!);
async function boot(){try{const r=await fetch('/api/models');const d=await r.json();if(!d.connected||!d.models.length)throw Error(d.error||'No hay modelos locales disponibles');const keys=['omnimatrix_saved_prompts','omnimatrix_custom_skills_v1','omnimatrix_active_skill_v1','omniversa_ring_last_session_v1','omniversa_last_consensus_verdict_v1'];
for(const key of keys){const r=await fetch('/api/state/'+key);const {value}=await r.json();if(typeof value==='string')localStorage.setItem(key,value);else if(value===null&&localStorage.getItem(key)!==null)await fetch('/api/state/'+key,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({value:localStorage.getItem(key)})});}
const originalSet=Storage.prototype.setItem,originalRemove=Storage.prototype.removeItem;Storage.prototype.setItem=function(key,value){originalSet.call(this,key,value);if(this===localStorage&&keys.includes(key))fetch('/api/state/'+key,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({value})}).catch(console.error);};Storage.prototype.removeItem=function(key){originalRemove.call(this,key);if(this===localStorage&&keys.includes(key))fetch('/api/state/'+key,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({value:null})}).catch(console.error);};
installModels(d.models.map((m:any)=>m.id));configureWorkflows();const {default:App}=await import('./App');root.render(<ErrorBoundary><App/></ErrorBoundary>);}catch(e:any){root.render(<div style={{padding:30,color:'white',background:'#0f172a'}}><h1>OmniVerso V3</h1><p>{e.message}</p><p>Inicia Ollama y verifica ollama list.</p><button onClick={boot}>Reintentar conexión</button></div>);}}boot();
