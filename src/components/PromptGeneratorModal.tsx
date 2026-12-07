import React, { useState, useEffect } from 'react';
import {
  Wand2,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  Send,
  X,
  RefreshCw,
  Code2,
  Brain,
  Languages,
  TrendingUp,
  Feather,
  ShieldAlert,
  Bookmark,
  Trash2,
  Search,
  Clock,
  Filter
} from 'lucide-react';
import { AI_MODELS, placeholder } from '../data/models';
import { ModelBadge } from './ModelBadge';
import { useSavedPrompts } from '../utils/promptStorage';
import { SavedPrompt } from '../types/models';

interface PromptGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPrompt?: string;
  activeModelId: string;
  onApplyPrompt: (optimizedPrompt: string, sendImmediately?: boolean) => void;
}

export const PromptGeneratorModal: React.FC<PromptGeneratorModalProps> = ({
  isOpen,
  onClose,
  initialPrompt = '',
  activeModelId,
  onApplyPrompt,
}) => {
  const { prompts, savePrompt, deleteSavedPrompt } = useSavedPrompts();
  const [activeTab, setActiveTab] = useState<'generate' | 'library'>('generate');

  const [rawInput, setRawInput] = useState(initialPrompt);
  const [targetModelId, setTargetModelId] = useState(activeModelId);
  const [goal, setGoal] = useState<'general' | 'code' | 'reasoning' | 'languages' | 'business' | 'creative' | 'critical'>('general');
  const [tone, setTone] = useState<string>('Profesional y analítico');
  const [detailLevel, setDetailLevel] = useState<string>('Exhaustivo con casos borde');
  const [isGenerating, setIsGenerating] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<{
    optimizedPrompt: string;
    explanation?: string;
    techniques?: string[];
    savedId?: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Library tab filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('todos');
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setRawInput(initialPrompt);
    }
  }, [initialPrompt]);

  useEffect(() => {
    setTargetModelId(activeModelId);
  }, [activeModelId]);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    if (!rawInput.trim() || isGenerating) return;
    setIsGenerating(true);

    try {
      const response = await fetch('/api/prompt/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawInput,
          targetModelId,
          goal,
          tone,
          detailLevel,
        }),
      });

      const data = await response.json();
      if (data.optimizedPrompt) {
        // Automatically store the generated prompt in the persistent library!
        const targetModel = AI_MODELS.find((m) => m.id === targetModelId);
        const saved = savePrompt({
          title: rawInput.trim().slice(0, 50) + (rawInput.trim().length > 50 ? '...' : ''),
          prompt: data.optimizedPrompt,
          originalInput: rawInput,
          targetModelId,
          goal,
          tone,
          explanation: data.explanation,
          tags: [goal, targetModel?.shortName || targetModelId],
        });

        setGeneratedResult({
          optimizedPrompt: data.optimizedPrompt,
          explanation: data.explanation,
          techniques: data.techniques || ['Role Prompting', 'Structured Output', 'Constraint Guarding'],
          savedId: saved.id,
        });

        setJustSaved(true);
        setTimeout(() => setJustSaved(false), 5000);
      }
    } catch (err) {
      console.error('Error generating prompt:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDiscardGenerated = () => {
    if (generatedResult?.savedId) {
      deleteSavedPrompt(generatedResult.savedId);
    }
    setGeneratedResult(null);
    setJustSaved(false);
  };

  const handleDiscardInputDraft = () => {
    setRawInput('');
  };

  const handleCopy = () => {
    if (!generatedResult) return;
    navigator.clipboard.writeText(generatedResult.optimizedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyLibraryPrompt = (p: SavedPrompt) => {
    navigator.clipboard.writeText(p.prompt);
    setCopiedPromptId(p.id);
    setTimeout(() => setCopiedPromptId(null), 2000);
  };

  const goalsList = [
    { id: 'general', label: 'General / Claridad', icon: Sparkles },
    { id: 'code', label: 'Código & Arquitectura', icon: Code2 },
    { id: 'reasoning', label: 'Razonamiento & Lógica', icon: Brain },
    { id: 'languages', label: 'Traducción & Cultura', icon: Languages },
    { id: 'business', label: 'Negocio & Finanzas', icon: TrendingUp },
    { id: 'creative', label: 'Storytelling & Contenido', icon: Feather },
    { id: 'critical', label: 'Crítica Sin Filtros', icon: ShieldAlert },
  ];

  const quickIdeas = [
    'Cómo auditar y refactorizar una función lenta en TypeScript',
    'Explicar la diferencia entre RAG y Fine-Tuning para directivos',
    'Traducir modismos chinos de negocios al español con ejemplos',
    'Plan de monetización y modelo de pricing para una SaaS B2B',
    'Demostración matemática de la complejidad temporal de QuickSort',
  ];

  // Tags in library
  const allTags = Array.from(
    new Set(prompts.flatMap((p) => p.tags || []).filter(Boolean))
  );

  const filteredLibraryPrompts = prompts.filter((p) => {
    const matchesSearch =
      searchQuery === '' ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.prompt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.tags && p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));

    const matchesTag =
      selectedTag === 'todos' ||
      (p.tags && p.tags.includes(selectedTag));

    return matchesSearch && matchesTag;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-slate-750 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-3 px-6 py-4 border-b border-slate-800 bg-slate-950/70 pr-14">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 flex items-center justify-center text-indigo-400 border border-indigo-500/30 shrink-0">
              <Wand2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>Generador & Biblioteca de Prompts IA</span>
              </h2>
              <p className="text-xs text-slate-400 hidden sm:block">
                Crea prompts de ingeniería experta o reutiliza los prompts almacenados en tu biblioteca.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switchers */}
            <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('generate')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'generate'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Diseñar Prompt</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'library'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Biblioteca de Prompts ({prompts.length})</span>
              </button>
            </div>
          </div>

          {/* Close button pinned to top right corner */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors z-20"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab 1: Prompt Generator View */}
        {activeTab === 'generate' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Controls & Input */}
            <div className="lg:col-span-6 space-y-4">
              {/* Raw Input Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Tu idea, pregunta o petición inicial
                  </label>
                  {rawInput.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={handleDiscardInputDraft}
                      className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
                      title="Descartar borrador inicial"
                    >
                      <Trash2 className="w-3 h-3 text-rose-400" />
                      <span>Descartar texto</span>
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Escribe lo que quieres pedirle a la IA (ej. 'explícame microservicios' o 'crea un plan de marketing para una app')..."
                  className="w-full p-3 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none transition-colors"
                />
                {/* Quick inspiration chips */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[10px] text-slate-500 self-center">Ideas rápidas:</span>
                  {quickIdeas.slice(0, 3).map((idea, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRawInput(idea)}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/80 hover:bg-slate-800 text-slate-400 hover:text-slate-200 truncate max-w-[200px] transition-colors"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Model Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Modelo de IA Destino para Optimizar
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={targetModelId}
                    onChange={(e) => setTargetModelId(e.target.value)}
                    className="flex-1 p-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    {AI_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.provider}) - {m.badge}
                      </option>
                    ))}
                  </select>
                  <ModelBadge modelId={targetModelId} size="md" />
                </div>
              </div>

              {/* Goal / Persona Selector */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Objetivo Principal del Prompt
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {goalsList.map((g) => {
                    const Icon = g.icon;
                    const isSelected = goal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGoal(g.id as any)}
                        className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium border text-left transition-all ${
                          isSelected
                            ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-sm'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                        <span className="truncate">{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Advanced Parameters */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Tono Deseado</label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Profesional y analítico">Profesional & Analítico</option>
                    <option value="Conciso y directo al grano">Conciso & Directo</option>
                    <option value="Académico y formal">Académico & Formal</option>
                    <option value="Creativo y persuasivo">Creativo & Persuasivo</option>
                    <option value="Crítico y sin rodeos">Crítico sin filtros (estilo Grok)</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Nivel de Detalle</label>
                  <select
                    value={detailLevel}
                    onChange={(e) => setDetailLevel(e.target.value)}
                    className="w-full p-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Exhaustivo con casos borde y ejemplos">Exhaustivo & Casos borde</option>
                    <option value="Estructurado paso a paso">Estructurado paso a paso</option>
                    <option value="Resumido en puntos clave">Puntos clave esenciales</option>
                  </select>
                </div>
              </div>

              {/* Generate Button */}
              <button
                type="button"
                disabled={!rawInput.trim() || isGenerating}
                onClick={handleGenerate}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-md mt-2"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Ingeniando Prompt Experto...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>Generar Prompt Optimizado con IA</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Column: Output / Generated Prompt Preview */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-4 bg-slate-950/60 p-4 rounded-2xl border border-slate-800">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400" />
                    <span>Prompt Optimizado Resultante</span>
                  </span>

                  {/* Auto-saved indicator */}
                  {justSaved && (
                    <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1 animate-in fade-in">
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>✓ Guardado en Biblioteca</span>
                    </span>
                  )}
                </div>

                {generatedResult ? (
                  <div className="space-y-3">
                    {/* Techniques applied */}
                    {generatedResult.techniques && (
                      <div className="flex flex-wrap gap-1.5">
                        {generatedResult.techniques.map((t, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 border border-indigo-800/40 font-mono"
                          >
                            ✓ {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Explanation */}
                    {generatedResult.explanation && (
                      <p className="text-[11px] text-slate-400 italic bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80">
                        💡 {generatedResult.explanation}
                      </p>
                    )}

                    {/* Prompt Textbox */}
                    <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-750 text-xs font-mono text-slate-200 leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap select-all">
                      {generatedResult.optimizedPrompt}
                    </div>
                  </div>
                ) : (
                  <div className="min-h-[260px] flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-800 rounded-xl text-slate-500">
                    <Wand2 className="w-8 h-8 text-slate-600 mb-2" />
                    <p className="text-xs font-medium text-slate-400">
                      Tu prompt perfeccionado aparecerá aquí
                    </p>
                    <p className="text-[11px] text-slate-500 max-w-xs mt-1">
                      Escribe tu petición y pulsa "Generar Prompt Optimizado con IA". Se guardará automáticamente en tu biblioteca para que lo uses cuantas veces quieras.
                    </p>
                  </div>
                )}
              </div>

              {/* Bottom Actions if Generated */}
              {generatedResult && (
                <div className="space-y-2 pt-3 border-t border-slate-800/80 animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                      title="Copiar prompt al portapapeles"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 font-bold">¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDiscardGenerated}
                      className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800/60 text-xs font-semibold transition-colors"
                      title="Descartar este prompt y eliminarlo de la biblioteca"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                      <span>Descartar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onApplyPrompt(generatedResult.optimizedPrompt, false);
                        onClose();
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-md"
                    >
                      <span>Insertar</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onApplyPrompt(generatedResult.optimizedPrompt, true);
                      onClose();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold transition-colors shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Insertar y Enviar Inmediatamente</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('library');
                    }}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-850 text-indigo-300 text-xs font-semibold transition-colors border border-slate-800"
                    title="Ya se guardó en tu biblioteca. Ver todos los guardados."
                  >
                    <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Guardado en Biblioteca · Ver en Biblioteca de Prompts</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Saved Prompts Library View */}
        {activeTab === 'library' && (
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Search & Tag Filter Bar */}
            <div className="p-4 bg-slate-900 border-b border-slate-800 space-y-3 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar en tus prompts guardados por título, contenido o etiqueta..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {allTags.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  <span className="text-slate-500 text-[11px] flex items-center gap-1 mr-1">
                    <Filter className="w-3 h-3" /> Filtrar:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTag('todos')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      selectedTag === 'todos'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Todos ({prompts.length})
                  </button>
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        selectedTag === tag
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* List */}
            <div className="flex-1 p-4 sm:p-6 space-y-3.5">
              {filteredLibraryPrompts.length === 0 ? (
                <div className="text-center py-12 text-slate-500 space-y-2">
                  <Bookmark className="w-8 h-8 mx-auto opacity-30 text-indigo-400" />
                  <p className="text-sm font-semibold text-slate-400">No hay prompts que coincidan</p>
                  <p className="text-xs text-slate-500">
                    Genera un nuevo prompt en la pestaña "Diseñar Prompt" y se guardará automáticamente aquí.
                  </p>
                </div>
              ) : (
                filteredLibraryPrompts.map((p) => {
                  const isCopied = copiedPromptId === p.id;
                  const isExpanded = expandedPromptId === p.id;

                  return (
                    <div
                      key={p.id}
                      className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/90 hover:border-slate-750 transition-all space-y-3 group shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-200">
                            {p.title}
                          </span>
                          {p.targetModelId && (
                            <ModelBadge modelId={p.targetModelId} size="sm" />
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1 text-[11px] font-mono">
                            <Clock className="w-3 h-3" />
                            {new Date(p.createdAt).toLocaleDateString('es-ES', {
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>

                          <button
                            type="button"
                            onClick={() => deleteSavedPrompt(p.id)}
                            className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 transition-colors opacity-70 group-hover:opacity-100"
                            title="Eliminar de guardados"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.tags?.map((t, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-700/60 text-slate-400 text-[10px]"
                          >
                            #{t}
                          </span>
                        ))}
                        {p.explanation && (
                          <span className="text-[11px] text-indigo-400/80 italic flex items-center gap-1">
                            <Sparkles className="w-3 h-3" />
                            {p.explanation}
                          </span>
                        )}
                      </div>

                      <div className="relative rounded-xl bg-slate-900 border border-slate-800/80 p-3 text-xs font-mono text-slate-300 leading-relaxed overflow-hidden">
                        <p className={`whitespace-pre-wrap ${isExpanded ? '' : 'line-clamp-3'}`}>
                          {p.prompt}
                        </p>
                        {p.prompt.split('\n').length > 3 || p.prompt.length > 180 ? (
                          <button
                            type="button"
                            onClick={() => setExpandedPromptId(isExpanded ? null : p.id)}
                            className="mt-1.5 text-[11px] text-indigo-400 hover:text-indigo-300 font-sans font-semibold underline block"
                          >
                            {isExpanded ? 'Ver menos' : 'Ver prompt completo...'}
                          </button>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-850">
                        {/* Copy button */}
                        <button
                          type="button"
                          onClick={() => handleCopyLibraryPrompt(p)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            isCopied
                              ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50'
                              : 'bg-slate-800 hover:bg-slate-750 text-slate-200'
                          }`}
                          title="Copiar prompt al portapapeles"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400 font-bold">¡Copiado!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar Prompt</span>
                            </>
                          )}
                        </button>

                        {/* Apply buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onApplyPrompt(p.prompt, false);
                              onClose();
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-sm"
                          >
                            <span>Insertar en Consulta</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onApplyPrompt(p.prompt, true);
                              onClose();
                            }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs font-bold transition-all shadow-sm"
                          >
                            <Send className="w-3 h-3" />
                            <span>Insertar y Enviar</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
