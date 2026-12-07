export function auditTable(headers, rows) {
 const norm=s=>String(s).replace(/\*\*|__|`/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const num=s=>/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(String(s).replace(/\*\*|__|`/g,'').trim())?Number(String(s).replace(/\*\*|__|`/g,'').trim()):NaN;
 const h=headers.map(norm), q=h.indexOf('cantidad'), p=h.indexOf('precio unitario'), s=h.indexOf('subtotal');
 if(q<0||p<0||s<0)return [];
 const issues=[];let total=0,qty=0,valid=true;
 for(const r of rows){if(['total','totales'].includes(norm(r[0])))continue;const a=num(r[q]),b=num(r[p]),c=num(r[s]);if(![a,b,c].every(Number.isFinite)){valid=false;continue;}total+=a*b;qty+=a;if(Math.abs(a*b-c)>0.005)issues.push(`${r[0]}: subtotal ${c}; esperado ${a*b}`);}
 if(valid)for(const r of rows.filter(r=>['total','totales'].includes(norm(r[0])))){if(!Number.isFinite(num(r[s]))||Math.abs(num(r[s])-total)>0.005)issues.push(`Total subtotal: ${r[s]||'ausente'}; esperado ${total}`);if(!Number.isFinite(num(r[q]))||Math.abs(num(r[q])-qty)>0.005)issues.push(`Cantidad total: ${r[q]||'ausente'}; esperada ${qty}`);}
 return issues;
}
export function chartRows(source){const lines=source.replace(/^\uFEFF/,'').trim().split(/\r?\n/);if(/^(categoria|categoría|etiqueta|producto|nombre)\s*,\s*(cantidad|valor|total|precio)$/i.test(lines[0]))lines.shift();if(!lines.length||lines.length>40)throw Error('Se requieren entre 1 y 40 filas de datos');return lines.map((l,i)=>{const j=l.lastIndexOf(','),label=l.slice(0,j).trim(),v=l.slice(j+1).trim();if(j<1||!label||!v||!Number.isFinite(Number(v))||Number(v)<0)throw Error(`Fila de datos ${i+1}: use etiqueta,valor no negativo`);return [label,Number(v)];});}
export function numericCell(v){return typeof v==='string'&&/^-?(?:0|[1-9]\d{0,14})(?:\.\d+)?$/.test(v.trim())&&Number.isFinite(Number(v))?Number(v):v;}

// Only correct unambiguous commercial tables with numeric inputs and one total row.
export function correctTable(headers, rows) {
 const norm=s=>String(s).replace(/\*\*|__|`/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 const num=s=>{const t=String(s??'').replace(/\*\*|__|`/g,'').trim();return /^-?\d+(?:\.\d+)?$/.test(t)?Number(t):NaN;};
 const h=headers.map(norm),q=h.indexOf('cantidad'),p=h.indexOf('precio unitario'),s=h.indexOf('subtotal');
 if([q,p,s].some(i=>i<1)||new Set(h).size!==h.length)return null;
 const totals=rows.map((r,i)=>['total','totales'].includes(norm(r[0]))?i:-1).filter(i=>i>=0);
 if(totals.length!==1||totals[0]!==rows.length-1||rows.length<2)return null;
 const result=rows.map(r=>[...r]);const changes=[];let qty=0,total=0;
 const set=(i,j,v)=>{if(!Number.isFinite(num(rows[i][j]))||Math.abs(num(rows[i][j])-v)>0.005){changes.push({row:i,col:j,before:rows[i][j]||'ausente',after:String(v)});result[i][j]=String(v);}};
 for(let i=0;i<rows.length-1;i++){const a=num(rows[i][q]),b=num(rows[i][p]);if(!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(a*b)||Math.abs(a*b)>1e12)return null;qty+=a;const v=Math.round((a*b+Number.EPSILON)*100)/100;total+=v;set(i,s,v);}
 if(!Number.isFinite(qty)||!Number.isFinite(total))return null;
 set(totals[0],q,Number(qty.toFixed(8)));set(totals[0],s,Number(total.toFixed(2)));return {rows:result,changes};
}
