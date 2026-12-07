import React, { useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Play,
  Trophy,
  CheckSquare,
  Square,
  Copy,
  Check,
  Brain,
  Clock,
  Layers,
  ArrowRight,
  Plus,
  X,
  FileDown,
  Star,
  RefreshCw,
  Wand2,
  Bookmark,
  Trash2,
  Paperclip,
  Zap,
  Scale
} from 'lucide-react';
import { AIModel, ChatMessage, AttachedFile } from '../types/models';
import { AISkill } from '../types/skills';
import { AI_MODELS, placeholder } from '../data/models';
import { ModelBadge } from './ModelBadge';
import { MarkdownView } from './MarkdownView';
import { PromptGeneratorModal } from './PromptGeneratorModal';
import { ConsensusModal } from './ConsensusModal';
import { FileAttachmentBar } from './FileAttachmentBar';
import { MessageAttachments } from './MessageAttachments';
import { SkillSelector } from './SkillSelector';
import { savePrompt } from '../utils/promptStorage';
import { fileToAttachedFile } from '../utils/fileUtils';

interface ComparisonArenaProps {
  onContinueInChat: (prompt: string, modelId: string, responseContent: string) => void;
  onAddMessageToExport: (msg: ChatMessage | ChatMessage[]) => void;
  onOpenExportModal: () => void;
  selectedExportCount: number;
  onOpenSavedPromptsModal?: () => void;
  pendingPromptText?: string | null;
  onClearPendingPrompt?: () => void;
  allSkills?: AISkill[];
  activeSkillId?: string | null;
  onSelectActiveSkill?: (skillId: string | null) => void;
  onOpenSkillsHub?: () => void;
}

const RING_PERSISTENCE_KEY = 'omniversa_ring_last_session_v1';

function getSavedRingSession() {
  try {
    const raw = localStorage.getItem(RING_PERSISTENCE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        prompt: typeof parsed.prompt === 'string' ? parsed.prompt : '',
        results: parsed.results || {},
        selectedModelIds: Array.isArray(parsed.selectedModelIds) && parsed.selectedModelIds.length > 0
          ? parsed.selectedModelIds.filter((id:string)=>AI_MODELS.some(m=>m.id===id))
          : AI_MODELS.slice(0,5).map(m=>m.id),
      };
    }
  } catch (err) {
    console.error('Failed to parse saved ring state', err);
  }
  return {
    prompt: '',
    results: {},
    selectedModelIds: AI_MODELS.slice(0,5).map(m=>m.id),
  };
}

interface ArenaResult {
  content: string;
  thinking?: string;
  latencyMs: number;
  tokensEstimate: number;
  wordCount: number;
  rating?: number;
  isWinner?: boolean;
  error?: string;
}

export const ComparisonArena: React.FC<ComparisonArenaProps> = ({
  onContinueInChat,
  onAddMessageToExport,
  onOpenExportModal,
  selectedExportCount,
  onOpenSavedPromptsModal,
  pendingPromptText,
  onClearPendingPrompt,
  allSkills = [],
  activeSkillId = null,
  onSelectActiveSkill,
  onOpenSkillsHub,
}) => {
  const [savedSession] = useState(() => getSavedRingSession());
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>(savedSession.selectedModelIds);
  const [prompt, setPrompt] = useState(savedSession.prompt);
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<Record<string, ArenaResult>>(savedSession.results);
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [copiedModelId, setCopiedModelId] = useState<string | null>(null);
  const [isPromptGeneratorOpen, setIsPromptGeneratorOpen] = useState(false);
  const [promptGeneratorDraft, setPromptGeneratorDraft] = useState('');
  const [isConsensusModalOpen, setIsConsensusModalOpen] = useState(false);
  const [justSavedNotification, setJustSavedNotification] = useState(false);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [selectedForConsensus, setSelectedForConsensus] = useState<string[]>(() => {
    return Object.keys(savedSession.results || {}).filter(
      (id) => savedSession.results[id]?.content && !savedSession.results[id]?.error
    );
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-sync responses selected for the consensus tribunal
  React.useEffect(() => {
    const validModelIds = selectedModelIds.filter(
      (id) => results[id]?.content && !results[id]?.error
    );
    if (validModelIds.length > 0) {
      setSelectedForConsensus((prev) => {
        const stillValid = prev.filter((id) => validModelIds.includes(id));
        if (stillValid.length >= 2) {
          return stillValid;
        }
        return validModelIds;
      });
    }
  }, [results, selectedModelIds]);

  const handleToggleConsensusSelection = (modelId: string) => {
    setSelectedForConsensus((prev) => {
      if (prev.includes(modelId)) {
        return prev.filter((id) => id !== modelId);
      } else {
        return [...prev, modelId];
      }
    });
  };

  const handleSelectAllConsensus = () => {
    const validModelIds = selectedModelIds.filter(
      (id) => results[id]?.content && !results[id]?.error
    );
    setSelectedForConsensus(validModelIds);
  };

  // Auto-save last query and results so they are kept in the Ring
  React.useEffect(() => {
    try {
      localStorage.setItem(
        RING_PERSISTENCE_KEY,
        JSON.stringify({
          prompt,
          results,
          selectedModelIds,
        })
      );
    } catch (e) {
      console.warn('Could not persist ring session', e);
    }
  }, [prompt, results, selectedModelIds]);

  // Fill prompt if requested from Saved Prompts library
  React.useEffect(() => {
    if (pendingPromptText) {
      setPrompt(pendingPromptText);
      onClearPendingPrompt?.();
    }
  }, [pendingPromptText, onClearPendingPrompt]);

  const handleAddAttachments = (newFiles: AttachedFile[]) => {
    setAttachments((prev) => {
      const existingKeys = new Set(
        prev.map((a) => `${a.name}-${a.size || 0}-${a.type}`)
      );
      const uniqueNew = newFiles.filter(
        (a) => !existingKeys.has(`${a.name}-${a.size || 0}-${a.type}`)
      );
      return [...prev, ...uniqueNew];
    });
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const filesArray = Array.from(e.target.files);
    const converted: AttachedFile[] = [];
    for (const f of filesArray) {
      try {
        const att = await fileToAttachedFile(f);
        converted.push(att);
      } catch (err: any) {
        alert(err?.message || 'Error al procesar archivo');
      }
    }
    if (converted.length > 0) {
      setAttachments((prev) => [...prev, ...converted]);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const [isDragging, setIsDragging] = useState(false);

  // Allow pasting images directly with Ctrl+V / Cmd+V without clicking "Adjuntar archivos"
  const handlePaste = async (e: React.ClipboardEvent) => {
    e.stopPropagation();
    const items = e.clipboardData?.items;
    if (!items) return;

    const filesToConvert: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) {
          filesToConvert.push(file);
        }
      }
    }

    if (filesToConvert.length > 0) {
      const converted: AttachedFile[] = [];
      for (const f of filesToConvert) {
        try {
          const att = await fileToAttachedFile(f);
          converted.push(att);
        } catch (err: any) {
          console.warn('Error al pegar archivo en el Ring:', err);
        }
      }
      if (converted.length > 0) {
        setAttachments((prev) => {
          const existingKeys = new Set(
            prev.map((a) => `${a.name}-${a.size || 0}-${a.type}`)
          );
          const uniqueNew = converted.filter(
            (a) => !existingKeys.has(`${a.name}-${a.size || 0}-${a.type}`)
          );
          return [...prev, ...uniqueNew];
        });
      }
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    const filesArray = Array.from(e.dataTransfer.files);
    const converted: AttachedFile[] = [];
    for (const f of filesArray) {
      try {
        const att = await fileToAttachedFile(f);
        converted.push(att);
      } catch (err: any) {
        console.warn('Error al soltar archivo en el Ring:', err);
      }
    }
    if (converted.length > 0) {
      setAttachments((prev) => {
        const existingKeys = new Set(
          prev.map((a) => `${a.name}-${a.size || 0}-${a.type}`)
        );
        const uniqueNew = converted.filter(
          (a) => !existingKeys.has(`${a.name}-${a.size || 0}-${a.type}`)
        );
        return [...prev, ...uniqueNew];
      });
    }
  };

  const handleClearComposer = () => {
    setPrompt('');
    setAttachments([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClearAll = () => {
    setPrompt('');
    setAttachments([]);
    setResults({});
    setSelectedForConsensus([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    try {
      localStorage.removeItem(RING_PERSISTENCE_KEY);
    } catch {
      // ignore
    }
  };

  const handleSaveCurrentPrompt = () => {
    if (!prompt.trim()) return;
    savePrompt({
      title: prompt.slice(0, 45) + (prompt.length > 45 ? '...' : ''),
      prompt: prompt.trim(),
      targetModelId: selectedModelIds[0] || 'gemini',
      goal: 'general',
      tags: ['Arena', 'Comparación'],
    });
    setJustSavedNotification(true);
    setTimeout(() => setJustSavedNotification(false), 2500);
  };

  const presets = [{name:'Modelos locales',description:'Comparación real de modelos disponibles',models:AI_MODELS.slice(0,5).map(m=>m.id)}];

  const samplePrompts = [
    {
      title: 'Dirección de Arte & Prompt Visual',
      text: 'Diseña la visión artística para una toma cinematográfica "Cyberpunk 2085" con lentes de 35mm f/1.4, iluminación golden hour y el prompt maestro para Midjourney v6 y Flux.1.',
    },
    {
      title: 'Lógica & Caso Borde en Código',
      text: 'Explica por qué `0.1 + 0.2 !== 0.3` en IEEE 754 y escribe la solución más robusta y segura en TypeScript para cálculos financieros sin pérdidas de precisión.',
    },
    {
      title: 'Transcripción Acústica & Subtítulos',
      text: 'Explica cómo configurar Whisper para generar subtítulos SRT con timestamps precisos, detección de acentos y reducción de ruido en audios complejos.',
    },
    {
      title: 'Open Source vs Propietario',
      text: 'Compara el impacto de Llama 3.1 405B de Meta frente a GPT-4o y Claude 3.5 en términos de soberanía tecnológica, costos de inferencia y privacidad.',
    },
  ];

  const handleSelectPreset = (models: string[]) => {
    setSelectedModelIds(models);
  };

  const handleToggleModel = (modelId: string) => {
    if (selectedModelIds.includes(modelId)) {
      if (selectedModelIds.length > 2) {
        setSelectedModelIds(selectedModelIds.filter((id) => id !== modelId));
      }
    } else {
      if (selectedModelIds.length < 5) {
        setSelectedModelIds([...selectedModelIds, modelId]);
      }
    }
  };

  const [loadingModels, setLoadingModels] = useState<Record<string, boolean>>({});

  const handleRunModel = async (modelId: string, currentPrompt: string, currentAttachments?: AttachedFile[]) => {
    setLoadingModels((prev) => ({ ...prev, [modelId]: true }));
    try {
      const attsToUse = currentAttachments !== undefined ? currentAttachments : attachments;
      const clientAttachments = attsToUse.map((a) => ({
        name: a.name,
        type: a.type,
        base64Data: a.base64Data,
        category: a.category,
        archiveSummary: a.archiveSummary,
      }));

      const activeSkill = allSkills.find((s) => s.id === activeSkillId);

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId,
          prompt: currentPrompt,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota',
          attachments: clientAttachments.length > 0 ? clientAttachments : undefined,
          skillPrompt: activeSkill?.systemPrompt,
          skillName: activeSkill?.name,
        }),
      });

      const res = await response.json();
      const isFailed = !response.ok || res.success === false;
      const content = isFailed ? '' : (res.content || '');
      const wordCount = content.trim().split(/\s+/).filter(Boolean).length;

      setResults((prev) => ({
        ...prev,
        [modelId]: {
          content,
          thinking: res.thinking,
          latencyMs: res.latencyMs || 0,
          tokensEstimate: res.tokensEstimate || Math.ceil(content.length / 4),
          wordCount,
          error: isFailed ? (res.error || 'Error de comunicación con el modelo.') : undefined,
        },
      }));
    } catch (err: any) {
      console.error(`Error running model ${modelId}:`, err);
    } finally {
      setLoadingModels((prev) => ({ ...prev, [modelId]: false }));
    }
  };

  const handleRunComparison = async (overridePrompt?: string) => {
    const promptToRun = (overridePrompt !== undefined ? overridePrompt : prompt).trim();
    if ((!promptToRun && attachments.length === 0) || isGenerating) return;
    setIsGenerating(true);

    // Set all selected models to loading
    const initialLoading: Record<string, boolean> = {};
    for (const id of selectedModelIds) {
      initialLoading[id] = true;
    }
    setLoadingModels(initialLoading);

    try {
      // Execute all selected models concurrently with a smooth stagger, and await completion
      const executions = selectedModelIds.map(async (modelId, index) => {
        if (index > 0) {
          await new Promise((r) => setTimeout(r, 180 * index));
        }
        return handleRunModel(modelId, promptToRun, attachments);
      });
      await Promise.all(executions);
    } catch (err) {
      console.error('Error running comparison:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRetryModel = (modelId: string) => {
    if (!prompt.trim()) return;
    handleRunModel(modelId, prompt);
  };

  const handleSelectWinner = (modelId: string) => {
    // Trigger celebratory confetti
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    } catch {
      // ignore
    }

    setResults((prev) => {
      const next = { ...prev };
      for (const k of Object.keys(next)) {
        next[k] = { ...next[k], isWinner: k === modelId };
      }
      return next;
    });
  };

  const handleRate = (modelId: string, rating: number) => {
    setResults((prev) => ({
      ...prev,
      [modelId]: { ...prev[modelId], rating },
    }));
  };

  const handleCopyResult = (modelId: string, content: string) => {
    const model = AI_MODELS.find((m) => m.id === modelId);
    navigator.clipboard.writeText(`[${model?.name || modelId}]:\n${content}`);
    setCopiedModelId(modelId);
    setTimeout(() => setCopiedModelId(null), 2000);
  };

  const handleExportResult = (modelId: string, result: ArenaResult) => {
    const model = AI_MODELS.find((m) => m.id === modelId);
    const userPromptMsg: ChatMessage = {
      id: `arena-prompt-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: Date.now() - 1,
      selectedForExport: true,
    };
    const assistantMsg: ChatMessage = {
      id: `arena-${Date.now()}-${modelId}`,
      role: 'assistant',
      content: result.content,
      modelId,
      modelName: model?.name,
      timestamp: Date.now(),
      latencyMs: result.latencyMs,
      tokensEstimate: result.tokensEstimate,
      thinking: result.thinking,
      selectedForExport: true,
      isWinner: result.isWinner,
    };
    onAddMessageToExport([userPromptMsg, assistantMsg]);
  };

  const handleExportAllResults = () => {
    if (!prompt.trim() || Object.keys(results).length === 0) return;
    const userPromptMsg: ChatMessage = {
      id: `arena-prompt-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: Date.now() - 1,
      selectedForExport: true,
    };
    const assistantMsgs: ChatMessage[] = Object.entries(results).map(([modelId, res], idx) => {
      const model = AI_MODELS.find((m) => m.id === modelId);
      return {
        id: `arena-${Date.now()}-${modelId}-${idx}`,
        role: 'assistant',
        content: res.content,
        modelId,
        modelName: model?.name,
        timestamp: Date.now() + idx,
        latencyMs: res.latencyMs,
        tokensEstimate: res.tokensEstimate,
        thinking: res.thinking,
        selectedForExport: true,
        isWinner: res.isWinner,
      };
    });
    onAddMessageToExport([userPromptMsg, ...assistantMsgs]);
  };

  const gridColsClass = {
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-4',
    5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
  }[selectedModelIds.length] || 'grid-cols-1 md:grid-cols-2 xl:grid-cols-5';

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Top Banner & Presets */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
            <span>Ring Multimodelo</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
              {selectedModelIds.length} Modelos en el Ring
            </span>
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Ejecuta el mismo prompt simultáneamente en hasta 5 modelos en el Ring para contrastar velocidad, profundidad analítica y precisión lingüística.
          </p>
        </div>

        {selectedExportCount > 0 && (
          <button
            type="button"
            onClick={onOpenExportModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-all self-start lg:self-center"
          >
            <FileDown className="w-4 h-4" />
            <span>Exportar Selecciones ({selectedExportCount})</span>
          </button>
        )}
      </div>

      {/* Preset Matchups */}
      <div>
        <label className="text-xs font-semibold text-slate-300 block mb-2">
          Enfrentamientos Preconfigurados en el Ring
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {presets.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectPreset(preset.models)}
              className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900 text-left transition-all group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-200 group-hover:text-indigo-300">
                  {preset.name}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{preset.models.length} modelos</span>
              </div>
              <p className="text-[11px] text-slate-400 mb-2">{preset.description}</p>
              <div className="flex items-center gap-1 flex-wrap">
                {preset.models.map((mId) => {
                  const m = AI_MODELS.find((mod) => mod.id === mId);
                  return (
                    <span
                      key={mId}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded text-white"
                      style={{ backgroundColor: m?.accentColor }}
                    >
                      {m?.shortName}
                    </span>
                  );
                })}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Model Selection Bar (Pick up to 5) */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300">
            Selecciona de 2 a 5 modelos para el cuadrilátero:
          </label>
          <span className="text-xs text-slate-500 font-mono">
            {selectedModelIds.length}/5 seleccionados
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {AI_MODELS.map((model) => {
            const isSelected = selectedModelIds.includes(model.id);
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleToggleModel(model.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                  isSelected
                    ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-sm'
                    : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: model.accentColor }}
                />
                <span>{model.name}</span>
                {isSelected && <span className="text-indigo-400 ml-0.5">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Prompt Section */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-slate-300">
              Prompt de Prueba para Comparación
            </label>

            {allSkills.length > 0 && onSelectActiveSkill && (
              <SkillSelector
                allSkills={allSkills}
                activeSkillId={activeSkillId}
                onSelectSkill={onSelectActiveSkill}
                onOpenSkillsHub={onOpenSkillsHub}
              />
            )}

            <button
              type="button"
              onClick={() => {
                setPromptGeneratorDraft(prompt);
                setIsPromptGeneratorOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold transition-all shadow-sm shrink-0"
              title="Generar y optimizar prompt con IA según tu objetivo"
            >
              <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>Generador de Prompts IA</span>
            </button>

            {onOpenSavedPromptsModal && (
              <button
                type="button"
                onClick={onOpenSavedPromptsModal}
                className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 text-xs font-semibold transition-all shadow-sm shrink-0"
                title="Abrir Biblioteca de Prompts"
              >
                <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                <span>Biblioteca de Prompts</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Ejemplos rápidos:</span>
            {samplePrompts.map((sp, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(sp.text)}
                className="px-2 py-0.5 rounded text-[11px] bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors truncate max-w-[140px]"
              >
                {sp.title}
              </button>
            ))}
          </div>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          multiple
          accept="image/*,video/*,audio/*,application/pdf,text/*,.doc,.docx,.xls,.xlsx,.csv,.json,.py,.ts,.tsx,.js,.jsx,.md,.sql,.zip,.tar,.gz,.7z,.rar,application/zip,application/x-zip-compressed,multipart/x-zip"
          className="hidden"
          disabled={isGenerating}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative rounded-2xl bg-slate-900 border transition-all overflow-hidden shadow-lg focus-within:border-indigo-500 ${
            isDragging ? 'border-indigo-500 ring-2 ring-indigo-500/30' : 'border-slate-750'
          }`}
        >
          {/* Drag & Drop Visual Overlay */}
          {isDragging && (
            <div className="absolute inset-0 bg-indigo-950/90 border-2 border-dashed border-indigo-400/80 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl pointer-events-none animate-in fade-in">
              <Paperclip className="w-8 h-8 text-indigo-300 animate-bounce" />
              <span className="text-sm font-semibold text-white">Suelta las imágenes o archivos aquí</span>
              <span className="text-xs text-indigo-300">Se contrastarán automáticamente en el Ring</span>
            </div>
          )}

          {/* File Attachment Bar */}
          <FileAttachmentBar
            attachments={attachments}
            onAddAttachments={handleAddAttachments}
            onRemoveAttachment={handleRemoveAttachment}
            disabled={isGenerating}
          />

          <div className="p-4">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleRunComparison();
                }
              }}
              placeholder={
                attachments.length > 0
                  ? `Escribe instrucciones o preguntas sobre ${attachments.length} archivo(s) para comparar en los modelos seleccionados... (Ctrl+Enter para lanzar)`
                  : "Introduce la consulta, pega imágenes directamente (Ctrl+V) o adjunta archivos... (Ctrl+Enter para lanzar)"
              }
              className="w-full text-sm bg-transparent text-slate-100 placeholder-slate-500 resize-none focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-950/70 border-t border-slate-800/80 flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isGenerating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-indigo-300 text-xs font-semibold border border-slate-700/80 transition-colors"
                title="Adjuntar archivos para comparar modelos"
              >
                <Paperclip className="w-3.5 h-3.5 text-indigo-400" />
                <span>Adjuntar archivos</span>
              </button>

              {/* Botón de Limpiar Prompt y Archivos Pegados/Adjuntos */}
              {(prompt.trim().length > 0 || attachments.length > 0) && (
                <button
                  type="button"
                  onClick={handleClearComposer}
                  disabled={isGenerating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-xs font-semibold border border-slate-700/80 hover:border-rose-800/60 transition-all shadow-sm"
                  title="Limpiar texto de consulta y archivos pegados o adjuntos"
                >
                  <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-400" />
                  <span>Limpiar</span>
                </button>
              )}

              {/* Quick action buttons if text is present */}
              {prompt.trim().length > 3 && (
                <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800 animate-in fade-in">
                  {justSavedNotification ? (
                    <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-950/80 text-[11px] text-emerald-300 border border-emerald-500/50 shadow-sm animate-in fade-in">
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>¡Guardado!</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveCurrentPrompt}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-750 text-[11px] text-slate-300 hover:text-white border border-slate-700/80 transition-all shadow-sm"
                      title="Guardar este prompt en mi biblioteca"
                    >
                      <Bookmark className="w-3 h-3 text-indigo-400" />
                      <span>Guardar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setPromptGeneratorDraft(prompt);
                      setIsPromptGeneratorOpen(true);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-indigo-900/60 text-[11px] text-indigo-300 border border-indigo-500/40 transition-all shadow-sm"
                    title="Optimizar este texto en un prompt profesional con IA"
                  >
                    <Sparkles className="w-3 h-3 text-indigo-400" />
                    <span>Mejorar</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={(!prompt.trim() && attachments.length === 0) || isGenerating}
              onClick={(e) => {
                e.stopPropagation();
                handleRunComparison();
              }}
              className="flex items-center gap-2 py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-all shadow-md shrink-0 active:scale-95 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Comparando Modelos...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Lanzar Comparación</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Comparison Grid Results */}
      {Object.keys(results).length > 0 && (
        <div className="space-y-4 animate-in fade-in">
          {attachments.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1.5">
              <span className="text-xs font-semibold text-slate-300">Archivos analizados en paralelo:</span>
              <MessageAttachments attachments={attachments} />
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-200">
                Resultados en el Ring
              </h2>
              <span className="text-xs text-slate-500">
                Haz clic en "Elegir como Ganador", "Continuar en Chat" o audita el veredicto con el Tribunal de Consenso.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-xs font-semibold border border-slate-700/80 hover:border-rose-800/60 transition-all shadow-sm"
                title="Limpiar los resultados actuales del Ring para iniciar una nueva comparativa"
              >
                <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-400" />
                <span>Limpiar Ring</span>
              </button>

              <button
                type="button"
                onClick={handleExportAllResults}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-all"
                title="Exportar la consulta actual junto a todas las respuestas de los modelos"
              >
                <FileDown className="w-4 h-4" />
                <span>Exportar Todo</span>
              </button>
            </div>
          </div>

          {/* Tribunal de Consenso Banner */}
          {selectedModelIds.filter((k) => results[k]?.content && !results[k]?.error).length >= 2 && !isGenerating && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/70 via-slate-900 to-slate-900 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md animate-in fade-in">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-amber-400 shrink-0">
                  <Scale className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-100">
                      Tribunal de Consenso Multimodelo
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold font-mono">
                      {selectedForConsensus.length} de {selectedModelIds.filter((k) => results[k]?.content && !results[k]?.error).length} respuestas seleccionadas
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Selecciona 2, 3, 4 o las 5 respuestas en las tarjetas para obtener la solución ampliada más efectiva unificada.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto flex-wrap">
                {selectedForConsensus.length < selectedModelIds.filter((k) => results[k]?.content && !results[k]?.error).length && (
                  <button
                    type="button"
                    onClick={handleSelectAllConsensus}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white text-[11px] font-semibold transition-all border border-slate-700/80"
                  >
                    Seleccionar Todas ({selectedModelIds.filter((k) => results[k]?.content && !results[k]?.error).length})
                  </button>
                )}

                <button
                  type="button"
                  disabled={selectedForConsensus.length < 2}
                  onClick={() => setIsConsensusModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 via-indigo-600 to-indigo-500 hover:from-amber-500 hover:to-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/25 shrink-0 flex items-center gap-1.5"
                  title={selectedForConsensus.length < 2 ? 'Selecciona al menos 2 respuestas para el tribunal' : 'Abrir Tribunal de Consenso con las respuestas seleccionadas'}
                >
                  <Scale className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    Abrir Tribunal ({selectedForConsensus.length} {selectedForConsensus.length === 1 ? 'respuesta' : 'respuestas'})
                  </span>
                </button>
              </div>
            </div>
          )}

          <div className={`grid ${gridColsClass} gap-4`}>
            {selectedModelIds.map((modelId) => {
              const model = AI_MODELS.find((m) => m.id === modelId) || AI_MODELS[0];
              const result = results[modelId];
              const isLoading = Boolean(loadingModels[modelId]);

              if (isLoading) {
                return (
                  <div
                    key={modelId}
                    className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between min-h-[380px] animate-pulse"
                  >
                    <div>
                      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                        <ModelBadge modelId={modelId} size="md" showDetails />
                        <span className="text-[11px] font-mono text-indigo-400">Generando...</span>
                      </div>
                      <div className="mt-6 space-y-3">
                        <div className="h-4 bg-slate-800 rounded w-3/4"></div>
                        <div className="h-4 bg-slate-800 rounded w-5/6"></div>
                        <div className="h-4 bg-slate-800 rounded w-1/2"></div>
                        <div className="h-4 bg-slate-800 rounded w-2/3"></div>
                      </div>
                    </div>
                    <div className="pt-4 border-t border-slate-800/80 flex items-center justify-center text-xs text-slate-500">
                      <span>Procesando análisis de {model.name}...</span>
                    </div>
                  </div>
                );
              }

              if (!result) {
                return (
                  <div
                    key={modelId}
                    className="p-6 rounded-2xl bg-slate-900/40 border border-slate-800/60 text-center space-y-3 flex flex-col items-center justify-center min-h-[380px]"
                  >
                    <ModelBadge modelId={modelId} size="md" />
                    <p className="text-xs text-slate-400">Listo para comparar</p>
                    <button
                      type="button"
                      disabled={!prompt.trim()}
                      onClick={() => handleRetryModel(modelId)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
                    >
                      Ejecutar solo este modelo
                    </button>
                  </div>
                );
              }

              const isWinner = Boolean(result.isWinner);
              const isIncludedInConsensus = selectedForConsensus.includes(modelId);

              return (
                <div
                  key={modelId}
                  className={`flex flex-col justify-between rounded-2xl bg-slate-900/90 border transition-all duration-300 shadow-md overflow-hidden ${
                    isWinner
                      ? 'border-amber-500/80 ring-2 ring-amber-500/30 bg-gradient-to-b from-amber-500/5 to-slate-900'
                      : isIncludedInConsensus
                      ? 'border-indigo-500/60 ring-1 ring-indigo-500/20'
                      : 'border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  {/* Card Header */}
                  <div>
                    <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex items-start justify-between gap-2">
                      <ModelBadge modelId={modelId} size="md" showDetails />

                      {isWinner ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/40 animate-pulse">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>Ganador</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSelectWinner(modelId)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-slate-400 hover:text-amber-300 text-[11px] font-semibold transition-colors border border-slate-700/60"
                        >
                          <Trophy className="w-3 h-3" />
                          <span>Elegir</span>
                        </button>
                      )}
                    </div>

                    {/* Technical stats bar */}
                    <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span className="text-slate-200 font-semibold">{result.latencyMs}</span> ms
                      </span>
                      <span>
                        ~{result.tokensEstimate} tokens
                      </span>
                      <span>
                        {result.wordCount} palabras
                      </span>
                    </div>

                    {/* Selector for Tribunal de Consenso */}
                    <div className={`px-4 py-2 border-b flex items-center justify-between text-xs transition-colors ${
                      isIncludedInConsensus
                        ? 'bg-indigo-950/40 border-indigo-500/30 text-indigo-300'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-400'
                    }`}>
                      <label
                        className="flex items-center gap-2 cursor-pointer select-none group"
                        title="Marcar o desmarcar esta respuesta para incluirla en el Tribunal de Consenso"
                      >
                        <input
                          type="checkbox"
                          checked={isIncludedInConsensus}
                          onChange={() => handleToggleConsensusSelection(modelId)}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                        <span className={`text-[11px] font-semibold transition-colors ${
                          isIncludedInConsensus
                            ? 'text-indigo-300 group-hover:text-indigo-200'
                            : 'text-slate-500 group-hover:text-slate-400'
                        }`}>
                          {isIncludedInConsensus ? '✓ Seleccionada para Tribunal' : 'Sin incluir en Tribunal'}
                        </span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleToggleConsensusSelection(modelId)}
                        className={`text-[10px] px-2 py-0.5 rounded-lg font-semibold transition-all border ${
                          isIncludedInConsensus
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-slate-800 hover:bg-slate-750 text-slate-400 border-slate-700'
                        }`}
                      >
                        {isIncludedInConsensus ? '⚖️ En Tribunal' : '+ Incluir'}
                      </button>
                    </div>

                    {/* Thinking / CoT section if present */}
                    {result.thinking && (
                      <div className="p-3 border-b border-slate-800/60 bg-indigo-950/20">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedThinking((prev) => ({ ...prev, [modelId]: !prev[modelId] }))
                          }
                          className="flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200 font-medium"
                        >
                          <Brain className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Razonamiento {expandedThinking[modelId] ? '▲' : '▼'}</span>
                        </button>
                        {expandedThinking[modelId] && (
                          <div className="mt-2 p-2.5 rounded-lg bg-slate-950/80 border border-indigo-900/40 text-[11px] font-mono text-slate-300 max-h-48 overflow-y-auto leading-relaxed whitespace-pre-wrap">
                            {result.thinking}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Content text */}
                    <div className="p-4 text-xs leading-relaxed max-h-[460px] overflow-y-auto">
                      <MarkdownView content={result.content} />
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="p-3 bg-slate-950/70 border-t border-slate-800/80 flex flex-col gap-2">
                    {/* Stars and rating */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleRate(modelId, star)}
                            className="p-0.5 hover:scale-110 transition-transform"
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                (result.rating || 0) >= star
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-600'
                              }`}
                            />
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleRetryModel(modelId)}
                          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                          title="Reintentar o regenerar este modelo"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyResult(modelId, result.content)}
                          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                          title="Copiar respuesta"
                        >
                          {copiedModelId === modelId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportResult(modelId, result)}
                          className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition-colors"
                          title="Seleccionar para exportar"
                        >
                          <CheckSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Continue in Unified Chat Button */}
                    <button
                      type="button"
                      onClick={() => onContinueInChat(prompt, modelId, result.content)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white text-xs font-semibold transition-all shadow-sm"
                    >
                      <span>Continuar Chat con {model.shortName}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Prompt Generator Modal */}
      <PromptGeneratorModal
        isOpen={isPromptGeneratorOpen}
        onClose={() => setIsPromptGeneratorOpen(false)}
        initialPrompt={promptGeneratorDraft}
        activeModelId={selectedModelIds[0] || 'gemini'}
        onApplyPrompt={(optimizedPrompt, sendImmediately) => {
          setPrompt(optimizedPrompt);
          if (sendImmediately) {
            handleRunComparison(optimizedPrompt);
          }
        }}
      />

      {/* Consensus Modal (Tribunal Multimodelo con selección personalizada de 2 a 5 respuestas) */}
      <ConsensusModal
        isOpen={isConsensusModalOpen}
        onClose={() => setIsConsensusModalOpen(false)}
        prompt={prompt}
        responses={selectedModelIds
          .filter((id) => selectedForConsensus.includes(id) && results[id]?.content && !results[id]?.error)
          .map((id) => ({
            modelId: id,
            modelName: AI_MODELS.find((m) => m.id === id)?.name,
            content: results[id].content,
          }))}
        onContinueInChat={(consensusPrompt, note) => {
          onContinueInChat(
            consensusPrompt,
            selectedForConsensus[0] || selectedModelIds[0] || 'gemini',
            note || 'Solución unificada del Tribunal'
          );
        }}
        onAddMessageToExport={(msg) => onAddMessageToExport(msg)}
      />
    </div>
  );
};
