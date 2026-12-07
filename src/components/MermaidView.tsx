import React, {useEffect, useId, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {flowDirection, orientFlow} from '../utils/responseBlocks';
export default function MermaidView({code, fallback}: {code:string; fallback:ReactNode}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g,'');
  const panel = useRef<HTMLDivElement>(null);
  const [svg,setSvg] = useState(''); const [error,setError] = useState(''); const [source,setSource] = useState(false);
  const [zoom,setZoom] = useState(100); const [width,setWidth] = useState(320); const [notice,setNotice] = useState('');
  const [orientation,setOrientation] = useState('original');
  const direction = flowDirection(code);
  const renderCode = orientation === 'original' ? code : orientFlow(code,orientation);
  useEffect(() => { let active = true; setSvg(''); setError(''); setZoom(100);
    if (code.length > 20000) {setError('Diagrama demasiado extenso.'); return;}
    if (/%%\s*\{|^\s*---|^\s*click\s/im.test(code)) {setError('Directivas o enlaces no permitidos.'); return;}
    import('mermaid').then(async ({default:m}) => {
      m.initialize({startOnLoad:false, securityLevel:'strict', theme:'dark', maxTextSize:20000, maxEdges:200, flowchart:{htmlLabels:false}});
      const result = await m.render('omniDiagram'+id,renderCode);
      if(active) {
        const root = new DOMParser().parseFromString(result.svg,'image/svg+xml').documentElement;
        const bounds = (root.getAttribute('viewBox') || '').trim().split(/\s+/).map(Number);
        const w = bounds[2], h = bounds[3];
        setWidth(w>0 && h>0 ? Math.max(1,Math.min(w,760,w*420/h)) : 320);
        setSvg(result.svg);
      }
    }).catch((err:unknown) => {if(active) setError('No se pudo renderizar el diagrama: '+(err instanceof Error ? err.message : String(err)).slice(0,500));});
    return () => {active=false;};
  },[code,id,renderCode]);
  const uri = 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  const save = (blob:Blob,name:string) => {const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  const png = async () => {try {setNotice('');const img=new Image();img.src=uri;await img.decode();const scale=Math.min(2,4096/Math.max(img.naturalWidth,img.naturalHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas no disponible');ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(b=>b?save(b,'diagrama.png'):setNotice('No se pudo exportar PNG.'),'image/png');}catch{setNotice('No se pudo exportar PNG; use SVG.');}};
  return <div ref={panel} className="my-3 rounded-xl border border-slate-700 overflow-auto bg-slate-900"><div className="flex flex-wrap gap-3 p-2 text-xs text-slate-300"><button onClick={()=>setSource(!source)}>{source?'Ver diagrama':'Ver código'}</button>{direction && <label className="flex items-center gap-1">Orientación <select className="bg-slate-800 rounded px-1" value={orientation} onChange={e=>setOrientation(e.target.value)}><option value="original">Original ({direction})</option><option value="TD">Vertical</option><option value="LR">Horizontal</option><option value="BT">Ascendente</option><option value="RL">Derecha a izquierda</option></select></label>}{svg && <><button onClick={()=>setZoom(z=>Math.max(50,z-25))}>−</button><button onClick={()=>setZoom(100)}>{zoom}%</button><button onClick={()=>setZoom(z=>Math.min(300,z+25))}>+</button><button onClick={async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await panel.current?.requestFullscreen();}catch{setNotice('Pantalla completa no disponible.');}}}>Pantalla completa</button><button onClick={()=>save(new Blob([svg],{type:'image/svg+xml'}),'diagrama.svg')}>Descargar SVG</button><button onClick={png}>PNG</button></>}</div>{notice && <p className="p-2 text-amber-300">{notice}</p>}{error && <p className="p-2 text-amber-300">{error}</p>}{source || error ? fallback : svg ? <div className="overflow-auto p-3"><img style={{width:width*zoom/100,maxWidth:zoom===100?'100%':'none',height:'auto'}} className="mx-auto block" alt="Diagrama Mermaid" src={uri}/></div> : <p className="p-3">Preparando diagrama…</p>}</div>;
}
