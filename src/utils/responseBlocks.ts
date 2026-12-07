import {parseCsv, parseJsonTable} from './smartTables';
export type ResponseBlock = {kind:'text'|'code', content:string, language?:string};
// Line-oriented fences: preserve indentation, CRLF, aliases and incomplete streaming blocks.
export function splitResponse(input:string):ResponseBlock[] {
 const lines=input.replace(/\r\n?/g,'\n').split('\n'); const out:ResponseBlock[]=[]; let text:string[]=[];
 const flush=()=>{if(text.length){out.push({kind:'text',content:text.join('\n')});text=[];}};
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/^\s*(`{3,}|~{3,})\s*(.*?)\s*$/);
  if(!m){text.push(lines[i]);continue;}
  const marker=m[1][0], size=m[1].length; let j=i+1;
  while(j<lines.length && !new RegExp('^\\s*'+marker+'{'+size+',}\\s*$').test(lines[j])) j++;
  if(j===lines.length){text.push(...lines.slice(i));break;}
  flush();out.push({kind:'code',language:m[2].replace(/^\{?\.?/,'').replace(/\}$/,'').split(/\s+/)[0].toLowerCase()||'code',content:lines.slice(i+1,j).join('\n')});i=j;
 }flush();return out;
}
export function classifyBlock(language:string,content:string){
 const lang=language.toLowerCase(); const body=content.trim().replace(/^\uFEFF/,'');
 if(['latex','math','tex','katex'].includes(lang)&&body) return {kind:'math' as const, formula:normalizeMath(body)};
 if(lang==='mermaid'||(['code','text','plaintext'].includes(lang)&&/^(graph|flowchart)\s+(TD|TB|BT|LR|RL)\b/i.test(body)))return {kind:'mermaid' as const};
 if(['markdown','md','code','text','plaintext'].includes(lang)&&body.split('\n').some((l,i,a)=>l.includes('|')&&/^\s*[| :\-]+\s*$/.test(a[i+1]||'')&&(a[i+1]||'').includes('-')&&(a[i+1]||'').includes('|')))return {kind:'markdown' as const};
 const data=['csv','text/csv'].includes(lang)?parseCsv(body):['json','application/json'].includes(lang)?parseJsonTable(body):['code','text','plaintext'].includes(lang)?(/^[\[{]/.test(body)?parseJsonTable(body):parseCsv(body)):null;
 return data?{kind:'table' as const,data}:{kind:'code' as const};
}

// Remove one enclosing pair of math delimiters, preserving the formula itself.
export function normalizeMath(input:string):string {
 const s=input.trim();
 for(const [a,b] of [['$$','$$'],['\\[','\\]'],['\\(','\\)'],['$','$']]) {
  if(s.startsWith(a)&&s.endsWith(b)&&s.length>a.length+b.length) return s.slice(a.length,-b.length).trim();
 }
 return s;
}
export function flowDirection(code:string):string|null {
 return code.match(/^\s*(?:graph|flowchart)\s+(TD|TB|BT|LR|RL)\b/i)?.[1].toUpperCase() ?? null;
}
export function orientFlow(code:string,direction:string):string {
 if(!['TD','TB','BT','LR','RL'].includes(direction)) return code;
 return code.replace(/^(\s*(?:graph|flowchart)\s+)(TD|TB|BT|LR|RL)\b/i,(_,prefix)=>prefix+direction);
}
