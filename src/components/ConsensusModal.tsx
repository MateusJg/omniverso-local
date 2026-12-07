import React, { useState, useEffect } from 'react';
import {
  Scale,
  Sparkles,
  Check,
  Copy,
  FileDown,
  MessageSquare,
  RefreshCw,
  X,
  AlertTriangle,
  Cpu
} from 'lucide-react';
import { AI_MODELS, placeholder } from '../data/models';
import { MarkdownView } from './MarkdownView';
import { ChatMessage } from '../types/models';

export interface ConsensusModelResponse {
  modelId: string;
  modelName?: string;
  content: string;
}

interface ConsensusModalProps {
  isOpen: boolean;
  onClose: () => void;
  prompt: string;
  responses: ConsensusModelResponse[];
  onContinueInChat?: (verdict: string, note?: string) => void;
  onAddMessageToExport?: (msg: ChatMessage) => void;
}

export const ConsensusModal: React.FC<ConsensusModalProps> = ({
  isOpen,
  onClose,
  prompt,
  responses,
  onContinueInChat,
  onAddMessageToExport,
}) => {
  const [customFocus, setCustomFocus] = useState('');
  const [consensusMode, setConsensusMode] = useState<'integral' | 'strengths_weaknesses' | 'feasibility_solutions' | 'fact_checking'>('integral');
  const [isLoading, setIsLoading] = useState(false);
  const [verdict, setVerdict] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchConsensus = async (focusText = customFocus) => {
    if (!prompt.trim() || responses.length < 2) return;
    setIsLoading(true);
    setError(null);

    try {
      const resp = await fetch('/api/consensus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          responses: responses.map((r) => ({
            modelId: r.modelId,
            modelName: r.modelName || AI_MODELS.find((m) => m.id === r.modelId)?.name,
            content: r.content,
          })),
          mode: consensusMode,
          customFocus: focusText.trim() || undefined,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data.error || 'Error al generar el dictamen de consenso.');
      }

      setVerdict(data.verdict);
      setLatencyMs(data.latencyMs || null);

      // Persist in memory/storage so last verdict is maintained across the app
      try {
        localStorage.setItem(
          'omniversa_last_consensus_verdict_v1',
          JSON.stringify({
            verdict: data.verdict,
            prompt,
            customFocus,
            modelsEvaluated: responses.map((r) => ({ id: r.modelId, name: r.modelName })),
            latencyMs: data.latencyMs,
            timestamp: Date.now(),
          })
        );
      } catch (e) {
        console.warn('Failed to sync consensus verdict to localStorage', e);
      }
    } catch (err: any) {
      console.error('Consensus generation failed:', err);
      setError(err?.message || 'Error de comunicación al generar el consenso.');
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-generate on open if not yet generated
  useEffect(() => {
    if (isOpen && !verdict && !isLoading && responses.length >= 2) {
      fetchConsensus('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (!verdict) return;
    navigator.clipboard.writeText(verdict);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    if (!verdict) return;
    const msg: ChatMessage = {
      id: `consensus-${Date.now()}`,
      role: 'assistant',
      content: verdict,
      modelName: 'Tribunal de Consenso Multimodelo',
      timestamp: Date.now(),
      selectedForExport: true,
      latencyMs: latencyMs || undefined,
    };
    if (onAddMessageToExport) {
      onAddMessageToExport(msg);
    }
  };

  const handleApplyToChat = () => {
    if (!verdict || !onContinueInChat) return;
    onContinueInChat(
      `Continuando a partir de la solución unificada del Tribunal de Consenso Multimodelo:\n\n${verdict}\n\nPor favor continúa implementando los pasos y soluciones descritas.`,
      `Solución unificada generada a partir de ${responses.length} aportes técnicos`
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-750 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950/90 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 via-indigo-600 to-indigo-500 flex items-center justify-center text-white shadow-md">
              <Scale className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-100">
                  Tribunal de Consenso Multimodelo
                </h2>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                  {responses.length} Aportes Sintetizados
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Solución ampliada más efectiva unificada. Sin comparaciones ni mención de modelos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Cerrar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Synthesis Status Banner (without model names) */}
        <div className="px-6 py-2.5 bg-slate-950/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Síntesis colegiada activa:</span>
            <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold">
              {responses.length} Respuestas Técnicas Integradas
            </span>
            <span className="text-slate-500 text-[11px] hidden sm:inline">
              (Enfoque objetivo y unificado sin sesgos ni comparativas de modelos)
            </span>
          </div>

          {latencyMs && (
            <span className="text-[11px] font-mono text-slate-500">
              Generado en {latencyMs}ms
            </span>
          )}
        </div>

        {/* Single Unified Solution Indicator & Focus bar */}
        <div className="px-6 py-3 bg-slate-900 border-b border-slate-800/80 space-y-2.5">
          <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-950/60 via-slate-950/80 to-slate-950/80 border border-indigo-500/30 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/20 text-amber-300 font-bold border border-indigo-500/40 text-sm">
                ⚖️
              </span>
              <div>
                <span className="font-bold text-slate-100 block">
                  Solución Ampliada Más Efectiva Unificada
                </span>
                <span className="text-[11px] text-slate-400">
                  Respuesta técnica directa, autosuficiente e integral construida con lo mejor de las {responses.length} respuestas seleccionadas.
                </span>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30 shrink-0">
              <Check className="w-3 h-3 text-emerald-400" /> Solución Unificada Óptima
            </span>
          </div>

          {/* Mode Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 pb-1">
            <span className="text-[11px] font-semibold text-slate-400">Modo de Consenso:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'integral', label: 'Solución Integral', icon: '⚖️' },
                { id: 'strengths_weaknesses', label: 'Fortalezas & Debilidades', icon: '🔍' },
                { id: 'feasibility_solutions', label: 'Viabilidad & Producción', icon: '🛠️' },
                { id: 'fact_checking', label: 'Fact-Checking', icon: '🔎' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setConsensusMode(m.id as any);
                    setTimeout(() => fetchConsensus(customFocus), 50);
                  }}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all ${
                    consensusMode === m.id
                      ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white'
                  }`}
                >
                  <span>{m.icon}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Focus Option */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              placeholder="Directiva opcional de auditoría (ej. priorizar escalabilidad, verificar seguridad OWASP, costos)..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  fetchConsensus(customFocus);
                }
              }}
              className="flex-1 px-3 py-1.5 text-xs bg-slate-950/80 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              type="button"
              disabled={isLoading}
              onClick={() => fetchConsensus(customFocus)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-sm disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Sintetizando...' : 'Re-sintetizar'}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center space-y-4 text-center animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-lg">
                <Scale className="w-6 h-6 animate-pulse text-amber-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-200">
                  Sintetizando la Solución Ampliada Más Efectiva Unificada...
                </h3>
                <p className="text-xs text-slate-400 max-w-md">
                  Integrando lo mejor de las {responses.length} respuestas técnicas seleccionadas para entregar una respuesta completa, rigurosa y lista para producción.
                </p>
              </div>
              <div className="flex items-center gap-1.5 pt-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                <span className="text-[11px] font-mono text-indigo-300">Construyendo solución unificada definitiva</span>
              </div>
            </div>
          ) : verdict ? (
            <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-slate-100 shadow-inner">
              <MarkdownView content={verdict} />
            </div>
          ) : null}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-950/90 border-t border-slate-800">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!verdict || isLoading}
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold transition-all border border-slate-700/60 disabled:opacity-50"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? '¡Copiado!' : 'Copiar Solución'}</span>
            </button>

            {onAddMessageToExport && (
              <button
                type="button"
                disabled={!verdict || isLoading}
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 hover:text-white text-xs font-semibold transition-all border border-slate-700/60 disabled:opacity-50"
              >
                <FileDown className="w-4 h-4 text-indigo-400" />
                <span>Añadir a Exportación</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onContinueInChat && (
              <button
                type="button"
                disabled={!verdict || isLoading}
                onClick={handleApplyToChat}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/20 disabled:opacity-50"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Continuar con Solución en Chat</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-white text-xs font-semibold transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
