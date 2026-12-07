import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Sparkles,
  ArrowRightLeft,
  RotateCcw,
  CheckSquare,
  Square,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Brain,
  ThumbsUp,
  Clock,
  Layers,
  Wand2,
  Trash2,
  HelpCircle,
  FileDown,
  Bookmark,
  Paperclip,
  UploadCloud,
  Zap,
  X,
  Scale
} from 'lucide-react';
import { ChatMessage, AIModel, AttachedFile } from '../types/models';
import { AISkill } from '../types/skills';
import { AI_MODELS, placeholder } from '../data/models';
import { ModelSelector } from './ModelSelector';
import { ModelBadge, getModelIconComponent } from './ModelBadge';
import { MarkdownView } from './MarkdownView';
import { ConsensusModal } from './ConsensusModal';
import { MessageAttachments } from './MessageAttachments';
import { FileAttachmentBar } from './FileAttachmentBar';
import { SkillSelector } from './SkillSelector';
import { savePrompt } from '../utils/promptStorage';
import { fileToAttachedFile } from '../utils/fileUtils';
import { analyzeQueryComplexity } from '../utils/complexityRouter';

interface UnifiedChatProps {
  topControls?: React.ReactNode;
  messages: ChatMessage[];
  streamPreview?: string;
  onSendMessage: (content: string, modelId: string, continuationNote?: string, attachments?: AttachedFile[]) => Promise<void>;
  onRegenerateWithModel: (messageId: string, modelId: string) => Promise<void>;
  onToggleSelectMessage: (id: string) => void;
  onDeleteMessage: (id: string) => void;
  onDeleteSelected: () => void;
  onClearThread: () => void;
  onOpenExportModal: () => void;
  onAddMessageToExport?: (msg: ChatMessage) => void;
  onOpenSavedPromptsModal?: (draft?: string) => void;
  pendingPromptText?: string | null;
  onClearPendingPrompt?: () => void;
  isGenerating: boolean;
  activeModelId: string;
  setActiveModelId: (modelId: string) => void;
  allSkills?: AISkill[];
  activeSkillId?: string | null;
  onSelectActiveSkill?: (skillId: string | null) => void;
  onOpenSkillsHub?: () => void;
}

export const UnifiedChat: React.FC<UnifiedChatProps> = ({
  topControls,
  messages,
  streamPreview,
  onSendMessage,
  onRegenerateWithModel,
  onToggleSelectMessage,
  onDeleteMessage,
  onDeleteSelected,
  onClearThread,
  onOpenExportModal,
  onAddMessageToExport,
  onOpenSavedPromptsModal,
  pendingPromptText,
  onClearPendingPrompt,
  isGenerating,
  activeModelId,
  setActiveModelId,
  allSkills = [],
  activeSkillId = null,
  onSelectActiveSkill,
  onOpenSkillsHub,
}) => {
  const [inputPrompt, setInputPrompt] = useState('');
  const [expandedThinking, setExpandedThinking] = useState<Record<string, boolean>>({});
  const [handoffTargetMessage, setHandoffTargetMessage] = useState<ChatMessage | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isConsensusModalOpen, setIsConsensusModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [justSavedNotification, setJustSavedNotification] = useState(false);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isDistillingHandoff, setIsDistillingHandoff] = useState(false);
  const [distillTargetId, setDistillTargetId] = useState<string>(AI_MODELS[0]?.id || '');
  const [fullContextTargetId, setFullContextTargetId] = useState<string>(AI_MODELS[0]?.id || '');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync default target models when handoff modal opens
  useEffect(() => {
    if (handoffTargetMessage) {
      const available = AI_MODELS.filter((m) => m.id !== handoffTargetMessage.modelId);
      if (available.length > 0) {
        if (!available.some((m) => m.id === distillTargetId)) {
          setDistillTargetId(available[0].id);
        }
        if (!available.some((m) => m.id === fullContextTargetId)) {
          setFullContextTargetId(available[available.length > 1 ? 1 : 0].id);
        }
      }
    }
  }, [handoffTargetMessage]);

  // Fill input if requested from Saved Prompts library
  useEffect(() => {
    if (pendingPromptText) {
      setInputPrompt(pendingPromptText);
      onClearPendingPrompt?.();
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [pendingPromptText, onClearPendingPrompt]);

  const handleAddAttachments = (newFiles: AttachedFile[]) => {
    setAttachments((prev) => [...prev, ...newFiles]);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const filesToConvert: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) filesToConvert.push(file);
      }
    }
    if (filesToConvert.length > 0) {
      const converted: AttachedFile[] = [];
      for (const f of filesToConvert) {
        try {
          const att = await fileToAttachedFile(f);
          converted.push(att);
        } catch (err: any) {
          console.warn('Paste file error:', err);
        }
      }
      if (converted.length > 0) {
        setAttachments((prev) => [...prev, ...converted]);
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
        console.warn('Drop file error:', err);
      }
    }
    if (converted.length > 0) {
      setAttachments((prev) => [...prev, ...converted]);
    }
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

  const handleSaveCurrentPrompt = () => {
    if (!inputPrompt.trim()) return;
    savePrompt({
      title: inputPrompt.slice(0, 45) + (inputPrompt.length > 45 ? '...' : ''),
      prompt: inputPrompt.trim(),
      targetModelId: activeModelId,
      goal: 'general',
      tags: ['Chat', AI_MODELS.find((m) => m.id === activeModelId)?.shortName || 'IA'],
    });
    setJustSavedNotification(true);
    setTimeout(() => setJustSavedNotification(false), 2500);
  };

  const totalTokens = messages.reduce(
    (acc, m) => acc + (m.tokensEstimate ?? Math.ceil(m.content.length / 4)),
    0
  );

  const selectedCount = messages.filter((m) => m.selectedForExport).length;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [messages, isGenerating]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!inputPrompt.trim() && attachments.length === 0) || isGenerating) return;
    const text = inputPrompt;
    const atts = attachments;
    setInputPrompt('');
    setAttachments([]);
    await onSendMessage(text, activeModelId, undefined, atts);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const getPrecedingUserMessage = (targetMessage: ChatMessage) => {
    const targetIndex = messages.findIndex((m) => m.id === targetMessage.id);
    if (targetIndex !== -1) {
      for (let i = targetIndex - 1; i >= 0; i--) {
        if (messages[i].role === 'user' && messages[i].content) {
          return messages[i].content;
        }
      }
    }
    const userMsgs = messages.filter((m) => m.role === 'user' && m.content);
    return userMsgs[userMsgs.length - 1]?.content || '';
  };

  const handleHandoffContinue = async (prevMessage: ChatMessage, targetModelId: string, promptText: string) => {
    setHandoffTargetMessage(null);
    setActiveModelId(targetModelId);
    const prevModelName = prevMessage.modelName || AI_MODELS.find((m) => m.id === prevMessage.modelId)?.name || 'el modelo previo';
    const originalQuery = getPrecedingUserMessage(prevMessage);
    const note = originalQuery
      ? `Relevo multimodelo. Solicitud original: "${originalQuery.slice(0, 160)}...". Evaluando respuesta previa de ${prevModelName} para optimizar la solución sin perder el contexto.`
      : `Relevo multimodelo evaluando respuesta previa de ${prevModelName} sin perder el contexto.`;
    await onSendMessage(promptText, targetModelId, note);
  };

  const handleDistilledHandoff = async (prevMessage: ChatMessage, targetModelId: string) => {
    setIsDistillingHandoff(true);
    const targetModel = AI_MODELS.find((m) => m.id === targetModelId);
    const prevModelName = prevMessage.modelName || AI_MODELS.find((m) => m.id === prevMessage.modelId)?.name || 'el modelo anterior';
    const originalQuery = getPrecedingUserMessage(prevMessage);
    try {
      const targetIndex = messages.findIndex((m) => m.id === prevMessage.id);
      const historySlice = targetIndex !== -1 ? messages.slice(0, targetIndex + 1) : messages;

      const resp = await fetch('/api/context/distill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          history: historySlice.map((m) => ({
            role: m.role,
            content: m.content,
            modelId: m.modelId,
          })),
          targetModelId,
        }),
      });

      const data = await resp.json();
      setHandoffTargetMessage(null);
      setActiveModelId(targetModelId);

      if (data.success && data.distilledContext) {
        const promptText = originalQuery
          ? `A partir de mi solicitud original:
"${originalQuery}"

Contexto destilado de la sesión anterior:
${data.distilledContext}

Por favor, evalúa los planteamientos y la respuesta previa de ${prevModelName} frente a mi solicitud original, y entrega tu solución definitiva y optimizada aplicando tu enfoque característico.`
          : `Continuando con el contexto canónico destilado de la sesión anterior:

${data.distilledContext}

Por favor, evalúa la respuesta previa de ${prevModelName} y continúa resolviendo la solicitud original con tu enfoque característico.`;

        await onSendMessage(
          promptText,
          targetModelId,
          `Contexto destilado y evaluación de respuesta previa de ${prevModelName} sobre la solicitud original (Ahorro est. ~${data.estimatedTokenSavings || '65%'} tokens)`
        );
      } else {
        const promptText = originalQuery
          ? `A partir de mi solicitud original:
"${originalQuery}"

Por favor, evalúa la respuesta previa de ${prevModelName} (identificando aciertos, limitaciones o áreas de mejora) y entrega tu solución completa y optimizada sin perder el contexto de mi solicitud.`
          : `Continúa con el análisis a partir de la respuesta anterior de ${prevModelName}, evaluando su propuesta frente a la solicitud original.`;
        await onSendMessage(promptText, targetModelId);
      }
    } catch (err) {
      console.error('Error in distilled handoff:', err);
      setHandoffTargetMessage(null);
      setActiveModelId(targetModelId);
      const promptText = originalQuery
        ? `A partir de mi solicitud original:
"${originalQuery}"

Por favor, evalúa la respuesta previa de ${prevModelName} y proporciona tu solución completa y optimizada.`
        : `Continúa con el análisis a partir de la respuesta anterior de ${prevModelName}.`;
      await onSendMessage(promptText, targetModelId);
    } finally {
      setIsDistillingHandoff(false);
    }
  };

  const handleCodeSelfCorrect = useCallback((code: string, error: string, language: string) => {
    const lang = language.toLowerCase();
    const runtime = ['python','py'].includes(lang) ? 'Python restringido: asignaciones, print, sum, range, for limitado a 10000 iteraciones, if, break, continue y operadores acumulativos; sin imports, archivos, while ni métodos arbitrarios.' : ['sql','sqlite'].includes(lang) ? 'SQLite temporal en memoria; sin archivos, ATTACH ni extensiones.' : 'Sandbox JavaScript aislado.';
    const correctionPrompt = `Corrige el siguiente código conservando el lenguaje ${language}. Entorno real: ${runtime}\nCódigo:\n${code}\nError capturado:\n${error}\nDevuelve un bloque de código ${language} compatible con estas restricciones. No cambies de lenguaje ni inventes funciones. No afirmes haberlo ejecutado.`;
    setInputPrompt(correctionPrompt);
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  }, []);

  const handleCopyMessage = (msg: ChatMessage) => {
    const text = `${msg.modelName ? `[${msg.modelName}]\n` : ''}${msg.content}`;
    navigator.clipboard.writeText(text);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleThinking = (id: string) => {
    setExpandedThinking((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 relative">
      <div className="flex-1 min-h-0 overflow-y-auto">
      {topControls}
      {/* Selection bar in scroll flow */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2.5 bg-indigo-950/95 backdrop-blur-md border-b border-indigo-800 text-xs text-indigo-100 shadow-lg animate-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold">{selectedCount} elementos seleccionados</span>
            <span className="text-indigo-300/80 hidden sm:inline">en memoria activa</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 hover:text-rose-200 border border-rose-500/40 font-semibold transition-all shadow-sm"
              title="Eliminar estos elementos seleccionados para liberar memoria"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              <span>Borrar del Historial ({selectedCount})</span>
            </button>
            <button
              type="button"
              onClick={onOpenExportModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-all shadow-sm"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar</span>
            </button>
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="px-4 md:px-8 py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-2xl mx-auto my-12 text-center space-y-4 animate-in fade-in">
            <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <ArrowRightLeft className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-100">
                Chat Continuo Multimodelo
              </h2>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                Inicia una consulta con cualquier modelo (Claude, GPT, Gemini, DeepSeek, Kimi, Qwen...) y continúa la conversación transfiriéndola a otro modelo sin perder el contexto.
              </p>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            const model = AI_MODELS.find((m) => m.id === message.modelId);
            const hasThinking = Boolean(message.thinking);
            const isThinkingExpanded = expandedThinking[message.id];

            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-4xl mx-auto w-full`}
              >
                {/* User Message */}
                {isUser ? (
                  <div className="flex items-start gap-2.5 max-w-[85%] group">
                    <div className="p-4 rounded-2xl rounded-tr-sm bg-indigo-600 text-white shadow-md text-sm leading-relaxed whitespace-pre-wrap">
                      {message.attachments && message.attachments.length > 0 && (
                        <div className="mb-2.5">
                          <MessageAttachments attachments={message.attachments} />
                        </div>
                      )}
                      {message.content}
                    </div>
                    <div className="flex flex-col gap-1 mt-1">
                      <button
                        type="button"
                        onClick={() => onToggleSelectMessage(message.id)}
                        title={message.selectedForExport ? 'Deseleccionar' : 'Seleccionar para exportar o borrar'}
                        className="text-slate-500 hover:text-indigo-400 opacity-60 group-hover:opacity-100 transition-opacity p-1"
                      >
                        {message.selectedForExport ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(message.id)}
                        title="Borrar esta consulta y su respuesta para liberar memoria"
                        className="text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-rose-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Assistant / AI Message */
                  <div className="w-full rounded-2xl bg-slate-900/80 border border-slate-800/90 shadow-sm overflow-hidden hover:border-slate-750 transition-colors">
                    {/* Header bar */}
                    <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-slate-950/60 border-b border-slate-800/80 text-xs">
                      <div className="flex items-center gap-2">
                        {message.provenance?.origin === "local" ? <span className="text-emerald-300 font-semibold">{message.provenance?.engine} (Motor local)</span> : <ModelBadge modelId={message.modelId} size="sm" />}
                        {message.skillName && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-950/80 border border-indigo-500/40 text-[10px] text-indigo-300 font-semibold shadow-xs">
                            <Zap className="w-3 h-3 text-amber-400 fill-amber-400/20" />
                            <span>{message.skillName}</span>
                          </span>
                        )}
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400 text-[11px] font-mono">
                          {new Date(message.timestamp).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {message.latencyMs && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-400 text-[11px] font-mono flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-500" /> {message.latencyMs}ms
                            </span>
                          </>
                        )}
                        {message.provenance?.origin === "local" ? <span className="text-slate-400">· 0 tokens IA</span> : Boolean(message.tokensEstimate) && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-400 text-[11px] font-mono">
                              ~{message.tokensEstimate} tkn
                            </span>
                          </>
                        )}
                      </div>

                      {/* Top Action Icons */}
                      <div className="flex items-center gap-1.5 mt-1 sm:mt-0">
                        {/* Checkbox for export */}
                        <button
                          type="button"
                          onClick={() => onToggleSelectMessage(message.id)}
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                            message.selectedForExport
                              ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/50'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/70 border border-transparent'
                          }`}
                        >
                          {message.selectedForExport ? (
                            <>
                              <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                              <span>Seleccionada</span>
                            </>
                          ) : (
                            <>
                              <Square className="w-3.5 h-3.5 text-slate-500" />
                              <span>Seleccionar</span>
                            </>
                          )}
                        </button>

                        {/* Copy button */}
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(message)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors"
                          title="Copiar texto"
                        >
                          {copiedId === message.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {/* Delete single message button */}
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(message.id)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                          title="Borrar esta respuesta del historial"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Chain of Thought (Thinking) block if available */}
                    {hasThinking && (
                      <div className="px-5 pt-3">
                        <button
                          type="button"
                          onClick={() => toggleThinking(message.id)}
                          className="flex items-center gap-2 text-xs text-indigo-300/90 hover:text-indigo-200 py-1 px-2.5 rounded-lg bg-indigo-950/40 border border-indigo-800/40 transition-colors"
                        >
                          <Brain className="w-3.5 h-3.5 text-indigo-400" />
                          <span className="font-semibold">Cadena de Razonamiento Previo (CoT)</span>
                          {isThinkingExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 ml-1" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 ml-1" />
                          )}
                        </button>

                        {isThinkingExpanded && (
                          <div className="mt-2 p-3.5 rounded-xl bg-slate-950/90 border border-indigo-900/30 text-xs font-mono text-slate-300 leading-relaxed whitespace-pre-wrap animate-in fade-in">
                            {message.thinking}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Main Message Body */}
                    <div className="p-5 text-slate-100">
                      <div className="mb-3 text-xs text-slate-400">{message.provenance?.origin==='local'&&message.provenance.status==='executed'?'Ejecución local registrada':message.provenance?.origin==='ai'?'Respuesta IA · no verificada':'Origen histórico o sin registro verificable'}{message.provenance&&<span> · {message.provenance.engine} · Skill: {message.skillName || "General"} · {message.provenance.id}</span>}</div>
                      <MarkdownView
                        content={message.content}
                        onCodeSelfCorrect={handleCodeSelfCorrect}
                      />
                    </div>

                    {/* Continuous Model Handoff Footer Bar ("Continuar de un modelo a otro") */}
                    <div className="px-4 py-2.5 bg-slate-950/40 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                      {/* Handoff trigger button */}
                      <button
                        type="button"
                        onClick={() => setHandoffTargetMessage(message)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-750 text-indigo-300 hover:text-indigo-200 font-medium transition-colors border border-slate-700/60 shadow-xs"
                        title="Transferir el contexto de esta respuesta a otro modelo de IA"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Continuar con otro modelo...</span>
                      </button>

                      {/* Prompt Generator from this message in Prompt Library */}
                      <button
                        type="button"
                        onClick={() => {
                          onOpenSavedPromptsModal?.(
                            `A partir de la respuesta anterior de ${model?.shortName || 'la IA'}: "${message.content.slice(0, 140).replace(/\n/g, ' ')}...", genera un prompt para profundizar en...`
                          );
                        }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/60 hover:bg-indigo-900/40 text-slate-300 hover:text-indigo-300 font-medium transition-colors border border-slate-700/50"
                        title="Abrir Generador de Prompts en la Biblioteca para profundizar"
                      >
                        <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="hidden sm:inline">Generar próximo prompt</span>
                      </button>

                      {/* Quick Regenerate with Another Model */}
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span className="text-[11px]">Ramificar con:</span>
                        <div className="flex items-center gap-1">
                          {AI_MODELS.map(m=>m.id)
                            .filter((id) => id !== message.modelId)
                            .slice(0, 3)
                            .map((targetId) => {
                              const target = AI_MODELS.find((m) => m.id === targetId);
                              return (
                                <button
                                  key={targetId}
                                  type="button"
                                  onClick={() => onRegenerateWithModel(message.id, targetId)}
                                  className="text-[11px] px-2 py-0.5 rounded bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors border border-slate-800"
                                >
                                  {target?.shortName}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}

        {isGenerating && (
          <div className="max-w-4xl mx-auto w-full flex items-start gap-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/30 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4 animate-spin" />
            </div>
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  {AI_MODELS.find((m) => m.id === activeModelId)?.name || 'Modelo IA'} está procesando...
                </span>
              </div>
              <div className="h-3 bg-slate-800 rounded w-3/4"></div>
              <div className="h-3 bg-slate-800 rounded w-1/2"></div>
            </div>
          </div>
        )}

        {streamPreview && <div className="p-4 whitespace-pre-wrap break-words text-slate-200">{streamPreview}</div>}
        <div ref={messagesEndRef} />
      </div>

      </div>
      {/* Composer Input Area */}
      <div className="shrink-0 border-t border-slate-800 bg-slate-950/90 backdrop-blur-md p-4 md:px-8">
        <div className="max-w-4xl mx-auto space-y-3">
          {/* Quick Model Selector and Prompt Tools bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 font-medium shrink-0">
                Modelo Activo:
              </span>
              <ModelSelector
                selectedModelId={activeModelId}
                onSelectModel={setActiveModelId}
              />
            </div>

            {/* Prompt Tools and Memory actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Skill Selector */}
              {allSkills.length > 0 && onSelectActiveSkill && (
                <SkillSelector
                  allSkills={allSkills}
                  activeSkillId={activeSkillId}
                  onSelectSkill={onSelectActiveSkill}
                  onOpenSkillsHub={onOpenSkillsHub}
                />
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsClearModalOpen(true)}
                  className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-rose-950/30 shrink-0 transition-colors whitespace-nowrap"
                  title="Vaciar todo el historial de la conversación para liberar memoria"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Vaciar historial ({messages.length})</span>
                </button>
              )}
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

          {/* Complexity-Based Routing Recommendation Chip (Consensus Recommendation) */}
          {(() => {
            const suggestion = analyzeQueryComplexity(inputPrompt, activeModelId, attachments, activeSkillId);
            if (!suggestion || !suggestion.shouldSwitch || inputPrompt.trim().length < 8) return null;
            return (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-indigo-950/70 border border-indigo-500/40 text-xs shadow-md animate-in fade-in slide-in-from-bottom-1">
                <div className="flex items-center gap-2 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
                  <span className="text-slate-300 font-medium truncate text-[11px] sm:text-xs">
                    <strong className="text-indigo-300">Enrutador por Complejidad:</strong> {suggestion.reason}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModelId(suggestion.recommendedModelId)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] whitespace-nowrap transition-colors shadow-sm ml-2 shrink-0 flex items-center gap-1.5"
                  title={`Cambiar automáticamente a ${suggestion.recommendedModelName}`}
                >
                  <span>Usar {suggestion.recommendedModelName}</span>
                  <ArrowRightLeft className="w-3 h-3 text-indigo-200" />
                </button>
              </div>
            );
          })()}

          {/* Prompt textarea and submit */}
          <form
            onSubmit={handleSubmit}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onPaste={handlePaste}
            className={`relative flex flex-col rounded-2xl bg-slate-900 border ${
              isDragging
                ? 'border-indigo-500 ring-2 ring-indigo-500/50 bg-indigo-950/30'
                : 'border-slate-750 focus-within:border-indigo-500/80 focus-within:ring-1 focus-within:ring-indigo-500/80'
            } shadow-lg transition-all overflow-hidden`}
          >
            {/* Attached files preview bar */}
            <FileAttachmentBar
              attachments={attachments}
              onAddAttachments={handleAddAttachments}
              onRemoveAttachment={handleRemoveAttachment}
              disabled={isGenerating}
            />

            {/* Drag & drop overlay indicator */}
            {isDragging && (
              <div className="absolute inset-0 z-20 flex items-center justify-center bg-indigo-950/90 backdrop-blur-xs border-2 border-dashed border-indigo-400 rounded-2xl text-indigo-200 text-xs font-semibold gap-2 animate-in fade-in">
                <UploadCloud className="w-5 h-5 text-indigo-400 animate-bounce" />
                <span>Suelta tus archivos aquí para adjuntarlos a la consulta</span>
              </div>
            )}

            {/* Text input area (100% width, no overlapping buttons) */}
            <div className="p-3">
              <textarea
                ref={textareaRef}
                rows={2}
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  attachments.length > 0
                    ? `Pregunta sobre ${attachments.length} archivo${attachments.length > 1 ? 's' : ''} a ${AI_MODELS.find((m) => m.id === activeModelId)?.name}...`
                    : `Escribe o adjunta archivos para ${AI_MODELS.find((m) => m.id === activeModelId)?.name}...`
                }
                className="w-full text-sm bg-transparent text-slate-100 placeholder-slate-500 resize-none focus:outline-none max-h-40 overflow-y-auto"
              />
            </div>

            {/* Dedicated Bottom Actions Toolbar (No buttons float over text) */}
            <div className="flex items-center justify-between px-3 py-2 border-t border-slate-800/80 bg-slate-950/60">
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Paperclip attachment button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isGenerating}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-800 disabled:opacity-40 transition-colors flex items-center gap-1 text-xs"
                  title="Adjuntar archivos (imágenes, documentos, videos, audios, código)"
                >
                  <Paperclip className="w-4 h-4" />
                  <span className="hidden sm:inline text-[11px]">Adjuntar</span>
                </button>

                {/* Quick action buttons if text is present */}
                {inputPrompt.trim().length > 3 && (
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
                        className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-slate-750 text-[11px] text-slate-300 hover:text-white border border-slate-700/80 transition-all shadow-sm"
                        title="Guardar este prompt en mi biblioteca"
                      >
                        <Bookmark className="w-3 h-3 text-indigo-400" />
                        <span>Guardar</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onOpenSavedPromptsModal?.(inputPrompt);
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-indigo-900/60 text-[11px] text-indigo-300 border border-indigo-500/40 transition-all shadow-sm"
                      title="Optimizar este texto en el Generador IA de la Biblioteca de Prompts"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-400" />
                      <span>Mejorar en Biblioteca</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setInputPrompt('');
                        setAttachments([]);
                      }}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-rose-950/60 text-[11px] text-slate-400 hover:text-rose-300 border border-slate-700/80 hover:border-rose-800/60 transition-all shadow-sm"
                      title="Descartar este prompt y limpiar archivos"
                    >
                      <Trash2 className="w-3 h-3 text-slate-400 hover:text-rose-400" />
                      <span>Descartar</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={(!inputPrompt.trim() && attachments.length === 0) || isGenerating}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white font-semibold text-xs transition-all shadow-md"
                  title="Enviar mensaje (Enter)"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </div>
            </div>
          </form>
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>Puedes alternar el modelo en cualquier punto sin perder el hilo de la conversación.</span>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-mono">
                {messages.length} en memoria (~{totalTokens} tkn)
              </span>
              <span>·</span>
              <span>{AI_MODELS.length} modelos conectados</span>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Thread Confirmation Modal */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">¿Vaciar historial del chat?</h3>
                <p className="text-xs text-slate-400">Liberará completamente la memoria y el contexto de tokens.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Mensajes en memoria:</span>
                <span className="font-semibold text-slate-200">{messages.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tokens consumidos:</span>
                <span className="font-semibold text-indigo-300">~{totalTokens} tokens</span>
              </div>
              <p className="text-[11px] text-slate-400 pt-1">
                Al vaciar el historial, las consultas futuras iniciarán limpias sin arrastrar contexto anterior, optimizando el rendimiento y la cuota.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsClearModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearThread();
                  setIsClearModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-md"
              >
                Sí, vaciar historial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Handoff Modal (Transferencia sin solapamiento ni recorte) */}
      {handoffTargetMessage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => setHandoffTargetMessage(null)}
        >
          <div
            className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-750 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-950/80 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                    <span>Transferir Chat a Otro Modelo</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Continuando a partir de la respuesta generada por{' '}
                    <strong className="text-indigo-300">
                      {handoffTargetMessage.modelName || 'la IA'}
                    </strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHandoffTargetMessage(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Opción 1: Destilación Canónica de Contexto (Lean Handoff) */}
              <div className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 space-y-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-amber-400">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <span>Destilación Canónica de Contexto</span>
                        <span className="text-[10px] text-indigo-300 font-normal">(Lean Handoff)</span>
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Sintetiza hechos clave, decisiones y tareas sin ruido ni saludos redundantes
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-semibold border border-emerald-500/30">
                    ~65% ahorro de tokens
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Genera una síntesis técnica limpia y estructurada a partir de la conversación previa para que el nuevo modelo continúe con máxima eficiencia de memoria.
                </p>

                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1">
                    <label className="text-[11px] text-slate-400 font-medium block mb-1">
                      Seleccionar modelo receptor para Destilación:
                    </label>
                    <select
                      value={distillTargetId}
                      onChange={(e) => setDistillTargetId(e.target.value)}
                      disabled={isDistillingHandoff}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                      {AI_MODELS.filter((m) => m.id !== handoffTargetMessage.modelId).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} · {m.provider} ({m.badge})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={isDistillingHandoff}
                    onClick={() => handleDistilledHandoff(handoffTargetMessage, distillTargetId)}
                    className="sm:self-end px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-2 shrink-0 h-[38px]"
                    title="Destilar contexto y transferir al modelo seleccionado"
                  >
                    {isDistillingHandoff ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5 animate-spin text-amber-300" />
                        <span>Destilando y Transfiriendo...</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 text-amber-400" />
                        <span>Destilar y Transferir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Opción 2: Transferencia con Contexto Completo */}
              <div className="p-5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400">
                      <ArrowRightLeft className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                        <span>Transferir con Contexto Completo</span>
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Transfiere el historial íntegro sin resumir ningún mensaje
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono font-medium border border-slate-700">
                    Historial intacto
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Pasa el hilo completo de consultas y respuestas tal como está almacenado en memoria al modelo seleccionado para que continúe la conversación con cada detalle original.
                </p>

                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="flex-1">
                    <label className="text-[11px] text-slate-400 font-medium block mb-1">
                      Seleccionar modelo receptor con Contexto Completo:
                    </label>
                    <select
                      value={fullContextTargetId}
                      onChange={(e) => setFullContextTargetId(e.target.value)}
                      disabled={isDistillingHandoff}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                    >
                      {AI_MODELS.filter((m) => m.id !== handoffTargetMessage.modelId).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} · {m.provider} ({m.badge})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={isDistillingHandoff}
                    onClick={() => {
                      const originalQuery = getPrecedingUserMessage(handoffTargetMessage);
                      const prevModelName = handoffTargetMessage.modelName || AI_MODELS.find((mod) => mod.id === handoffTargetMessage.modelId)?.name || 'el modelo anterior';

                      const promptText = originalQuery
                        ? `A partir de mi solicitud original:
"${originalQuery}"

Por favor, evalúa la respuesta previa brindada por ${prevModelName} (identificando aciertos, posibles limitaciones, omisiones o aspectos a mejorar en relación directa con lo que pedí) y proporciona tu respuesta optimizada, profunda y completa para resolver mi petición con tu enfoque característico.`
                        : `Tomando en cuenta mi solicitud original del chat, evalúa la respuesta previa de ${prevModelName} y proporciona tu solución completa y optimizada para resolver mi petición sin perder el contexto.`;

                      handleHandoffContinue(
                        handoffTargetMessage,
                        fullContextTargetId,
                        promptText
                      );
                    }}
                    className="sm:self-end px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 hover:text-white border border-slate-700 text-slate-200 font-semibold text-xs transition-all shadow-md flex items-center justify-center gap-2 shrink-0 h-[38px]"
                    title="Transferir todo el contexto al modelo seleccionado"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Transferir con Contexto</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end px-6 py-3.5 bg-slate-950/80 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setHandoffTargetMessage(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Consensus Modal (Tribunal de Consenso en Chat) */}
      <ConsensusModal
        isOpen={isConsensusModalOpen}
        onClose={() => setIsConsensusModalOpen(false)}
        prompt={
          [...messages].reverse().find((m) => m.role === 'user')?.content || 'Consulta general multimodelo'
        }
        responses={messages
          .filter((m) => m.role === 'assistant' && m.content)
          .slice(-5)
          .map((m) => ({
            modelId: m.modelId || 'gemini',
            modelName: m.modelName || AI_MODELS.find((mod) => mod.id === m.modelId)?.name,
            content: m.content,
          }))}
        onContinueInChat={(consensusPrompt, note) => {
          onSendMessage(consensusPrompt, activeModelId, note);
        }}
        onAddMessageToExport={(msg) => onAddMessageToExport?.(msg)}
      />
    </div>
  );
};
