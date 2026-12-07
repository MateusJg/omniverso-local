// Strip only leading application attribution lines, never code or interior text.
export function cleanAssistantContext(value){
 let text=String(value??'').trimStart();
 while(true){const next=text.replace(/^(?:>\s*Motor real:[^\r\n]*|\[Respuesta previa generada por [^\r\n]*\]:)[ \t]*(?:\r?\n|$)\s*/i,'');if(next===text)return text;text=next;}
}
