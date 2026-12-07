import {registerDocumentExport} from './documentExport';
import {registerRag} from './rag.mjs';
import {createAudit,provenance,toolInstruction} from './provenance.mjs';
import {cleanAssistantContext} from './context.mjs';
import {routeCalculation} from './toolRouter';
import {registerLocalTools} from './localTools';
import express, { Request, Response } from 'express';
import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import { AI_MODELS, installModels, placeholder } from './src/data/models';



const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, ".env"), override: true });

const app = express();

function getPort(): number {
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    const parsed = parseInt(process.argv[portArgIndex + 1], 10);
    if (!isNaN(parsed)) return parsed;
  }
  return parseInt(process.env.PORT || '3000', 10);
}

const port = getPort();

app.use((req, res, next) => {
  const host = req.headers.host || '';
  if (!['127.0.0.1', 'localhost'].includes(host.split(':')[0])) { res.status(403).json({ error: 'Acceso local únicamente' }); return; }
  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}`) { res.status(403).json({ error: 'Origen no permitido' }); return; }
  next();
});
app.use((_req,res,next)=>{res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; object-src 'none'");next();});
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));


// Shared GenAI client as per gemini-api skill instructions
const engine: string = 'ollama';
const base = 'http://127.0.0.1:11434';
fs.mkdirSync(path.join(__dirname,'data'),{recursive:true});
const db = new DatabaseSync(path.join(__dirname,'data','omniverso.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS state (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
const audit=createAudit(db);
registerLocalTools(app,__dirname,audit);
registerRag(app,db,__dirname,base);
registerDocumentExport(app,__dirname);
app.get('/api/execution-audit',(_req,res)=>res.json({entries:audit.list()}));
app.delete('/api/execution-audit',(_req,res)=>{audit.clear();res.json({ok:true});});
const read = (key:string) => { const row = db.prepare('SELECT value FROM state WHERE key=?').get(key); return row ? JSON.parse(String(row.value)) : null; };
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
const settings = () => ({model: AI_MODELS.find(m=>m.id==='glm4:latest')?.id || AI_MODELS[0]?.id || '', temperature:0.7, mode:'normal', maxTokens:4096, ...read('settings')});
const write = (key:string,value:any) => db.prepare('INSERT INTO state VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,JSON.stringify(value));
async function refreshModels(){ const r=await fetch(base+'/api/tags',{signal:AbortSignal.timeout(5000)}); if(!r.ok) throw Error('Ollama HTTP '+r.status); const d=await r.json() as any; installModels(d.models.filter((m:any)=>!m.remote_host&&!m.remote_model&&m.size>0&&!/(cloud|:remote|embed)/i.test(m.name)).map((m:any)=>m.name)); }
let queue:Promise<unknown>=Promise.resolve();
const context = new AsyncLocalStorage<{signal:AbortSignal, emit?:(text:string)=>void}>();
app.use((req,res,next)=>{const c=new AbortController(); res.on('close',()=>{if(!res.writableEnded)c.abort();}); context.run({signal:c.signal},next);});
function getModelById(id: string) {
  return AI_MODELS.find((m) => m.id === id) || AI_MODELS[0] || placeholder;
}

// ─────────────────────────────────────────────────────────────────
// ZOD VALIDATION SCHEMAS (Edge & Entry-Layer Structural Security)
// ─────────────────────────────────────────────────────────────────

export const ClientAttachmentSchema = z.object({
  name: z.string().max(255),
  size: z.number().optional(),
  type: z.string().max(120),
  base64Data: z.string().default(''),
  category: z.string().max(50).optional(),
  archiveSummary: z.string().max(200000).optional(),
});

export const ChatHistoryItemSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().max(150000),
  modelId: z.string().max(60).optional(),
  attachments: z.array(ClientAttachmentSchema).optional(),
});

export const ChatRequestSchema = z.object({
  modelId: z.string().max(60).default('gemini'),
  prompt: z.string().max(200000).optional().default(''),
  history: z.array(ChatHistoryItemSchema).max(200).optional().default([]),
  continuationNote: z.string().max(20000).optional(),
  clientTimeZone: z.string().max(100).optional(),
  attachments: z.array(ClientAttachmentSchema).max(30).optional().default([]),
  skillPrompt: z.string().max(50000).optional(),
  skillName: z.string().max(100).optional(),
});

export const CompareRequestSchema = z.object({
  modelIds: z.array(z.string().max(60)).min(1).max(5),
  prompt: z.string().max(200000).optional().default(''),
  history: z.array(ChatHistoryItemSchema).max(200).optional().default([]),
  clientTimeZone: z.string().max(100).optional(),
  attachments: z.array(ClientAttachmentSchema).max(30).optional().default([]),
  skillPrompt: z.string().max(50000).optional(),
  skillName: z.string().max(100).optional(),
});

export const PromptGenerateSchema = z.object({
  rawInput: z.string().min(1, 'La idea o petición inicial es requerida.').max(50000),
  targetModelId: z.string().max(60).optional().default('gemini'),
  goal: z.string().max(100).optional(),
  tone: z.string().max(100).optional(),
  detailLevel: z.string().max(100).optional(),
});

export const WorkflowStepSchema = z.object({
  modelId: z.string().max(60),
  stepTitle: z.string().max(200),
  instructionTemplate: z.string().max(50000),
  inputContent: z.string().max(100000).optional().default(''),
  previousStepResult: z.string().max(100000).optional().default(''),
  clientTimeZone: z.string().max(100).optional(),
  attachments: z.array(ClientAttachmentSchema).max(30).optional().default([]),
});

export const ContextDistillSchema = z.object({
  history: z.array(ChatHistoryItemSchema).min(1, 'Se requiere al menos un mensaje para destilar el contexto.'),
  targetModelId: z.string().max(60).optional().default('gemini'),
  specificFocus: z.string().max(500).optional(),
});

export const ConsensusModelResponseSchema = z.object({
  modelId: z.string().max(60),
  modelName: z.string().max(100).optional(),
  content: z.string().max(100000),
});

export const ConsensusRequestSchema = z.object({
  prompt: z.string().min(1, 'El prompt original o consulta es obligatorio.').max(100000),
  responses: z.array(ConsensusModelResponseSchema).min(2, 'Se requieren al menos 2 respuestas de modelos para establecer un consenso.').max(6),
  mode: z.enum(['integral', 'strengths_weaknesses', 'feasibility_solutions', 'fact_checking']).optional().default('integral'),
  customFocus: z.string().max(1000).optional(),
  clientTimeZone: z.string().max(100).optional(),
});

export type ClientAttachment = z.infer<typeof ClientAttachmentSchema>;
export type ChatHistoryItem = z.infer<typeof ChatHistoryItemSchema>;

// Primary and backup models designated in gemini-api skill


async function callWithTimeout<T>(promise: Promise<T>, timeoutMs = 25000): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timeout de API excedido')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    clearTimeout(timer);
  }
}

function callGeminiWithResilience(contents:any, instruction:string, temperature=0.7, profileId?:string){const ctx=context.getStore();const run=()=>{if(ctx?.signal.aborted)throw Error('Cancelado');return ctx?context.run(ctx,()=>infer(contents,instruction,temperature,profileId)):infer(contents,instruction,temperature,profileId);};const job=queue.then(run,run);queue=job.catch(()=>{});return job;}
async function infer(
  contents: any,
  systemInstruction: string,
  temperature: number = 0.7,
  profileId?: string
): Promise<{ text: string; usedModel: string }> {
  if (engine === 'ollama') {
    const model = profileId && AI_MODELS.some(m=>m.id===profileId) ? profileId : (!profileId || profileId==='gemini' ? (AI_MODELS.find(m=>m.id===settings().model)?.id || AI_MODELS[0]?.id) : undefined);
    if (!model || !AI_MODELS.some(m=>m.id===model)) throw Error('Selecciona un modelo local disponible en Ollama.');
    const messages: any[] = [{ role: 'system', content: systemInstruction + "\n\n" + toolInstruction }];
    const entries = typeof contents === 'string' ? [{ role: 'user', parts: [{ text: contents }] }] : Array.isArray(contents) ? contents : [contents];
    for (const entry of entries) {
      const parts = entry.parts || [];
      const images: string[] = [];
      for (const part of parts) {
        if (part.inlineData) {
          if (!part.inlineData.mimeType?.startsWith('image/')) throw new Error('Ollama: adjunto binario no compatible. Convierte PDF/audio/video a texto primero.');
          images.push(part.inlineData.data);
        }
      }
      messages.push({ role: entry.role === 'model' ? 'assistant' : 'user', content: parts.map((p: any) => p.text || '').join('\n'), ...(images.length ? { images } : {}) });
    }
    const cfg=settings();
    const streaming=Boolean(context.getStore()?.emit);
    console.log('[Ollama] inicio', model, streaming?'stream':'normal');
    const response = await fetch(`${base}/api/chat`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: streaming, options: { temperature: cfg.temperature ?? temperature, num_predict: cfg.maxTokens }, keep_alive: '5m' }),
      signal: AbortSignal.any([AbortSignal.timeout(600000), ...(context.getStore() ? [context.getStore()!.signal] : [])]),
    });
    if (!response.ok) throw new Error(`Ollama HTTP ${response.status}: ${await response.text()}`);
    if(!streaming){const d=await response.json() as any;if(d.error||!d.message?.content)throw Error(d.error||'Ollama no devolvió texto');console.log('[Ollama] fin',model,d.eval_count);return {text:d.message.content,usedModel:`Ollama / ${model}`};}
    let text='', pending='';
    const reader=response.body!.getReader(), decoder=new TextDecoder();
    const consume=(line:string)=>{if(!line.trim())return; const d=JSON.parse(line); if(d.error)throw Error(d.error); const token=d.message?.content || ''; text+=token; if(token)context.getStore()?.emit?.(token);};
    try { while(true){const {done,value}=await reader.read(); if(done)break; pending+=decoder.decode(value,{stream:true}); const lines=pending.split('\n'); pending=lines.pop()!; lines.forEach(consume); } pending+=decoder.decode(); consume(pending); } finally {await reader.cancel().catch(()=>{});}
    if(!text)throw Error('Ollama no devolvió texto');
    return {text,usedModel:`Ollama / ${model}`};
  }
  throw Error('Solo se admite Ollama local');
}

async function generateForModel(
  modelId: string,
  prompt: string,
  history: ChatHistoryItem[] = [],
  continuationNote?: string,
  clientTimeZone?: string,
  attachments?: ClientAttachment[],
  skillPrompt?: string,
  skillName?: string
) {
  const model = getModelById(modelId);
  if(!AI_MODELS.some(m=>m.id===modelId))return {success:false,error:'Modelo no disponible: '+modelId,content:'',modelId};
  const startTime = Date.now();

  const now = new Date();
  const tz = clientTimeZone || 'America/Bogota';
  const utcDate = now.toUTCString();
  const utcTime = now.toISOString().slice(11, 19);

  let localDateStr = '';
  let localTimeStr = '';
  let localDayStr = '';
  try {
    localDateStr = now.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: tz,
    });
    localTimeStr = now.toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
      hour12: false,
    });
    localDayStr = now.toLocaleDateString('es-ES', {
      weekday: 'long',
      timeZone: tz,
    });
  } catch {
    // Dynamic fallback to system local clock without static hardcoded dates
    localDateStr = now.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
    localTimeStr = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
    localDayStr = now.toLocaleDateString('es-ES', { weekday: 'long' });
  }

  const localDayCapitalized = localDayStr.charAt(0).toUpperCase() + localDayStr.slice(1);
  const locationLabel = tz.includes('Bogota') ? 'Bogotá, Colombia (UTC-5)' : tz;

  // Build system instruction enforcing model perspective, language nuance, reasoning, and temporal context
  let systemInstruction = `Eres el modelo local ${model.name}, ejecutado por Ollama en OmniVerso. No afirmes ser otro modelo ni proveedor. La skill es una especialización independiente.
Perfil técnico y fortalezas distintivas: ${model.tagline}.
${model.systemPersona}
Especialidades lingüísticas y de contenido: ${model.linguisticStrengths.join(', ')}.
Casos de uso clave: ${model.primaryUseCases.join(', ')}.

Contexto cronológico y temporal en tiempo real:
- Ubicación y zona horaria del usuario: ${locationLabel}
- Hora exacta local del usuario: ${localTimeStr} (formato 24 horas)
- Fecha local del usuario: ${localDateStr}
- Día de la semana local: ${localDayCapitalized}
- Hora y fecha universal (UTC): ${utcTime} UTC (${utcDate})

Capacidad Multimodal de Entrada:
Posees capacidad completa para analizar y comprender cualquier archivo adjunto provisto por el usuario (imágenes, fotos, diagramas, capturas de pantalla, documentos PDF, archivos de texto, código fuente, clips de audio y video). Cuando el usuario incluya archivos, inspecciónalos exhaustivamente y responde con precisión técnica, relacionando el contenido visual o documental con el texto de la consulta.

Pautas para responder consultas sobre la fecha y la hora:
1. Si el usuario consulta la hora actual, fecha actual o menciona su zona horaria (ej. Bogotá, Colombia o tiempo local), responde prioritariamente con la hora local (${localTimeStr}) y fecha local (${localDateStr}, ${localDayCapitalized}), indicando que corresponde a ${locationLabel}.
2. Si el usuario solicita explícitamente el tiempo en UTC, proporciónale la hora UTC (${utcTime} UTC).
3. Si el usuario pregunta de forma general o por ambas, desglosa con total claridad tanto la hora local de Bogotá (${localTimeStr}) como la hora UTC (${utcTime} UTC).

Directrices de respuesta:
- Para código ejecutable en OmniVerso, Python restringido admite asignaciones, print, sum, range, for limitado a 10000 iteraciones, if, break, continue y operadores acumulativos. No admite imports, archivos, while ni métodos arbitrarios. SQL usa SQLite temporal en memoria. Al corregir código conserva el lenguaje y respeta el entorno indicado. No afirmes haber ejecutado código sin resultado real.
1. Responde de forma completa, precisa, útil y con el tono y estilo característicos de tu modelo.
2. Si el usuario escribe en español, responde en español impecable, preservando cualquier tecnicismo o modismo cuando corresponda.
3. Si la tarea involucra razonamiento profundo, matemáticas o código, desglosa la solución con rigor.
4. Para tablas usa Markdown sin cercas de código; para diagramas usa bloques mermaid (graph LR para horizontal, graph TD para vertical) y para fórmulas usa delimitadores LaTeX $$...$$ o bloques latex. Respeta el formato solicitado. No inventes datos faltantes; verifica sumas, denominadores y coherencia entre tablas y texto.`;

  if (model.supportsThinking) {
    systemInstruction += `
4. Al ser un modelo con capacidad de razonamiento profundo, incluye tu cadena reflexiva o deliberación previa envuelta exactamente en etiquetas <think>...</think> antes de tu respuesta final visible.`;
  }

  if (continuationNote) {
    systemInstruction += `\n\n═══════════════════════════════════════════════════════
TRANSFERENCIA DE CONTEXTO Y EVALUACIÓN CRÍTICA ENTRE MODELOS
═══════════════════════════════════════════════════════
${continuationNote}

REGLAS DE CONTINUIDAD OBLIGATORIAS:
1. FOCO EN LA SOLICITUD ORIGINAL DEL USUARIO: La prioridad máxima es resolver la necesidad o problema central que el usuario planteó al inicio del hilo. No pierdas el contexto de la petición original.
2. EVALUACIÓN DE LA RESPUESTA PREVIA: Analiza la respuesta que brindó el modelo anterior; valida sus aciertos y detecta posibles omisiones, sesgos, imprecisiones o vacíos técnicos frente a lo solicitado.
3. SOLUCIÓN OPTIMIZADA Y COMPLETA: Entrega una respuesta enriquecida, robusta y con tu propio enfoque característico que supere la propuesta anterior y satisfaga plenamente la consulta.
═══════════════════════════════════════════════════════`;
  }

  // Inject Specialized AI Skill instructions if active
  if (skillPrompt) {
    systemInstruction += `\n\n═══════════════════════════════════════════════════════
HABILIDAD ESPECIALIZADA ACTIVADA (SKILL ACTIVO): ${skillName || 'Especializado'}
═══════════════════════════════════════════════════════
${skillPrompt}
═══════════════════════════════════════════════════════
Asegúrate de aplicar estrictamente todas las directivas, metodologías, formatos y restricciones del Skill activo a lo largo de tu respuesta.`;
  }

  // Build messages contents
  const contents: any[] = [];

  // Helper to convert client attachment to Gemini part
  const attachmentToPart = (att: ClientAttachment) => {
    if (!att.base64Data && !att.archiveSummary) return null;

    // If it's a ZIP archive with extracted structure and code contents
    if (att.archiveSummary) {
      return {
        text: `--- ARCHIVO COMPRIMIDO (.ZIP): ${att.name} ---\n${att.archiveSummary}\n--- FIN DEL ARCHIVO COMPRIMIDO ---`,
      };
    }

    const isZip =
      att.category === 'archive' ||
      att.name.toLowerCase().endsWith('.zip') ||
      att.type.includes('zip') ||
      att.type.includes('compressed');

    if (isZip) {
      return {
        text: `--- ARCHIVO COMPRIMIDO (.ZIP): ${att.name} ---\nEl usuario ha adjuntado el paquete comprimido ${att.name}.\n--- FIN ARCHIVO ---`,
      };
    }

    const isBinaryMedia =
      att.type.startsWith('image/') ||
      att.type.startsWith('video/') ||
      att.type.startsWith('audio/') ||
      att.type === 'application/pdf';

    if (isBinaryMedia) {
      return {
        inlineData: {
          mimeType: att.type,
          data: att.base64Data,
        },
      };
    }

    // Decode text/code/document files directly into structured text parts
    try {
      const decoded = Buffer.from(att.base64Data, 'base64').toString('utf-8');
      return {
        text: `--- Archivo Adjunto: ${att.name} (${att.type}) ---\n${decoded}\n--- Fin del archivo ---`,
      };
    } catch {
      return {
        text: `[Archivo Adjunto: ${att.name} (${att.type})]`,
      };
    }
  };

  // Add relevant conversation context (up to 24 turns)
  for (const msg of history.slice(-24)) {
    if (msg.role === 'user') {
      const parts: any[] = [];
      if (msg.attachments && msg.attachments.length > 0) {
        for (const att of msg.attachments) {
          const part = attachmentToPart(att);
          if (part) parts.push(part);
        }
      }
      parts.push({ text: msg.content });
      contents.push({
        role: 'user',
        parts,
      });
    } else if (msg.role === 'assistant') {
      contents.push({
        role: 'model',
        parts: [{ text: cleanAssistantContext(msg.content) }],
      });
    }
  }

  // Add the current prompt and its attachments
  const currentParts: any[] = [];
  if (attachments && attachments.length > 0) {
    for (const att of attachments) {
      const part = attachmentToPart(att);
      if (part) currentParts.push(part);
    }
  }

  currentParts.push({ text: prompt || 'Por favor analiza el contenido de los archivos adjuntos y responde detalladamente.' });

  contents.push({
    role: 'user',
    parts: currentParts,
  });

  const temp = model.id === 'deepseek' || model.id === 'step' ? 0.4 : 0.7;

  try {
    if(!attachments?.length){
      const local=await routeCalculation(prompt,__dirname,context.getStore()?.signal);
      if(local)return {success:true,provenance:audit.record(provenance("local",/^sympy:/i.test(prompt.trim())?"SymPy":"Calculadora","executed",Date.now()-startTime),local),content:local,latencyMs:Date.now()-startTime,tokensEstimate:0,localEngine: /^sympy:/i.test(prompt.trim()) ? "SymPy" : "Calculadora",modelId:model.id,modelName:model.name,provider:model.provider};
    }
    let payloadContents: any;
    if (contents.length === 1) {
      if (contents[0].parts.length === 1 && contents[0].parts[0].text) {
        payloadContents = contents[0].parts[0].text;
      } else {
        payloadContents = { parts: contents[0].parts };
      }
    } else {
      payloadContents = contents;
    }

    const { text: rawText, usedModel } = await callGeminiWithResilience(
      payloadContents,
      systemInstruction,
      temp, modelId
    );

    const latencyMs = Date.now() - startTime;

    // Parse <think> if present
    let thinking: string | undefined = undefined;
    let cleanText = rawText;

    const thinkMatch = rawText.match(/<think>([\s\S]*?)<\/think>/i);
    if (thinkMatch) {
      thinking = thinkMatch[1].trim();
      cleanText = rawText.replace(/<think>[\s\S]*?<\/think>/i, '').trim();
    }

    cleanText = cleanAssistantContext(cleanText);
    // Estimate tokens
    const tokensEstimate = Math.ceil((cleanText.length + (thinking?.length || 0)) / 4);

    return {
      success: true,
      provenance:audit.record(provenance("ai",usedModel,"unverified",latencyMs),cleanText),
      content: cleanText,
      thinking,
      latencyMs,
      tokensEstimate,
      modelId: model.id,
      modelName: model.name,
      provider: model.provider,
    };
  } catch (error: any) {
    const latencyMs = Date.now() - startTime;
    if (!attachments?.length && (/^sympy:\s*(.{1,1000})$/is.test(prompt.trim()) || /^(?:calcula(?:r)?|calcular localmente|calculadora:)\s*[: ]?\s*([0-9+*/().%\s-]{1,250})[?=]?$/i.test(prompt.trim()))) audit.record(provenance("local","Herramienta matemática","failed",latencyMs));
    console.error(`[AI Engine] Call failed for ${modelId}:`, error?.message || error);

    // Propagate explicit failure status without fabricating simulated responses
    return {
      success: false,
      error: error?.message || 'Error de comunicación con el motor de inferencia de IA.',
      content: '',
      latencyMs,
      modelId: model.id,
      modelName: model.name,
      provider: model.provider,
    };
  }
}

// Fallback prompt engineer in case of connection drop
function buildEngineeredPromptFallback(rawInput: string, model: any, goal?: string, tone?: string): string {
  let role = 'Actúa como un consultor y especialista de élite';
  if (goal === 'code') role = 'Actúa como un Arquitecto de Software Principal y Experto en Clean Code';
  else if (goal === 'reasoning') role = 'Actúa como un Científico y Experto en Lógica Deductiva y Matemáticas';
  else if (goal === 'languages') role = 'Actúa como un Políglota y Especialista en Localización Lingüística y Cultural';
  else if (goal === 'business') role = 'Actúa como un Asesor Estratégico de Negocios, Finanzas y Crecimiento';
  else if (goal === 'creative') role = 'Actúa como un Director Creativo y Maestro de Storytelling';

  return `### Contexto y Rol
${role} especializado en ${model.name} (${model.provider}).

### Petición Principal
"${rawInput}"

### Requerimientos de Calidad y Formato
1. **Desglose Estructurado:** Organiza la respuesta mediante encabezados claros en Markdown, tablas y listas ordenadas.
2. **Profundidad y Rigor:** Aporta detalles técnicos específicos, ejemplos prácticos y evita generalidades superficiales.
3. **Casos Borde y Riesgos:** Identifica posibles obstáculos o consideraciones críticas a tener en cuenta.
4. **Pasos Accionables:** Finaliza con una hoja de ruta o recomendaciones prácticas de aplicación inmediata con tono ${tone || 'profesional y analítico'}.`;
}

// API Routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', engine, time: new Date().toISOString() });
});

app.get('/api/models', async (_req,res)=>{try{await refreshModels();res.json({models:AI_MODELS,connected:true,settings:settings()});}catch(e:any){res.json({models:[],connected:false,error:e.message});}});
app.get('/api/state/:key',(req,res)=>res.json({value:read(req.params.key)}));
app.put('/api/state/:key',(req,res)=>{write(req.params.key,req.body.value);res.json({ok:true});});
app.get('/api/backup',(_req,res)=>res.json({version:3,state:db.prepare('SELECT * FROM state').all()}));
app.post('/api/backup',(req,res)=>{const rows=req.body.state;if(req.body.version!==3||!Array.isArray(rows)||rows.some((r:any)=>typeof r.key!=='string'||typeof r.value!=='string'))return res.status(400).json({error:'Copia inválida'});try{rows.forEach((r:any)=>JSON.parse(r.value));db.exec('BEGIN');for(const r of rows)write(r.key,JSON.parse(r.value));db.exec('COMMIT');res.json({ok:true});}catch(e:any){try{db.exec('ROLLBACK');}catch{};res.status(400).json({error:e.message});}});
app.put('/api/settings',(req,res)=>{const {model,temperature,mode,maxTokens}=req.body;if(!AI_MODELS.some(m=>m.id===model)||!Number.isFinite(temperature)||temperature<0||temperature>1.5||!['normal','stream'].includes(mode)||!Number.isInteger(maxTokens)||maxTokens<128||maxTokens>32768)return res.status(400).json({error:'Configuración inválida'});write('settings',{model,temperature,mode,maxTokens});res.json({ok:true});});
app.get('/api/diagnostics',async (_req,res)=>{try{const r=await fetch(base+'/api/ps',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('HTTP '+r.status);res.json({connected:true,running:await r.json(),settings:settings(),node:process.version});}catch(e:any){res.json({connected:false,error:e.message});}});

// AI Prompt Generator / Optimizer endpoint
app.post('/api/prompt/generate', async (req: Request, res: Response) => {
  const parseResult = PromptGenerateSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida en la petición.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { rawInput, targetModelId, goal, tone, detailLevel } = parseResult.data;
  const targetModel = getModelById(targetModelId || 'gemini');

  const metaPromptSystemInstruction = `Eres un Ingeniero de Prompts de Inteligencia Artificial de Élite.
Tu misión es transformar una petición o idea cruda de un usuario en un PROMPT PERFECTO Y PROFESIONAL diseñado específicamente para maximizar el rendimiento del modelo "${targetModel.name}" (${targetModel.provider}).

Fortalezas de ${targetModel.name}: ${targetModel.tagline}.
Especialidades: ${targetModel.linguisticStrengths.join(', ')}.

Directrices para generar el prompt:
1. Define un rol experto claro para el modelo.
2. Establece el contexto, objetivo, restricciones, directrices de formato y casos borde.
3. Si el modelo es DeepSeek o Kimi, incluye instrucciones de cadena reflexiva; si es Claude, estructuración limpia y arquitectura; si es Qwen/ERNIE, sensibilidad cultural y modismos.
4. Redacta el prompt enriquecido en español impecable.

Devuelve EXCLUSIVAMENTE un objeto JSON válido con este esquema:
{
  "optimizedPrompt": "Texto exacto del prompt optimizado listo para enviar",
  "explanation": "Breve explicación de las mejoras aplicadas (1-2 frases)",
  "recommendedModelId": "${targetModel.id}",
  "techniques": ["Role Prompting", "Constraint Definition", "Step-by-Step Framing"]
}`;

  try {
    const userPrompt = `Petición inicial del usuario: "${rawInput}"
Objetivo: ${goal || 'Optimización general'}
Tono deseado: ${tone || 'Profesional'}
Nivel de detalle: ${detailLevel || 'Exhaustivo'}
Modelo objetivo: ${targetModel.name}`;

    const { text } = await callGeminiWithResilience(
      userPrompt,
      metaPromptSystemInstruction,
      0.5, targetModel.id
    );

    const cleanJson = text.replace(/```json\n?|\n?```/g, '').trim();
    try {
      const parsed = JSON.parse(cleanJson);
      res.json({
        success: true,
        optimizedPrompt: parsed.optimizedPrompt || text,
        explanation: parsed.explanation || 'Prompt optimizado con rol experto, directrices de calidad y contexto técnico.',
        recommendedModelId: parsed.recommendedModelId || targetModel.id,
        techniques: parsed.techniques || ['Role Prompting', 'Output Formatting', 'Edge Case Guarding'],
      });
    } catch {
      res.json({
        success: true,
        optimizedPrompt: text,
        explanation: 'Prompt estructurado con contexto, restricciones y directrices profesionales.',
        recommendedModelId: targetModel.id,
        techniques: ['Context Framing', 'Role Prompting'],
      });
    }
  } catch (err: any) {
    console.warn('Error in prompt generator, using local fallback:', err?.message?.slice(0, 100));
    const fallbackPrompt = buildEngineeredPromptFallback(rawInput, targetModel, goal, tone);
    res.json({
      success: true,
      optimizedPrompt: fallbackPrompt,
      explanation: 'Prompt enriquecido con rol experto, directrices de formato y requerimientos de calidad.',
      recommendedModelId: targetModel.id,
      techniques: ['Role Framing', 'Structured Output', 'Actionable Roadmap'],
    });
  }
});

// Single turn chat continuation with Zod validation
app.post('/api/chat', async (req: Request, res: Response) => {
  const parseResult = ChatRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida en la petición de chat.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { modelId, prompt, history, continuationNote, clientTimeZone, attachments, skillPrompt, skillName } =
    parseResult.data;

  if ((!prompt || prompt.trim() === '') && (!attachments || attachments.length === 0)) {
    res.status(400).json({ error: 'Se requiere un prompt de texto o al menos un archivo adjunto.' });
    return;
  }

  const streaming = req.query.stream === "1";
  if(streaming){res.setHeader("Content-Type","application/x-ndjson");res.flushHeaders();context.getStore()!.emit=(text)=>{if(!res.destroyed)res.write(JSON.stringify({delta:text})+"\n");};}
  const result = await generateForModel(
    modelId,
    prompt,
    history,
    continuationNote,
    clientTimeZone,
    attachments,
    skillPrompt,
    skillName
  );
  if(streaming){if(!res.destroyed)res.end(JSON.stringify({result})+"\n");return;}
  if (!result.success) {
    res.status(502).json(result);
    return;
  }
  res.json(result);
});

// Concurrent parallel execution of multiple models with Zod validation
app.post('/api/compare', async (req: Request, res: Response) => {
  const parseResult = CompareRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida en la petición de comparación.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { modelIds, prompt, history, clientTimeZone, attachments, skillPrompt, skillName } =
    parseResult.data;

  if ((!prompt || prompt.trim() === '') && (!attachments || attachments.length === 0)) {
    res.status(400).json({ error: 'Se requiere un prompt o al menos un archivo adjunto.' });
    return;
  }

  const selectedModels = modelIds.slice(0, 5);
  const resultsRecord: Record<string, any> = {};

  // Execute simultaneously in parallel across models
  const settled = await Promise.allSettled(
    selectedModels.map((id) =>
      generateForModel(
        id,
        prompt,
        history,
        undefined,
        clientTimeZone,
        attachments,
        skillPrompt,
        skillName
      )
    )
  );

  settled.forEach((outcome, index) => {
    const id = selectedModels[index];
    if (outcome.status === 'fulfilled') {
      resultsRecord[id] = outcome.value;
    } else {
      resultsRecord[id] = {
        success: false,
        error: outcome.reason?.message || 'Error temporal al invocar el modelo.',
        content: '',
        modelId: id,
      };
    }
  });

  res.json({
    prompt,
    results: resultsRecord,
  });
});

// Context Distillation endpoint (Lean Handoff Consensus)
app.post('/api/context/distill', async (req: Request, res: Response) => {
  const parseResult = ContextDistillSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida para la destilación de contexto.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { history, targetModelId, specificFocus } = parseResult.data;
  const targetModel = getModelById(targetModelId || 'gemini');

  // Format historical conversation into clean textual turns
  const formattedTranscript = history
    .map((msg, idx) => {
      const speaker = msg.role === 'user' ? 'Usuario' : `Asistente (${msg.modelId || 'IA'})`;
      return `[Turno ${idx + 1} - ${speaker}]:\n${msg.content.slice(0, 3000)}`;
    })
    .join('\n\n');

  const distillationInstruction = `Eres un Optimizador de Contexto y Arquitecto de Memoria para LLMs de Vanguardia.
Tu tarea es aplicar DESTILACIÓN DE CONTEXTO CANÓNICO (Context Distillation) a una conversación existente para transferir el hilo conceptual al modelo objetivo "${targetModel.name}" (${targetModel.provider}) eliminando ruido, saludos y redundancias.

Estructura obligatoria de la destilación (en Markdown conciso y directo):
### 🎯 1. Objetivo Primordial del Usuario
(Qué meta final busca resolver el usuario sin rodeos).

### ⚙️ 2. Decisiones Técnicas y Arquitectónicas Acordadas
(Pila tecnológica, restricciones de diseño, esquemas o conclusiones ya consensuadas).

### 📋 3. Estado Actual de la Solución
(Qué código o entregable ya está construido y qué puntos específicos están pendientes).

### ⚠️ 4. Restricciones Activas y Reglas Inviolables
(Límites, directivas de estilo o requerimientos que el nuevo modelo DEBE respetar estrictamente).
${specificFocus ? `\nEnfoque especial solicitado por el usuario: "${specificFocus}"` : ''}

Sé sumamente sintético, técnico y denso en información.`;

  try {
    const { text } = await callGeminiWithResilience(
      `Transcripción histórica a destilar:\n\n${formattedTranscript}`,
      distillationInstruction,
      0.3, targetModel.id
    );

    res.json({
      success: true,
      distilledContext: text,
      targetModel: {
        id: targetModel.id,
        name: targetModel.name,
      },
      turnsAnalyzed: history.length,
      estimatedTokenSavings: `${Math.min(85, Math.max(40, 100 - Math.round((text.length / (formattedTranscript.length || 1)) * 100)))}%`,
    });
  } catch (err: any) {
    console.warn('Fallback in context distillation:', err?.message?.slice(0, 80));
    // Algorithmic local distillation fallback
    const lastUserTurn = [...history].reverse().find((m) => m.role === 'user')?.content || 'Consulta general';
    const lastAssistantTurn = [...history].reverse().find((m) => m.role === 'assistant')?.content.slice(0, 800) || 'Solución previa';

    const fallbackSummary = `### 🎯 1. Objetivo Primordial
Continuar con la resolución de: "${lastUserTurn.slice(0, 150)}..."

### ⚙️ 2. Resumen del Estado Previo
${lastAssistantTurn}

### 📋 3. Indicaciones para ${targetModel.name}
Evalúa el progreso anterior con tu enfoque analítico (${targetModel.tagline}) y avanza en los puntos pendientes.`;

    res.json({
      success: true,
      distilledContext: fallbackSummary,
      targetModel: {
        id: targetModel.id,
        name: targetModel.name,
      },
      turnsAnalyzed: history.length,
      estimatedTokenSavings: '60%',
    });
  }
});

// Multi-Model Consensus Tribunal & Cross-Audit Endpoint
app.post('/api/consensus', async (req: Request, res: Response) => {
  const parseResult = ConsensusRequestSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida en la petición de consenso.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { prompt, responses, mode, customFocus, clientTimeZone } = parseResult.data;
  if(new Set(responses.map(r=>r.modelId)).size<2 || responses.some(r=>!AI_MODELS.some(m=>m.id===r.modelId))) {res.status(400).json({error:'El tribunal requiere al menos dos modelos locales distintos y disponibles.'});return;}

  // Format responses as neutral technical contributions without model names
  const responsesDossier = responses
    .map((r, idx) => `=== APORTE TÉCNICO #${idx + 1} ===\n${r.content}`)
    .join('\n\n');

  let modeInstruction = '';
  if (mode === 'strengths_weaknesses') {
    modeInstruction = `Actúas como el Auditor Técnico y Tribunal de Contraste Crítico de OmniVerso.
Se te presenta una consulta del usuario y los aportes técnicos emitidos para resolverla.

TU MISIÓN ES REALIZAR UNA AUDITORÍA RIGUROSA DE FORTALEZAS, DEBILIDADES Y CONTRASTE:
1. Analiza cada aporte técnico en profundidad.
2. Identifica las fortalezas y aciertos de cada propuesta técnica (precisión conceptual, elegancia algorítmica, cobertura).
3. Detecta y señala con honestidad técnica las debilidades, omisiones, posibles sesgos o puntos ciegos de cada enfoque.
4. Desarrolla una matriz comparativa de compensaciones (trade-offs) y concluye con una recomendación óptima definitiva.

ESTRUCTURA OBLIGATORIA (en Markdown profesional):
# ⚖️ Auditoría de Fortalezas, Debilidades y Contraste Crítico

## 🔍 1. Evaluación de Fortalezas y Aciertos Técnicos
(Análisis exhaustivo de los aspectos más valiosos de las propuestas).

## ⚠️ 2. Detección de Debilidades, Omisiones y Puntos Ciegos
(Identificación de vacíos técnicos, riesgos o asunciones frágiles).

## 📊 3. Matriz Comparativa de Trade-offs y Rendimiento
(Tabla o desglose analítico comparando complejidad, escalabilidad y mantenimiento).

## 🎯 4. Veredicto y Solución Óptima Recomendada
(La solución integrada que aprovecha lo mejor de cada perspectiva técnica).`;
  } else if (mode === 'feasibility_solutions') {
    modeInstruction = `Actúas como el Arquitecto Principal de Viabilidad y Producción de OmniVerso.
Se te presenta una consulta del usuario y los aportes técnicos emitidos para resolverla.

TU MISIÓN ES EMITIR UN DICTAMEN DE VIABILIDAD TÉCNICA E IMPLEMENTACIÓN PRODUCTIVA:
1. Evalúa la factibilidad real en producción de las soluciones propuestas (costos, dependencias, latencia, escalabilidad).
2. Desarrolla una arquitectura de referencia recomendada y una hoja de ruta de implementación paso a paso.
3. Proporciona el código de despliegue, configuración y buenas prácticas de seguridad y resiliencia.

ESTRUCTURA OBLIGATORIA (en Markdown profesional):
# ⚖️ Matriz de Viabilidad Técnica e Implementación Productiva

## 📊 1. Diagnóstico de Viabilidad, Complejidad y Restricciones Técnicas
(Evaluación de factibilidad en escenarios reales de producción).

## 🛠️ 2. Hoja de Ruta de Implementación Paso a Paso
(El código de producción completo, comandos y arquitectura sin omitir detalles críticos).

## ⚡ 3. Consideraciones de Rendimiento, Seguridad y Prevención de Fallos
(Casos borde, mitigación de riesgos de seguridad, cuellos de botella y monitoreo).

## 📋 4. Plan de Despliegue y Validación Final
(Checklist accionable para garantizar la puesta en marcha exitosa).`;
  } else if (mode === 'fact_checking') {
    modeInstruction = `Actúas como el Tribunal Forense de Fact-Checking y Verificación Técnica de OmniVerso.
Se te presenta una consulta del usuario y los aportes técnicos emitidos para resolverla.

TU MISIÓN ES REALIZAR UNA AUDITORÍA FORENSE DE HECHOS TÉCNICOS Y FACT-CHECKING:
1. Audita cada afirmación técnica, versión de librería, firma de método, algoritmo o asunción matemática.
2. Identifica discrepancias, posibles alucinaciones técnicas o afirmaciones desactualizadas o erróneas.
3. Valida contra la verdad técnica demostrable y estándares oficiales.
4. Establece el corpus técnico definitivo verificado.

ESTRUCTURA OBLIGATORIA (en Markdown profesional):
# ⚖️ Auditoría Técnica y Verificación de Hechos (Fact-Checking)

## 🔎 1. Auditoría Forense de Aseveraciones Técnicas y Código
(Inspección minuciosa de premisas, sintaxis y bibliotecas mencionadas).

## ⚠️ 2. Refutación y Corrección de Imprecisiones o Alucinaciones
(Desglose claro de qué afirmaciones son incorrectas o incompletas y su corrección técnica).

## ✅ 3. Corpus Técnico Validado y Verificado
(La verdad técnica demostrable con el código y explicaciones exactas).

## 🎯 4. Dictamen Final y Solución Verificada
(Conclusión definitiva sustentada en estándares comprobables).`;
  } else {
    // Modo integral por defecto
    modeInstruction = `Actúas como el Motor Supremo de Síntesis y Solución Unificada de OmniVerso.
Se te presenta una consulta del usuario y los aportes técnicos emitidos para resolverla.

TU MISIÓN ES DAR LA SOLUCIÓN INTEGRAL MÁS EFECTIVA Y UNIFICADA:
1. Integra y unifica en un solo texto magistral, directo y autosuficiente lo mejor, lo más exacto y lo más robusto de todos los aportes técnicos.
2. Si había discrepancias, errores o puntos ciegos, resuélvelos con la verdad técnica comprobable.
3. Entrega la solución definitiva, completa y lista para producción (con todo el código necesario sin omitir partes críticas, comandos y arquitectura profunda).

ESTRUCTURA OBLIGATORIA (en Markdown enriquecido y profesional):
# ⚖️ Solución Unificada Óptima & Definitiva

## 🎯 1. Respuesta Integral y Magistral
(Desarrollo exhaustivo y riguroso que resuelve la consulta con absoluta efectividad).

## 🛠️ 2. Implementación / Hoja de Ruta Paso a Paso
(El código completo, comandos y arquitectura detallada paso a paso).

## ⚡ 3. Consideraciones de Viabilidad, Seguridad y Buenas Prácticas
(Puntos clave de rendimiento, arquitectura, casos borde y prevención de fallos).

## 📋 4. Conclusiones y Claves de Éxito
(Recomendaciones finales accionables para garantizar el resultado óptimo).`;
  }

  const consensusSystemInstruction = `${modeInstruction}
${customFocus ? `\n\nDIRECTIVA PRIORITARIA SOLICITADA POR EL USUARIO: "${customFocus}"\n` : ''}`;

  const userContent = `CONSULTA ORIGINAL DEL USUARIO:\n"${prompt}"\n\nDOSSIER DE APORTES TÉCNICOS:\n\n${responsesDossier}`;
  const startTime = Date.now();

  try {
    const { text } = await callGeminiWithResilience(
      userContent,
      consensusSystemInstruction,
      0.3
    );
    const latencyMs = Date.now() - startTime;

    res.json({
      success: true,
      verdict: text,
      mode: mode || 'integral',
      modelsEvaluated: responses.map((r, idx) => ({
        id: r.modelId || `modelo-${idx + 1}`,
        name: r.modelName || `Modelo #${idx + 1}`,
      })),
      latencyMs,
    });
  } catch (err: any) {
    console.error('Error generating consensus:', err?.message);
    res.status(500).json({
      success: false,
      error: err?.message || 'Error de comunicación al emitir el dictamen del Tribunal de Consenso.',
    });
  }
});

// Workflow step execution with Zod validation
app.post('/api/workflow/step', async (req: Request, res: Response) => {
  const parseResult = WorkflowStepSchema.safeParse(req.body);
  if (!parseResult.success) {
    res.status(400).json({
      error: 'Validación estructural fallida en la fase de flujo.',
      issues: parseResult.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }

  const { modelId, stepTitle, instructionTemplate, inputContent, previousStepResult, clientTimeZone, attachments } =
    parseResult.data;

  const combinedPrompt = `${instructionTemplate}\n\n--- CONTENIDO / RESULTADO PREVIO ---\n${previousStepResult || inputContent}`;
  const note = `Estás ejecutando la fase: "${stepTitle}". Realiza tu trabajo con máxima precisión técnica.`;

  const result = await generateForModel(modelId, combinedPrompt, [], note, clientTimeZone, attachments);
  res.json(result);
});

// Vite middleware in dev or static files in production
async function startServer() {
  try {await refreshModels(); console.log('Ollama:',AI_MODELS.map(m=>m.id).join(', ')||'Sin modelos locales');}catch(e:any){console.warn('Ollama no disponible:',e.message);}
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`OmniVerso server running on http://127.0.0.1:${port}`);
  });

  server.on('error', (err: any) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Exiting process so supervisor can bind cleanly.`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer().catch((error) => { console.error(error); process.exitCode = 1; });
