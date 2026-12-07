import React, { useState } from 'react';
import {
  Bookmark,
  Search,
  Copy,
  Check,
  Trash2,
  X,
  Plus,
  ArrowRight,
  MessageSquare,
  SplitSquareVertical,
  Workflow,
  Sparkles,
  Tag,
  Clock,
  Filter,
  Wand2,
  RefreshCw,
  Code2,
  Brain,
  Languages,
  TrendingUp,
  Feather,
  ShieldAlert
} from 'lucide-react';
import { SavedPrompt } from '../types/models';
import { useSavedPrompts } from '../utils/promptStorage';
import { AI_MODELS, placeholder } from '../data/models';
import { ModelBadge } from './ModelBadge';

interface SavedPromptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPromptForUse?: (promptText: string, targetMode?: 'chat' | 'arena' | 'workflows', targetModelId?: string) => void;
  initialDraft?: string;
}

export const SavedPromptsModal: React.FC<SavedPromptsModalProps> = ({
  isOpen,
  onClose,
  onSelectPromptForUse,
  initialDraft,
}) => {
  const { prompts, savePrompt, deleteSavedPrompt, clearAllSavedPrompts } = useSavedPrompts();
  const [leftTab, setLeftTab] = useState<'ai' | 'manual'>('ai');

  // Search & filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // AI Prompt Generator state
  const [aiRawInput, setAiRawInput] = useState('');
  const [aiTargetModelId, setAiTargetModelId] = useState(AI_MODELS[0]?.id || '');
  const [aiGoal, setAiGoal] = useState<'general' | 'code' | 'reasoning' | 'languages' | 'business' | 'creative' | 'critical'>('general');
  const [aiTone, setAiTone] = useState('Profesional y analítico');
  const [aiDetailLevel, setAiDetailLevel] = useState('Exhaustivo con casos borde');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [aiGeneratedPrompt, setAiGeneratedPrompt] = useState<{
    prompt: string;
    explanation?: string;
    techniques?: string[];
    savedId?: string;
  } | null>(null);

  // Sync draft if passed from chat
  React.useEffect(() => {
    if (isOpen && initialDraft) {
      setAiRawInput(initialDraft);
      setLeftTab('ai');
    }
  }, [isOpen, initialDraft]);

  // Manual prompt form state
  const [manualTitle, setManualTitle] = useState('');
  const [manualPromptText, setManualPromptText] = useState('');
  const [manualModelId, setManualModelId] = useState(AI_MODELS[0]?.id || '');
  const [manualTag, setManualTag] = useState('Personalizado');

  if (!isOpen) return null;

  const handleCopy = (prompt: SavedPrompt) => {
    navigator.clipboard.writeText(prompt.prompt);
    setCopiedId(prompt.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleUsePrompt = (prompt: SavedPrompt, targetMode: 'chat' | 'arena' | 'workflows') => {
    if (onSelectPromptForUse) {
      onSelectPromptForUse(prompt.prompt, targetMode, prompt.targetModelId);
    }
    onClose();
  };

  // AI Generation & Direct Save in Library
  const handleGenerateWithAI = async () => {
    if (!aiRawInput.trim() || isAiGenerating) return;
    setIsAiGenerating(true);

    try {
      const response = await fetch('/api/prompt/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawInput: aiRawInput,
          targetModelId: aiTargetModelId,
          goal: aiGoal,
          tone: aiTone,
          detailLevel: aiDetailLevel,
        }),
      });

      const data = await response.json();
      if (data.optimizedPrompt) {
        const targetModel = AI_MODELS.find((m) => m.id === aiTargetModelId);

        // Save directly to the library!
        const saved = savePrompt({
          title: aiRawInput.trim().slice(0, 50) + (aiRawInput.trim().length > 50 ? '...' : ''),
          prompt: data.optimizedPrompt,
          originalInput: aiRawInput,
          targetModelId: aiTargetModelId,
          goal: aiGoal,
          tone: aiTone,
          explanation: data.explanation,
          tags: [aiGoal, targetModel?.shortName || aiTargetModelId],
        });

        setAiGeneratedPrompt({
          prompt: data.optimizedPrompt,
          explanation: data.explanation,
          techniques: data.techniques || ['Role Prompting', 'Structured Output', 'Constraint Guarding'],
          savedId: saved.id,
        });
      }
    } catch (err) {
      console.error('Error generating prompt with AI in library:', err);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleCreateManualPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualPromptText.trim()) return;

    savePrompt({
      title: manualTitle.trim() || undefined,
      prompt: manualPromptText.trim(),
      targetModelId: manualModelId,
      tags: [manualTag.trim() || 'Personalizado'],
      goal: 'general',
    });

    setManualTitle('');
    setManualPromptText('');
  };

  const handleDiscardGeneratedPrompt = () => {
    if (aiGeneratedPrompt?.savedId) {
      deleteSavedPrompt(aiGeneratedPrompt.savedId);
    }
    setAiGeneratedPrompt(null);
  };

  const handleDiscardManualPrompt = () => {
    setManualTitle('');
    setManualPromptText('');
    setManualTag('Personalizado');
  };

  const goalsList = [
    { id: 'general', label: 'General / Claridad', icon: Sparkles },
    { id: 'code', label: 'Código & Arquitectura', icon: Code2 },
    { id: 'reasoning', label: 'Lógica & Deducción', icon: Brain },
    { id: 'languages', label: 'Traducción & Idiomas', icon: Languages },
    { id: 'business', label: 'Negocio & Finanzas', icon: TrendingUp },
    { id: 'creative', label: 'Creativo & Copys', icon: Feather },
    { id: 'critical', label: 'Crítica Sin Filtros', icon: ShieldAlert },
  ];

  const quickIdeas = [
    'Auditoría y optimización en TypeScript',
    'Estrategia de pricing SaaS B2B',
    'Explicar transformers a principiantes',
    'Tests exhaustivos con casos borde',
  ];

  // Filter tags
  const allTags = Array.from(
    new Set(prompts.flatMap((p) => p.tags || []).filter(Boolean))
  );

  // Filtered prompts
  const filteredPrompts = prompts.filter((p) => {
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
      <div className="relative w-full max-w-6xl h-[88vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-750 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="relative flex items-center justify-between px-6 py-4 bg-slate-950/90 border-b border-slate-800 pr-16 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30 shadow-inner shrink-0">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                  <span>Biblioteca de Prompts</span>
                  <span className="text-xs text-indigo-400 font-medium hidden sm:inline">· Generador de Prompts IA</span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono text-xs font-semibold border border-indigo-500/30">
                  {prompts.length} guardados
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Generador de Prompts con IA y editor a la izquierda, y colección de prompts guardados a la derecha.
              </p>
            </div>
          </div>

          {/* Close button permanently pinned to top right corner */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors z-20"
            title="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 2 Divided Vertical Panels (Side-by-Side on Desktop) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* PANEL IZQUIERDO: Generador / Creador de Prompts (5 cols, ~42%) */}
          <div className="lg:col-span-5 flex flex-col min-h-0 bg-slate-950/40">
            {/* Header del Panel Izquierdo con Selector de Modo */}
            <div className="p-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => setLeftTab('ai')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    leftTab === 'ai'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Generar con IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('manual')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    leftTab === 'manual'
                      ? 'bg-slate-700 text-white shadow-md'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Escribir Manual</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-400 hidden sm:inline">
                {leftTab === 'ai' ? 'Ingeniería con IA' : 'Prompt personalizado'}
              </span>
            </div>

            {/* Contenido del Panel Izquierdo (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {leftTab === 'ai' ? (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-300">
                        ¿Qué quieres que haga el prompt?
                      </label>
                      {aiRawInput.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAiRawInput('')}
                          className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
                          title="Descartar borrador"
                        >
                          <Trash2 className="w-3 h-3 text-rose-400" />
                          <span>Descartar texto</span>
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={aiRawInput}
                      onChange={(e) => setAiRawInput(e.target.value)}
                      placeholder="Ej: 'Auditar la seguridad de una API REST' o 'Crear plan de lanzamiento de una startup'..."
                      className="w-full p-3 rounded-xl bg-slate-900 border border-slate-750 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none transition-colors"
                    />

                    {/* Quick ideas chips */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-[10px] text-slate-500 self-center">Ideas:</span>
                      {quickIdeas.map((idea, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAiRawInput(idea)}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 truncate max-w-[170px] transition-colors"
                        >
                          {idea}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="text-slate-400 block mb-1 text-[11px]">Modelo Objetivo</label>
                      <select
                        value={aiTargetModelId}
                        onChange={(e) => setAiTargetModelId(e.target.value)}
                        className="w-full p-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        {AI_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1 text-[11px]">Tono Deseado</label>
                      <select
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value)}
                        className="w-full p-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Profesional y analítico">Profesional & Analítico</option>
                        <option value="Conciso y directo al grano">Conciso & Directo</option>
                        <option value="Académico y formal">Académico & Formal</option>
                        <option value="Creativo y persuasivo">Creativo & Persuasivo</option>
                        <option value="Crítico y sin rodeos">Crítico sin filtros</option>
                      </select>
                    </div>
                  </div>

                  {/* Objetivo / Categoría */}
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                      Categoría / Objetivo
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {goalsList.map((g) => {
                        const Icon = g.icon;
                        const isSel = aiGoal === g.id;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setAiGoal(g.id as any)}
                            className={`flex items-center gap-1.5 p-2 rounded-xl text-[11px] font-medium border text-left transition-all ${
                              isSel
                                ? 'bg-indigo-600/30 border-indigo-500 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <Icon className={`w-3.5 h-3.5 ${isSel ? 'text-indigo-400' : 'text-slate-500'}`} />
                            <span className="truncate">{g.label.split('/')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Botón de Generar */}
                  <button
                    type="button"
                    disabled={!aiRawInput.trim() || isAiGenerating}
                    onClick={handleGenerateWithAI}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-md"
                  >
                    {isAiGenerating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Ingeniando y Guardando Prompt...</span>
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        <span>Generar y Guardar en Biblioteca</span>
                      </>
                    )}
                  </button>

                  {/* Previsualización del Prompt recién generado */}
                  {aiGeneratedPrompt && (
                    <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-500/40 space-y-2.5 animate-in fade-in">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                          <Check className="w-4 h-4" />
                          ¡Guardado en tu lista derecha!
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectPromptForUse) {
                                onSelectPromptForUse(aiGeneratedPrompt.prompt, 'chat', aiTargetModelId);
                              }
                              onClose();
                            }}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors shadow-sm flex items-center gap-1"
                            title="Usar inmediatamente en el Chat"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Usar en Chat</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(aiGeneratedPrompt.prompt);
                              setCopiedId('ai-preview');
                              setTimeout(() => setCopiedId(null), 2000);
                            }}
                            className="text-[11px] px-2.5 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 font-semibold transition-colors"
                          >
                            {copiedId === 'ai-preview' ? '¡Copiado!' : 'Copiar'}
                          </button>
                          <button
                            type="button"
                            onClick={handleDiscardGeneratedPrompt}
                            className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800/60 font-semibold transition-colors"
                            title="Descartar este prompt y eliminarlo de la biblioteca"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span>Descartar</span>
                          </button>
                        </div>
                      </div>

                      {aiGeneratedPrompt.explanation && (
                        <p className="text-[11px] text-slate-300 italic bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                          💡 {aiGeneratedPrompt.explanation}
                        </p>
                      )}

                      <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 max-h-36 overflow-y-auto whitespace-pre-wrap select-all">
                        {aiGeneratedPrompt.prompt}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Formulario Manual */
                <form onSubmit={handleCreateManualPrompt} className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300 block">
                      Título del Prompt
                    </label>
                    {(manualTitle.trim().length > 0 || manualPromptText.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={handleDiscardManualPrompt}
                        className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors"
                        title="Descartar borrador manual"
                      >
                        <Trash2 className="w-3 h-3 text-rose-400" />
                        <span>Descartar borrador</span>
                      </button>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Ej: Análisis de Riesgos Cloud"
                      value={manualTitle}
                      onChange={(e) => setManualTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-slate-400 block mb-1 text-[11px]">Modelo Orientado</label>
                      <select
                        value={manualModelId}
                        onChange={(e) => setManualModelId(e.target.value)}
                        className="w-full p-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      >
                        {AI_MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1 text-[11px]">Etiqueta / Tag</label>
                      <input
                        type="text"
                        placeholder="Ej: Seguridad"
                        value={manualTag}
                        onChange={(e) => setManualTag(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-1">
                      Contenido Completo del Prompt
                    </label>
                    <textarea
                      rows={6}
                      placeholder="Escribe el prompt aquí..."
                      value={manualPromptText}
                      onChange={(e) => setManualPromptText(e.target.value)}
                      className="w-full p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none font-mono"
                      required
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={!manualPromptText.trim()}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition-all shadow-md"
                    >
                      Guardar en Biblioteca
                    </button>
                    {(manualTitle.trim().length > 0 || manualPromptText.trim().length > 0) && (
                      <button
                        type="button"
                        onClick={handleDiscardManualPrompt}
                        className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-800/60 text-xs font-semibold transition-all flex items-center gap-1"
                        title="Descartar y limpiar formulario"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                        <span>Descartar</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* PANEL DERECHO: Colección y Lista de Prompts Guardados (7 cols, ~58%) */}
          <div className="lg:col-span-7 flex flex-col min-h-0 bg-slate-900/60">
            {/* Buscador & Filtro de Etiquetas en la cabecera del panel derecho */}
            <div className="p-3.5 bg-slate-950/70 border-b border-slate-800/80 space-y-2.5 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar en tu biblioteca por palabra clave, título o etiqueta..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-8 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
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
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs no-scrollbar">
                  <span className="text-slate-500 text-[11px] flex items-center gap-1 mr-1 shrink-0">
                    <Filter className="w-3 h-3" /> Filtrar:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedTag('todos')}
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium shrink-0 transition-colors ${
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
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium shrink-0 transition-colors ${
                        selectedTag === tag
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lista Scrollable de Prompts */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              {filteredPrompts.length === 0 ? (
                <div className="text-center py-14 text-slate-500 space-y-3">
                  <Bookmark className="w-9 h-9 mx-auto opacity-30 text-indigo-400" />
                  <p className="text-sm font-semibold text-slate-300">
                    {searchQuery ? 'Sin resultados para la búsqueda' : 'No tienes prompts guardados aún'}
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    {searchQuery
                      ? 'Intenta con otro término o limpia los filtros.'
                      : 'Usa el panel de la izquierda para diseñar y guardar tus primeros prompts con IA.'}
                  </p>
                </div>
              ) : (
                filteredPrompts.map((p) => {
                  const isCopied = copiedId === p.id;
                  const isExpanded = expandedId === p.id;

                  return (
                    <div
                      key={p.id}
                      className="p-3.5 sm:p-4 rounded-2xl bg-slate-950/70 border border-slate-800/90 hover:border-slate-700 transition-all space-y-2.5 group shadow-sm"
                    >
                      {/* Cabecera de la Tarjeta */}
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
                            className="flex items-center gap-1 px-2 py-0.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 transition-colors opacity-80 group-hover:opacity-100 text-[11px]"
                            title="Descartar este prompt de la biblioteca"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span className="hidden sm:inline">Descartar</span>
                          </button>
                        </div>
                      </div>

                      {/* Etiquetas y Explicación */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {p.tags?.map((t, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-850 border border-slate-750 text-slate-400 text-[10px]"
                          >
                            #{t}
                          </span>
                        ))}
                        {p.explanation && (
                          <span className="text-[11px] text-indigo-400/90 italic flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-indigo-400 shrink-0" />
                            <span className="truncate max-w-xs">{p.explanation}</span>
                          </span>
                        )}
                      </div>

                      {/* Texto del Prompt con toggle Ver Más */}
                      <div className="relative rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs font-mono text-slate-300 leading-relaxed overflow-hidden">
                        <p className={`whitespace-pre-wrap ${isExpanded ? '' : 'line-clamp-3'}`}>
                          {p.prompt}
                        </p>
                        {p.prompt.split('\n').length > 3 || p.prompt.length > 170 ? (
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : p.id)}
                            className="mt-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-sans font-semibold underline block"
                          >
                            {isExpanded ? 'Ver menos' : 'Ver prompt completo...'}
                          </button>
                        ) : null}
                      </div>

                      {/* Fila de Acciones */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-850/80">
                        {/* Botón Copiar */}
                        <button
                          type="button"
                          onClick={() => handleCopy(p)}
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
                              <span>Copiar</span>
                            </>
                          )}
                        </button>

                        {/* Botones de Inserción Rápida */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleUsePrompt(p, 'chat')}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold transition-all"
                            title="Hacer consulta en el Chat Unificado"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>En Chat</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUsePrompt(p, 'arena')}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold transition-all"
                            title="Probar en Comparación"
                          >
                            <SplitSquareVertical className="w-3.5 h-3.5" />
                            <span>En Comparación</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUsePrompt(p, 'workflows')}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 text-xs font-semibold transition-all"
                            title="Usar como entrada del Estudio de Flujos"
                          >
                            <Workflow className="w-3.5 h-3.5" />
                            <span>En Flujos</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 bg-slate-950/90 border-t border-slate-800 text-xs text-slate-400 shrink-0">
          <span>Los prompts generados y guardados quedan almacenados para reutilizarlos en cualquier momento.</span>
          {prompts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('¿Seguro que deseas vaciar toda la biblioteca de prompts guardados?')) {
                  clearAllSavedPrompts();
                }
              }}
              className="text-slate-500 hover:text-rose-400 text-[11px] transition-colors"
            >
              Vaciar biblioteca
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
