import React, { useState, useEffect, useRef } from 'react';
import {
  Scale,
  Sparkles,
  Check,
  Copy,
  FileDown,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  Cpu,
  Layers,
  Send,
  SplitSquareVertical,
  Paperclip,
  CheckCircle2,
  Bookmark,
  Trash2
} from 'lucide-react';
import { AI_MODELS, placeholder } from '../data/models';
import { MarkdownView } from './MarkdownView';
import { ChatMessage, AttachedFile } from '../types/models';
import { FileAttachmentBar } from './FileAttachmentBar';

interface ConsensusViewProps {
  onNavigateToChat: (prompt: string, note?: string) => void;
  onAddMessageToExport: (msg: ChatMessage | ChatMessage[]) => void;
  chatMessages: ChatMessage[];
}

const RING_PERSISTENCE_KEY = 'omniversa_ring_last_session_v1';
const LAST_CONSENSUS_VERDICT_KEY = 'omniversa_last_consensus_verdict_v1';

interface StoredConsensusVerdict {
  verdict: string;
  prompt: string;
  customFocus?: string;
  modelsEvaluated?: Array<{ id: string; name?: string }>;
  latencyMs?: number;
  timestamp: number;
}

function getStoredConsensusVerdict(): StoredConsensusVerdict | null {
  try {
    const raw = localStorage.getItem(LAST_CONSENSUS_VERDICT_KEY);
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to load stored consensus verdict', err);
  }
  return null;
}

export const ConsensusView: React.FC<ConsensusViewProps> = ({
  onNavigateToChat,
  onAddMessageToExport,
  chatMessages,
}) => {
  const [cachedVerdict] = useState(() => getStoredConsensusVerdict());
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>(() => {
    if (cachedVerdict?.modelsEvaluated && cachedVerdict.modelsEvaluated.length >= 2) {
      return cachedVerdict.modelsEvaluated.map((m) => m.id);
    }
    return AI_MODELS.slice(0,4).map(m=>m.id);
  });
  const [prompt, setPrompt] = useState(cachedVerdict?.prompt || '');
  const [customFocus, setCustomFocus] = useState(cachedVerdict?.customFocus || '');
  const [consensusMode, setConsensusMode] = useState<'integral' | 'strengths_weaknesses' | 'feasibility_solutions' | 'fact_checking'>('integral');
  const [responses, setResponses] = useState<Array<{ modelId: string; modelName?: string; content: string }>>([]);
  const [isDeliberating, setIsDeliberating] = useState(false);
  const [verdict, setVerdict] = useState<string | null>(cachedVerdict?.verdict || null);
  const [latencyMs, setLatencyMs] = useState<number | null>(cachedVerdict?.latencyMs || null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if there is an active Ring session saved
  const [hasRingData, setHasRingData] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(RING_PERSISTENCE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.prompt && parsed.results && Object.keys(parsed.results).length >= 2) {
          setHasRingData(true);
        }
      }
    } catch {
      setHasRingData(false);
    }
  }, []);

  const handleDiscardVerdict = () => {
    setVerdict(null);
    setLatencyMs(null);
    try {
      localStorage.removeItem(LAST_CONSENSUS_VERDICT_KEY);
    } catch (e) {
      console.warn('Failed to clear stored verdict', e);
    }
  };

  // Quick action: load the last session from the Ring
  const handleLoadFromRing = () => {
    try {
      const raw = localStorage.getItem(RING_PERSISTENCE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.prompt) {
        setPrompt(parsed.prompt);
      }
      if (parsed.selectedModelIds && Array.isArray(parsed.selectedModelIds)) {
        setSelectedModelIds(parsed.selectedModelIds.filter((id:string)=>AI_MODELS.some(m=>m.id===id)));
      }
      if (parsed.results) {
        const loadedResponses = Object.entries(parsed.results)
          .filter(([_, r]: any) => r?.content && !r?.error)
          .map(([mId, r]: any) => ({
            modelId: mId,
            modelName: AI_MODELS.find((m) => m.id === mId)?.name,
            content: r.content,
          }));
        setResponses(loadedResponses);
        setVerdict(null);
      }
    } catch (e) {
      console.error('Error loading ring cache in consensus view', e);
    }
  };

  // Quick action: load last turn from Chat
  const handleLoadFromChat = () => {
    const userMsg = [...chatMessages].reverse().find((m) => m.role === 'user');
    if (!userMsg) return;
    setPrompt(userMsg.content);

    const assistantMsgs = chatMessages
      .filter((m) => m.role === 'assistant' && m.content)
      .slice(-4)
      .map((m) => ({
        modelId: m.modelId || 'gemini',
        modelName: m.modelName || AI_MODELS.find((mod) => mod.id === m.modelId)?.name,
        content: m.content,
      }));

    if (assistantMsgs.length >= 2) {
      setResponses(assistantMsgs);
      setSelectedModelIds(assistantMsgs.map((a) => a.modelId));
    }
    setVerdict(null);
  };

  // Run the full consensus deliberation
  const handleRunConsensus = async () => {
    if (!prompt.trim() && attachments.length === 0) return;
    setIsDeliberating(true);
    setError(null);
    const startTime = Date.now();

    try {
      let currentResponses = [...responses];

      // If we don't have at least 2 model responses yet, generate them first via /api/compare
      if (currentResponses.length < 2) {
        const compResp = await fetch('/api/compare', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            modelIds: selectedModelIds.slice(0, 5),
            prompt,
            attachments,
            clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        });

        const compData = await compResp.json();
        if (!compResp.ok || !compData.results) {
          throw new Error(compData.error || 'Error al obtener respuestas de los modelos para el consenso.');
        }

        currentResponses = Object.entries(compData.results)
          .filter(([_, r]: any) => r?.content && !r?.error)
          .map(([mId, r]: any) => ({
            modelId: mId,
            modelName: AI_MODELS.find((m) => m.id === mId)?.name,
            content: r.content,
          }));

        setResponses(currentResponses);
      }

      if (currentResponses.length < 2) {
        throw new Error('Se requieren al menos 2 respuestas válidas de modelos para establecer un consenso.');
      }

      // Now query the Consensus Tribunal endpoint
      const resp = await fetch('/api/consensus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          responses: currentResponses,
          mode: consensusMode,
          customFocus: customFocus.trim() || undefined,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Error al emitir el dictamen del Tribunal de Consenso.');
      }

      const elapsed = Date.now() - startTime;
      setVerdict(data.verdict);
      setLatencyMs(elapsed);

      // Save to memory / localStorage so last verdict is maintained
      try {
        localStorage.setItem(
          LAST_CONSENSUS_VERDICT_KEY,
          JSON.stringify({
            verdict: data.verdict,
            prompt,
            customFocus,
            modelsEvaluated: currentResponses.map((r) => ({ id: r.modelId, name: r.modelName })),
            latencyMs: elapsed,
            timestamp: Date.now(),
          })
        );
      } catch (e) {
        console.warn('Failed to save verdict to localStorage', e);
      }
    } catch (err: any) {
      console.error('Error in consensus deliberation:', err);
      setError(err?.message || 'Error durante la deliberación del tribunal.');
    } finally {
      setIsDeliberating(false);
    }
  };

  const handleCopy = () => {
    if (!verdict) return;
    navigator.clipboard.writeText(verdict);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    if (!verdict) return;
    const msg: ChatMessage = {
      id: `consensus-chamber-${Date.now()}`,
      role: 'assistant',
      content: verdict,
      modelName: 'Tribunal de Consenso Multimodelo',
      timestamp: Date.now(),
      selectedForExport: true,
      latencyMs: latencyMs || undefined,
    };
    onAddMessageToExport(msg);
  };

  const handleContinueInChat = () => {
    if (!verdict) return;
    onNavigateToChat(
      `Continuando a partir de la solución unificada del Tribunal de Consenso Multimodelo:\n\n${verdict}\n\nPor favor continúa implementando los pasos y soluciones descritas.`,
      `Solución unificada acordada a partir de ${responses.length || selectedModelIds.length} aportes técnicos`
    );
  };

  const toggleModelSelection = (modelId: string) => {
    if (selectedModelIds.includes(modelId)) {
      if (selectedModelIds.length <= 2) return; // Keep at least 2 models
      setSelectedModelIds((prev) => prev.filter((id) => id !== modelId));
    } else {
      if (selectedModelIds.length >= 5) {
        setSelectedModelIds((prev) => [...prev.slice(1), modelId]);
      } else {
        setSelectedModelIds((prev) => [...prev, modelId]);
      }
    }
    // Invalidate cached responses when model lineup changes
    setResponses([]);
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-950 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-600 via-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shrink-0">
            <Scale className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                Tribunal de Consenso Multimodelo
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
                Solución Unificada
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
              Integra los aportes técnicos de múltiples modelos para emitir la solución ampliada más efectiva unificada. Sin sesgos, comparaciones ni mención de modelos.
            </p>
          </div>
        </div>

        {/* Quick source import buttons */}
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {hasRingData && (
            <button
              type="button"
              onClick={handleLoadFromRing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-750 text-indigo-300 hover:text-white text-xs font-semibold border border-indigo-500/30 transition-all shadow-sm"
              title="Cargar la última consulta y respuestas generadas en el Ring"
            >
              <SplitSquareVertical className="w-3.5 h-3.5 text-indigo-400" />
              <span>Importar del Ring</span>
            </button>
          )}

          {chatMessages.length >= 2 && (
            <button
              type="button"
              onClick={handleLoadFromChat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-750 text-indigo-300 hover:text-white text-xs font-semibold border border-indigo-500/30 transition-all shadow-sm"
              title="Cargar la última consulta del Chat Unificado"
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
              <span>Importar del Chat</span>
            </button>
          )}
        </div>
      </div>

      {/* Model Selection Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800/90 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-indigo-400" />
            Modelos Deliberantes en el Tribunal ({selectedModelIds.length} seleccionados de los {AI_MODELS.length} disponibles):
          </span>
          <span className="text-[11px] text-slate-500">Mínimo 2, máximo 5 modelos</span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {AI_MODELS.map((m) => {
            const isSelected = selectedModelIds.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleModelSelection(m.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 border ${
                  isSelected
                    ? 'text-white shadow-sm ring-1 ring-white/20'
                    : 'bg-slate-950/60 hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 border-slate-800'
                }`}
                style={isSelected ? { backgroundColor: m.accentColor } : {}}
              >
                <span>{m.shortName}</span>
                {isSelected && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prompt & Audit Directive Input */}
      <div className="relative rounded-2xl bg-slate-900 border border-slate-750 overflow-hidden shadow-lg focus-within:border-indigo-500">
        <FileAttachmentBar
          attachments={attachments}
          onAddAttachments={(files) => setAttachments((prev) => [...prev, ...files])}
          onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
          disabled={isDeliberating}
        />

        {/* Deliberation Mode Selector */}
        <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-400">Modo de Deliberación:</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'integral', label: 'Solución Integral', icon: '⚖️' },
              { id: 'strengths_weaknesses', label: 'Fortalezas & Debilidades', icon: '🔍' },
              { id: 'feasibility_solutions', label: 'Viabilidad & Producción', icon: '🛠️' },
              { id: 'fact_checking', label: 'Fact-Checking Técnico', icon: '🔎' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setConsensusMode(m.id as any)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  consensusMode === m.id
                    ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-750 hover:text-white'
                }`}
              >
                <span>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Introduce la consulta o problema técnico a contrastar y deliberar en el Tribunal de Consenso..."
            className="w-full text-sm bg-transparent text-slate-100 placeholder-slate-500 resize-none focus:outline-none"
          />
        </div>

        {/* Toolbar with directive input & Deliberate button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 bg-slate-950/70 border-t border-slate-800/80 gap-3">
          <div className="flex items-center gap-2 flex-1">
            <input
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              placeholder="Directiva opcional de auditoría (ej. priorizar escalabilidad, verificar seguridad OWASP, costos)..."
              className="w-full max-w-md px-3 py-1.5 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            {responses.length >= 2 && (
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-500/30">
                ✓ {responses.length} respuestas cargadas
              </span>
            )}

            <button
              type="button"
              disabled={(!prompt.trim() && attachments.length === 0) || isDeliberating}
              onClick={handleRunConsensus}
              className="flex items-center gap-2 py-2 px-5 rounded-xl bg-gradient-to-r from-amber-600 via-indigo-600 to-indigo-500 hover:from-amber-500 hover:to-indigo-400 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/25"
            >
              {isDeliberating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                  <span>Deliberando Tribunal...</span>
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4 text-amber-300" />
                  <span>Deliberar y Emitir Veredicto</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Deliberation Status / Loading View */}
      {isDeliberating && (
        <div className="p-12 rounded-3xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center space-y-4 text-center animate-in fade-in">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-amber-400 shadow-xl">
            <Scale className="w-7 h-7 animate-pulse text-amber-300" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-100">
              Tribunal de Consenso en Sesión Plenaria
            </h3>
            <p className="text-xs text-slate-400 max-w-lg">
              Auditando aciertos y desaciertos, evaluando viabilidades técnicas y sintetizando la solución unificada óptima de los modelos seleccionados.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping"></span>
            <span className="text-xs font-mono text-indigo-300">Cruzando argumentos técnicos imparciales</span>
          </div>
        </div>
      )}

      {/* Error View */}
      {error && !isDeliberating && (
        <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-rose-200 text-xs flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Unified Verdict Output View */}
      {verdict && !isDeliberating && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl space-y-0 animate-in fade-in">
          {/* Verdict Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-950/90 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center font-bold">
                ⚖️
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">
                  Solución Ampliada Más Efectiva Unificada
                </h3>
                <p className="text-xs text-slate-400">
                  Dictamen unificado emitido con éxito {latencyMs ? `en ${latencyMs}ms` : ''}. Sin sesgos ni comparaciones entre modelos.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold transition-all border border-slate-700/60"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? '¡Copiado!' : 'Copiar Solución'}</span>
              </button>

              <button
                type="button"
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold transition-all border border-slate-700/60"
              >
                <FileDown className="w-3.5 h-3.5 text-indigo-400" />
                <span>Añadir a Exportación</span>
              </button>

              <button
                type="button"
                onClick={handleDiscardVerdict}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 text-xs font-semibold transition-all border border-slate-700/60"
                title="Descartar este dictamen de la memoria y empezar una nueva deliberación"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Descartar Veredicto</span>
              </button>

              <button
                type="button"
                onClick={handleContinueInChat}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Continuar Solución en Chat</span>
              </button>
            </div>
          </div>

          {/* Verdict Markdown Body */}
          <div className="p-6 text-slate-100">
            <MarkdownView content={verdict} />
          </div>
        </div>
      )}
    </div>
  );
};
