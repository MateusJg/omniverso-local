import React, { useState } from 'react';
import {
  Workflow,
  Play,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  Layers,
  Copy,
  Check,
  CheckSquare,
  FileDown,
  RefreshCw,
  Plus,
  Trash2,
  Wand2,
  Bookmark
} from 'lucide-react';
import { WorkflowPreset, WorkflowExecution, ChatMessage } from '../types/models';
import { WORKFLOW_PRESETS, AI_MODELS } from '../data/models';
import { ModelBadge } from './ModelBadge';
import { MarkdownView } from './MarkdownView';
import { PromptGeneratorModal } from './PromptGeneratorModal';
import { savePrompt } from '../utils/promptStorage';

interface WorkflowStudioProps {
  onTransferToChat: (content: string, modelId: string) => void;
  onAddMessageToExport: (msg: ChatMessage) => void;
  onOpenExportModal: () => void;
  onOpenSavedPromptsModal?: () => void;
  pendingPromptText?: string | null;
  onClearPendingPrompt?: () => void;
}

export const WorkflowStudio: React.FC<WorkflowStudioProps> = ({
  onTransferToChat,
  onAddMessageToExport,
  onOpenExportModal,
  onOpenSavedPromptsModal,
  pendingPromptText,
  onClearPendingPrompt,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(WORKFLOW_PRESETS[0].id);
  const [workflowInput, setWorkflowInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [currentExecution, setCurrentExecution] = useState<WorkflowExecution | null>(null);
  const [copiedStepId, setCopiedStepId] = useState<string | null>(null);
  const [isPromptGeneratorOpen, setIsPromptGeneratorOpen] = useState(false);
  const [promptGeneratorDraft, setPromptGeneratorDraft] = useState('');
  const [justSavedNotification, setJustSavedNotification] = useState(false);

  // Fill input if requested from Saved Prompts library
  React.useEffect(() => {
    if (pendingPromptText) {
      setWorkflowInput(pendingPromptText);
      onClearPendingPrompt?.();
    }
  }, [pendingPromptText, onClearPendingPrompt]);

  const activePreset: WorkflowPreset =
    WORKFLOW_PRESETS.find((p) => p.id === selectedPresetId) || WORKFLOW_PRESETS[0];

  const handleSaveCurrentPrompt = () => {
    if (!workflowInput.trim()) return;
    savePrompt({
      title: workflowInput.slice(0, 45) + (workflowInput.length > 45 ? '...' : ''),
      prompt: workflowInput.trim(),
      targetModelId: activePreset.steps[0]?.modelId || 'gemini',
      goal: 'general',
      tags: ['Flujo', activePreset.name],
    });
    setJustSavedNotification(true);
    setTimeout(() => setJustSavedNotification(false), 2500);
  };

  const handleStartWorkflow = async (overrideInput?: string) => {
    const inputToUse = (overrideInput !== undefined ? overrideInput : workflowInput).trim();
    if (!inputToUse || isRunning) return;

    setIsRunning(true);
    const executionId = `wf-exec-${Date.now()}`;
    const initialExecution: WorkflowExecution = {
      id: executionId,
      workflowId: activePreset.id,
      workflowName: activePreset.name,
      initialInput: inputToUse,
      currentStepIndex: 0,
      status: 'running',
      stepResults: [],
      createdAt: Date.now(),
    };
    setCurrentExecution(initialExecution);

    let previousResult = '';

    try {
      for (let i = 0; i < activePreset.steps.length; i++) {
        const step = activePreset.steps[i];
        const stepModel = AI_MODELS.find((m) => m.id === step.modelId);

        setCurrentExecution((prev) => (prev ? { ...prev, currentStepIndex: i } : null));

        const response = await fetch('/api/workflow/step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            modelId: step.modelId,
            stepTitle: step.title,
            instructionTemplate: step.instructionTemplate,
            inputContent: inputToUse,
            previousStepResult: previousResult,
            clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota',
          }),
        });

        const data = await response.json();
        if (!response.ok || data.success === false) {
          throw new Error(data.error || `Error en la etapa ${i + 1} (${step.title}) con ${stepModel?.name || step.modelId}`);
        }
        const output = data.content || '';
        previousResult = output;

        const stepResult = {
          stepId: step.id,
          stepTitle: step.title,
          modelId: step.modelId,
          modelName: stepModel?.name || step.modelId,
          input: i === 0 ? inputToUse : previousResult,
          output,
          latencyMs: data.latencyMs || 0,
          thinking: data.thinking,
          selectedForExport: true,
        };

        setCurrentExecution((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            stepResults: [...prev.stepResults, stepResult],
          };
        });
      }

      setCurrentExecution((prev) => (prev ? { ...prev, status: 'completed' } : null));
    } catch (error) {
      console.error('Error executing workflow:', error);
      setCurrentExecution((prev) => (prev ? { ...prev, status: 'error' } : null));
    } finally {
      setIsRunning(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStepId(id);
    setTimeout(() => setCopiedStepId(null), 2000);
  };

  const handleExportStep = (stepResult: any) => {
    const msg: ChatMessage = {
      id: `wf-step-${Date.now()}-${stepResult.stepId}`,
      role: 'assistant',
      content: stepResult.output,
      modelId: stepResult.modelId,
      modelName: `${stepResult.modelName} [${stepResult.stepTitle}]`,
      timestamp: Date.now(),
      latencyMs: stepResult.latencyMs,
      thinking: stepResult.thinking,
      selectedForExport: true,
    };
    onAddMessageToExport(msg);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-100 flex items-center gap-3">
          <span>Estudio de Optimización de Flujos (Workflows)</span>
          <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
            Encadenamiento Multimodelo
          </span>
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-3xl">
          Conecta la fuerza de múltiples modelos en cadena para resolver tareas complejas: delega el razonamiento riguroso en DeepSeek, el refactor en Claude, la localización cultural en Qwen o ERNIE y la síntesis ejecutiva en Gemini o GPT.
        </p>
      </div>

      {/* Preset Selector Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {WORKFLOW_PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                if (!isRunning) setSelectedPresetId(preset.id);
              }}
              className={`p-4 rounded-2xl border text-left transition-all ${
                isSelected
                  ? 'bg-slate-900 border-indigo-500 shadow-md ring-1 ring-indigo-500/40'
                  : 'bg-slate-900/50 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Workflow className={`w-4 h-4 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                <h3 className="text-xs font-bold text-slate-200 truncate">{preset.name}</h3>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2 mb-3">{preset.description}</p>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                <span>{preset.steps.length} etapas encadenadas</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Pipeline Visual Stepper */}
      <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">
            Cadena de Ejecución: {activePreset.name}
          </span>
          <span className="text-xs text-indigo-400 font-mono">
            {activePreset.steps.length} Modelos Especializados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
          {activePreset.steps.map((step, idx) => {
            const model = AI_MODELS.find((m) => m.id === step.modelId);
            const isCompleted = (currentExecution?.stepResults.length || 0) > idx;
            const isCurrent = currentExecution?.status === 'running' && currentExecution.currentStepIndex === idx;

            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border transition-all ${
                  isCurrent
                    ? 'bg-indigo-950/40 border-indigo-500 shadow-md'
                    : isCompleted
                    ? 'bg-slate-900/90 border-emerald-500/40'
                    : 'bg-slate-950/40 border-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    ETAPA {idx + 1}
                  </span>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : isCurrent ? (
                    <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
                  ) : (
                    <span className="text-[10px] text-slate-600">Pendiente</span>
                  )}
                </div>

                <div className="mb-2">
                  <ModelBadge modelId={step.modelId} size="sm" />
                </div>

                <h4 className="text-xs font-semibold text-slate-200 mb-1">{step.roleTag}</h4>
                <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                  {step.instructionTemplate}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Input Form for Pipeline */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <label className="text-xs font-semibold text-slate-300">
            Entrada Inicial para el Flujo Multimodelo
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPromptGeneratorDraft(workflowInput);
                setIsPromptGeneratorOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold transition-all shadow-sm shrink-0"
              title="Generar y optimizar el prompt inicial para el flujo de trabajo con IA"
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
        </div>

        <div className="relative rounded-2xl bg-slate-900 border border-slate-750 overflow-hidden shadow-lg focus-within:border-indigo-500">
          <textarea
            rows={3}
            value={workflowInput}
            onChange={(e) => setWorkflowInput(e.target.value)}
            placeholder="Introduce el código, texto o problema que pasará sucesivamente por las etapas de la cadena..."
            className="w-full p-4 text-sm bg-transparent text-slate-100 placeholder-slate-500 resize-none focus:outline-none pr-48"
          />

          {/* Quick action buttons if text is present */}
          {workflowInput.trim().length > 3 && (
            <div className="absolute right-3 top-3 flex items-center gap-1.5">
              {justSavedNotification ? (
                <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/80 text-[11px] text-emerald-300 border border-emerald-500/50 shadow-sm animate-in fade-in">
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
                  <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden sm:inline">Guardar</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setPromptGeneratorDraft(workflowInput);
                  setIsPromptGeneratorOpen(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/90 hover:bg-indigo-900/60 text-[11px] text-indigo-300 border border-indigo-500/40 transition-all shadow-sm"
                title="Optimizar este texto en un prompt profesional con IA"
              >
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span>Mejorar</span>
              </button>

              <button
                type="button"
                onClick={() => setWorkflowInput('')}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-rose-950/60 text-[11px] text-slate-400 hover:text-rose-300 border border-slate-700/80 hover:border-rose-800/60 transition-all shadow-sm"
                title="Descartar este prompt y limpiar el campo"
              >
                <Trash2 className="w-3 h-3 text-slate-400 hover:text-rose-400" />
                <span className="hidden sm:inline">Descartar</span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between p-3 bg-slate-950/70 border-t border-slate-800/80">
            <span className="text-xs text-slate-500">
              Cada modelo recibirá los resultados del modelo anterior para continuar el refinamiento.
            </span>
            <button
              type="button"
              disabled={!workflowInput.trim() || isRunning}
              onClick={() => handleStartWorkflow()}
              className="flex items-center gap-2 py-2 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-all shadow-md"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Procesando Flujo...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Iniciar Flujo en Cadena</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Execution Results View */}
      {currentExecution && currentExecution.stepResults.length > 0 && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-200">
              Resultados de la Cadena ({currentExecution.stepResults.length}/{activePreset.steps.length} etapas)
            </h2>
            <button
              type="button"
              onClick={onOpenExportModal}
              className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold"
            >
              <FileDown className="w-4 h-4" />
              <span>Exportar Todo</span>
            </button>
          </div>

          <div className="space-y-4">
            {currentExecution.stepResults.map((stepRes, idx) => {
              const isLast = idx === currentExecution.stepResults.length - 1;

              return (
                <div
                  key={stepRes.stepId}
                  className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm"
                >
                  <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-indigo-600/30 text-indigo-300 font-bold text-xs flex items-center justify-center border border-indigo-500/40">
                        {idx + 1}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-200">{stepRes.stepTitle}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <ModelBadge modelId={stepRes.modelId} size="sm" />
                          <span className="text-[11px] text-slate-500 font-mono">
                            {stepRes.latencyMs}ms
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(stepRes.stepId, stepRes.output)}
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                        title="Copiar resultado de esta etapa"
                      >
                        {copiedStepId === stepRes.stepId ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportStep(stepRes)}
                        className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition-colors"
                        title="Seleccionar para exportación global"
                      >
                        <CheckSquare className="w-4 h-4" />
                      </button>

                      {isLast && (
                        <button
                          type="button"
                          onClick={() => onTransferToChat(stepRes.output, stepRes.modelId)}
                          className="flex items-center gap-1.5 py-1 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all ml-2"
                        >
                          <span>Continuar en Chat</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-5 text-xs text-slate-100 leading-relaxed">
                    <MarkdownView content={stepRes.output} />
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
        activeModelId={activePreset.steps[0]?.modelId || 'gemini'}
        onApplyPrompt={(optimizedPrompt, sendImmediately) => {
          setWorkflowInput(optimizedPrompt);
          if (sendImmediately) {
            handleStartWorkflow(optimizedPrompt);
          }
        }}
      />
    </div>
  );
};
