import {DocumentStudio} from './components/DocumentStudio';
import {RagLibrary} from './components/RagLibrary';
import {LocalTools} from './components/LocalTools';
import React, { useState, useEffect, useRef } from 'react';
import { LocalSettings } from './components/LocalSettings';
import { Navbar, ActiveTab } from './components/Navbar';
import { UnifiedChat } from './components/UnifiedChat';
import { ComparisonArena } from './components/ComparisonArena';
import { ConsensusView } from './components/ConsensusView';
import { WorkflowStudio } from './components/WorkflowStudio';
import { ModelCatalog } from './components/ModelCatalog';
import { SkillsHub } from './components/SkillsHub';
import { ExportModal } from './components/ExportModal';
import { SavedPromptsModal } from './components/SavedPromptsModal';
import { DocumentationModal } from './components/DocumentationModal';
import { ChatMessage, AttachedFile } from './types/models';
import { AI_MODELS } from './data/models';
import { useSavedPrompts } from './utils/promptStorage';
import { useSkills } from './utils/skillStorage';
import {
  persistMessages,
  loadPersistedMessages,
  persistActiveModel,
  loadPersistedActiveModel,
} from './utils/persistentStorage';

const STORAGE_KEY_MESSAGES = 'omnimatrix_chat_messages_v1';
const STORAGE_KEY_ACTIVE_MODEL = 'omnimatrix_active_model_v1';

export default function App() {
  const [ragExport,setRagExport]=useState<string|null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [activeModelId, setActiveModelId] = useState<string>(AI_MODELS.find(m=>m.id==='glm4:latest')?.id || AI_MODELS[0]?.id || '');
  const abortRef=useRef<AbortController|null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [preview,setPreview]=useState('');
  const [elapsed,setElapsed]=useState(0);
  const [generationMode,setGenerationMode]=useState('normal');
  useEffect(()=>{fetch('/api/models').then(r=>r.json()).then(d=>{if(d.settings?.mode)setGenerationMode(d.settings.mode);}).catch(console.error);},[]);
  useEffect(()=>{if(!isGenerating)return;const start=Date.now();setElapsed(0);const t=setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(t);},[isGenerating]);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isSavedPromptsModalOpen, setIsSavedPromptsModalOpen] = useState(false);
  const [savedPromptsDraft, setSavedPromptsDraft] = useState<string | undefined>(undefined);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<{
    text: string;
    mode?: 'chat' | 'arena' | 'workflows';
    targetModelId?: string;
  } | null>(null);

  const { prompts: savedPrompts } = useSavedPrompts();
  const {
    allSkills,
    activeSkill,
    activeSkillId,
    setActiveSkillId,
    addCustomSkill,
    updateCustomSkill,
    deleteCustomSkill,
    duplicateSkill,
    exportSkillsJson,
    importSkillsJson,
  } = useSkills();

  // Initialize messages from LocalStorage or empty, then asynchronously hydrate from IndexedDB
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MESSAGES);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load messages from localStorage', e);
    }
    return [];
  });
  const [isStorageHydrated, setIsStorageHydrated] = useState(false);

  // Hydrate from IndexedDB on startup (supports large attachments & full history)
  useEffect(() => {
    loadPersistedMessages()
      .then((stored) => {
        if (stored) {
          setMessages(stored);
        }
      })
      .catch((err) => {
        console.warn('Error hydrating messages from IndexedDB:', err);
      })
      .finally(() => {
        setIsStorageHydrated(true);
      });

    loadPersistedActiveModel().then((storedModel) => {
      if (storedModel && AI_MODELS.some((m) => m.id === storedModel)) {
        setActiveModelId(storedModel);
      }
    });
  }, []);

  // Save messages to IndexedDB only AFTER storage hydration is completed (prevents empty overwrite race condition)
  useEffect(() => {
    if (!isStorageHydrated) return;
    const timer=setTimeout(()=>{void persistMessages(messages);},250);
    return ()=>clearTimeout(timer);
  }, [messages, isStorageHydrated]);

  const handleSetActiveModelId = (modelId: string) => {
    setActiveModelId(modelId);
    persistActiveModel(modelId);
  };

  // Send a message in unified chat thread
  const handleSendMessage = async (
    content: string,
    modelId: string,
    continuationNote?: string,
    attachments?: AttachedFile[]
  ) => {
    if (abortRef.current || isGenerating) return;
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim() ? content : '(Archivos adjuntos enviados)',
      timestamp: Date.now(),
      selectedForExport: true,
      attachments: attachments && attachments.length > 0 ? attachments : undefined,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsGenerating(true);

    try {
      // Prepare history for model continuity
      const history = messages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
        modelId: m.modelId,
        attachments: m.attachments?.map((a) => ({
          name: a.name,
          type: a.type,
          base64Data: a.base64Data,
          category: a.category,
          archiveSummary: a.archiveSummary,
        })),
      }));

      const clientAttachments = attachments?.map((a) => ({
        name: a.name,
        type: a.type,
        base64Data: a.base64Data,
        category: a.category,
        archiveSummary: a.archiveSummary,
      }));

      const controller=new AbortController(); abortRef.current=controller;
      setPreview('');
      const response = await fetch(generationMode==='stream'?'/api/chat?stream=1':'/api/chat', {
        signal:controller.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId,
          prompt: content,
          history,
          continuationNote,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota',
          attachments: clientAttachments,
          skillPrompt: activeSkill?.systemPrompt,
          skillName: activeSkill?.name,
        }),
      });

      if(!response.ok)throw Error((await response.json()).error||'Error HTTP');
      let data:any;
      if(generationMode==='normal') data=await response.json();
      else {
        const reader=response.body!.getReader(), decoder=new TextDecoder();
        let pending='', accumulated='', last=0;
        const consume=(line:string)=>{if(!line.trim())return;const event=JSON.parse(line);if(event.delta){accumulated+=event.delta;if(Date.now()-last>=200){last=Date.now();setPreview(accumulated);}}if(event.result)data=event.result;};
        try {while(true){const {done,value}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});const lines=pending.split('\n');pending=lines.pop()!;lines.forEach(consume);}pending+=decoder.decode();consume(pending);}finally{await reader.cancel().catch(()=>{});}
      }
      if(!data)throw Error('Respuesta incompleta');
      if (!response.ok || data.success === false) {
        throw new Error(data.error || 'Error de comunicación al comunicarse con el modelo.');
      }

      const model = AI_MODELS.find((m) => m.id === modelId);

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.content || 'Sin respuesta.',
        modelId,
        modelName: model?.name || modelId,
        timestamp: Date.now(),
        latencyMs: data.latencyMs,
        tokensEstimate: data.tokensEstimate,
        localEngine: data.localEngine,
        provenance: data.provenance,
        thinking: data.thinking,
        selectedForExport: true, // auto-select for easy export
        skillId: activeSkill?.id,
        skillName: activeSkill?.name,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error: any) {
      if(error.name==='AbortError'){setMessages(prev=>[...prev,{id:'cancel-'+Date.now(),role:'assistant',content:'Generación cancelada.',modelId,timestamp:Date.now()}]);return;}
      console.error('Error sending message:', error);
      const model = AI_MODELS.find((m) => m.id === modelId);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Error (${model?.name || modelId}): ${error?.message || 'Hubo un error de conexión al comunicarse con el modelo.'}`,
        modelId,
        modelName: model?.name || modelId,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setPreview('');
      abortRef.current=null;
      setIsGenerating(false);
    }
  };

  // Branch / Regenerate a turn with another model
  const handleRegenerateWithModel = async (messageId: string, targetModelId: string) => {
    const msgIndex = messages.findIndex((m) => m.id === messageId);
    if (msgIndex === -1 || abortRef.current || isGenerating) return;

    // Find the user prompt preceding this message
    let precedingPrompt = '';
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        precedingPrompt = messages[i].content;
        break;
      }
    }

    if (!precedingPrompt) return;

    setIsGenerating(true);
    handleSetActiveModelId(targetModelId);
    const controller=new AbortController();abortRef.current=controller;

    try {
      const history = messages.slice(0, msgIndex).map((m) => ({
        role: m.role,
        content: m.content,
        modelId: m.modelId,
      }));

      const targetModel = AI_MODELS.find((m) => m.id === targetModelId);
      const prevMessage = messages[msgIndex];
      const prevModel = AI_MODELS.find((m) => m.id === prevMessage?.modelId);
      const prevModelName = prevModel?.name || prevMessage?.modelName || 'el modelo anterior';

      const response = await fetch('/api/chat', {
        signal:controller.signal,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: targetModelId,
          prompt: precedingPrompt,
          history,
          continuationNote: `Tomando como eje central la solicitud original del usuario ("${precedingPrompt.slice(0, 160)}..."), evalúa críticamente la respuesta previa de ${prevModelName} (identificando aciertos, limitaciones o áreas de mejora) y genera una respuesta optimizada, profunda y completa para satisfacer la consulta sin perder el contexto de la petición.`,
          clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Bogota',
          skillPrompt: activeSkill?.systemPrompt,
          skillName: activeSkill?.name,
        }),
      });

      const data = await response.json();
      if (!response.ok || data.success === false) {
        throw new Error(data.error || 'Error de comunicación al comunicarse con el modelo.');
      }

      const newAssistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: data.content || 'Sin respuesta.',
        modelId: targetModelId,
        modelName: targetModel?.name || targetModelId,
        timestamp: Date.now(),
        latencyMs: data.latencyMs,
        tokensEstimate: data.tokensEstimate,
        localEngine: data.localEngine,
        provenance: data.provenance,
        thinking: data.thinking,
        selectedForExport: true,
        skillId: activeSkill?.id,
        skillName: activeSkill?.name,
      };

      setMessages((prev) => [...prev, newAssistantMsg]);
    } catch (error: any) {
      if(error.name==='AbortError')return;
      console.error('Error regenerating with model:', error);
      const targetModel = AI_MODELS.find((m) => m.id === targetModelId);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Error (${targetModel?.name || targetModelId}): ${error?.message || 'Error de conexión al procesar la solicitud con el modelo.'}`,
        modelId: targetModelId,
        modelName: targetModel?.name || targetModelId,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      abortRef.current=null;
      setIsGenerating(false);
    }
  };

  // Toggle selection for export (ensuring user query stays paired with response)
  const handleToggleSelectMessage = (id: string) => {
    setMessages((prev) => {
      const targetIndex = prev.findIndex((m) => m.id === id);
      if (targetIndex === -1) return prev;
      const willSelect = !prev[targetIndex].selectedForExport;

      return prev.map((m, idx) => {
        if (m.id === id) {
          return { ...m, selectedForExport: willSelect };
        }
        // If selecting an assistant answer, also select the user consultation that prompted it
        if (willSelect && prev[targetIndex].role === 'assistant' && idx === targetIndex - 1 && m.role === 'user') {
          return { ...m, selectedForExport: true };
        }
        return m;
      });
    });
  };

  // Select / Deselect all
  const handleSelectAll = (select: boolean) => {
    setMessages((prev) => prev.map((m) => ({ ...m, selectedForExport: select })));
  };

  // Delete individual consultation or response from memory
  const handleDeleteMessage = (id: string) => {
    setMessages((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const target = prev[idx];
      // If user deletes their query, also delete the subsequent model response
      if (target.role === 'user' && idx + 1 < prev.length && prev[idx + 1].role === 'assistant') {
        return prev.filter((_, i) => i !== idx && i !== idx + 1);
      }
      return prev.filter((m) => m.id !== id);
    });
  };

  // Delete all selected messages in bulk to free memory
  const handleDeleteSelected = () => {
    setMessages((prev) => prev.filter((m) => !m.selectedForExport));
  };

  // Clear thread completely to free all memory
  const handleClearThread = () => {
    setMessages([]);
  };

  // Transfer from Arena to Chat
  const handleContinueInChat = (prompt: string, modelId: string, responseContent: string) => {
    const targetModel = AI_MODELS.find((m) => m.id === modelId);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: Date.now(),
      selectedForExport: true,
    };

    const assistantMsg: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: responseContent,
      modelId,
      modelName: targetModel?.name || modelId,
      timestamp: Date.now(),
      selectedForExport: true,
      isWinner: true,
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    handleSetActiveModelId(modelId);
    setActiveTab('chat');
  };

  // Transfer from Workflow to Chat
  const handleTransferToChat = (content: string, modelId: string) => {
    const targetModel = AI_MODELS.find((m) => m.id === modelId);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: 'Resultado del flujo encadenado de modelos:',
      timestamp: Date.now(),
      selectedForExport: true,
    };
    const assistantMsg: ChatMessage = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content,
      modelId,
      modelName: targetModel?.name || modelId,
      timestamp: Date.now(),
      selectedForExport: true,
    };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    handleSetActiveModelId(modelId);
    setActiveTab('chat');
  };

  // Add arbitrary message(s) to export list (including consultation prompt)
  const handleAddMessageToExport = (msgOrMsgs: ChatMessage | ChatMessage[]) => {
    const msgsToAdd = Array.isArray(msgOrMsgs) ? msgOrMsgs : [msgOrMsgs];
    setMessages((prev) => {
      let updated = [...prev];
      for (const msg of msgsToAdd) {
        const existingIdx = updated.findIndex(
          (m) => m.id === msg.id || (m.role === 'user' && m.content === msg.content)
        );
        if (existingIdx !== -1) {
          updated[existingIdx] = { ...updated[existingIdx], selectedForExport: true };
        } else {
          updated.push({ ...msg, selectedForExport: true });
        }
      }
      return updated;
    });
    setIsExportModalOpen(true);
  };

  const handleSelectPromptForUse = (
    promptText: string,
    targetMode: 'chat' | 'arena' | 'workflows' = 'chat',
    targetModelId?: string
  ) => {
    setActiveTab(targetMode);
    if (targetModelId) {
      handleSetActiveModelId(targetModelId);
    }
    setPendingPrompt({ text: promptText, mode: targetMode, targetModelId });
  };

  const selectedExportCount = messages.filter((m) => m.selectedForExport).length;

  return (
    <div className="h-dvh flex flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={tab=>{setRagExport(null);setActiveTab(tab)}}
        selectedExportCount={selectedExportCount}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        savedPromptsCount={savedPrompts.length}
        onOpenSavedPromptsModal={() => {
          setSavedPromptsDraft(undefined);
          setIsSavedPromptsModalOpen(true);
        }}
        onOpenDocModal={() => setIsDocModalOpen(true)}
        activeSkillName={activeSkill?.name}
      />

      {activeTab !== 'chat' && <><LocalSettings onSave={(model,mode)=>{handleSetActiveModelId(model);setGenerationMode(mode);}} />
      {isGenerating && <div className="flex items-center gap-3 p-2"><span>Procesando · {elapsed} s</span><button className="bg-red-800 p-2" onClick={()=>abortRef.current?.abort()} disabled={!abortRef.current}>Detener generación del chat</button></div>}</>}
      {/* Main View Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeTab === 'tools' && <LocalTools/>}
        {activeTab === 'rag' && <RagLibrary onExport={text=>{setRagExport(text);setActiveTab('documents')}}/>}
        {activeTab === 'documents' && <DocumentStudio initial={ragExport??messages.filter(m=>m.role==='assistant'&&m.selectedForExport).map(m=>m.content).join('\n\n')}/>}
        {activeTab === 'chat' && (
          <UnifiedChat
            topControls={<> <LocalSettings onSave={(model,mode)=>{handleSetActiveModelId(model);setGenerationMode(mode);}} />
      {isGenerating && <div className="flex items-center gap-3 p-2"><span>Procesando · {elapsed} s</span><button className="bg-red-800 p-2" onClick={()=>abortRef.current?.abort()} disabled={!abortRef.current}>Detener generación del chat</button></div>} </>}
            messages={messages}
            streamPreview={preview}
            onSendMessage={handleSendMessage}
            onRegenerateWithModel={handleRegenerateWithModel}
            onToggleSelectMessage={handleToggleSelectMessage}
            onDeleteMessage={handleDeleteMessage}
            onDeleteSelected={handleDeleteSelected}
            onClearThread={handleClearThread}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onAddMessageToExport={handleAddMessageToExport}
            onOpenSavedPromptsModal={(draft?: string) => {
              setSavedPromptsDraft(draft);
              setIsSavedPromptsModalOpen(true);
            }}
            pendingPromptText={pendingPrompt?.mode === 'chat' || !pendingPrompt?.mode ? pendingPrompt?.text : null}
            onClearPendingPrompt={() => setPendingPrompt(null)}
            isGenerating={isGenerating}
            activeModelId={activeModelId}
            setActiveModelId={handleSetActiveModelId}
            allSkills={allSkills}
            activeSkillId={activeSkillId}
            onSelectActiveSkill={setActiveSkillId}
            onOpenSkillsHub={() => setActiveTab('skills')}
          />
        )}

        {/* Ring view - kept mounted to preserve last query and results */}
        <div className={`flex-1 flex flex-col overflow-hidden ${activeTab === 'arena' ? '' : 'hidden'}`}>
          <ComparisonArena
            onContinueInChat={handleContinueInChat}
            onAddMessageToExport={handleAddMessageToExport}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            selectedExportCount={selectedExportCount}
            onOpenSavedPromptsModal={() => setIsSavedPromptsModalOpen(true)}
            pendingPromptText={pendingPrompt?.mode === 'arena' ? pendingPrompt?.text : null}
            onClearPendingPrompt={() => setPendingPrompt(null)}
            allSkills={allSkills}
            activeSkillId={activeSkillId}
            onSelectActiveSkill={setActiveSkillId}
            onOpenSkillsHub={() => setActiveTab('skills')}
          />
        </div>

        {/* Tribunal de Consenso Dedicated Tab View */}
        {activeTab === 'consensus' && (
          <ConsensusView
            onNavigateToChat={(prompt, note) => {
              setActiveTab('chat');
              handleSendMessage(prompt, activeModelId, note);
            }}
            onAddMessageToExport={handleAddMessageToExport}
            chatMessages={messages}
          />
        )}

        {activeTab === 'skills' && (
          <div className="flex-1 overflow-y-auto">
            <SkillsHub
              allSkills={allSkills}
              activeSkillId={activeSkillId}
              onSelectActiveSkill={setActiveSkillId}
              onAddCustomSkill={addCustomSkill}
              onUpdateCustomSkill={updateCustomSkill}
              onDeleteCustomSkill={deleteCustomSkill}
              onDuplicateSkill={duplicateSkill}
              onExportJson={exportSkillsJson}
              onImportJson={importSkillsJson}
              onNavigateToChat={(prompt) => {
                setActiveTab('chat');
                if (prompt) {
                  setPendingPrompt({ text: prompt, mode: 'chat' });
                }
              }}
              onNavigateToArena={(prompt) => {
                setActiveTab('arena');
                if (prompt) {
                  setPendingPrompt({ text: prompt, mode: 'arena' });
                }
              }}
            />
          </div>
        )}

        {activeTab === 'workflows' && (
          <WorkflowStudio
            onTransferToChat={handleTransferToChat}
            onAddMessageToExport={handleAddMessageToExport}
            onOpenExportModal={() => setIsExportModalOpen(true)}
            onOpenSavedPromptsModal={() => setIsSavedPromptsModalOpen(true)}
            pendingPromptText={pendingPrompt?.mode === 'workflows' ? pendingPrompt?.text : null}
            onClearPendingPrompt={() => setPendingPrompt(null)}
          />
        )}

        {activeTab === 'catalog' && (
          <ModelCatalog
            onStartChatWithModel={(modelId) => {
              handleSetActiveModelId(modelId);
              setActiveTab('chat');
            }}
            onCompareWithModel={(modelId) => {
              setActiveTab('arena');
            }}
          />
        )}
      </main>

      {/* Export Modal Drawer */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        messages={messages}
        onToggleSelectMessage={handleToggleSelectMessage}
        onSelectAll={handleSelectAll}
        onDeleteMessage={handleDeleteMessage}
        onDeleteSelected={handleDeleteSelected}
      />

      {/* Saved Prompts Library Modal */}
      <SavedPromptsModal
        isOpen={isSavedPromptsModalOpen}
        onClose={() => {
          setIsSavedPromptsModalOpen(false);
          setSavedPromptsDraft(undefined);
        }}
        onSelectPromptForUse={handleSelectPromptForUse}
        initialDraft={savedPromptsDraft}
      />

      {/* Interactive Documentation & User Guide Modal */}
      <DocumentationModal
        isOpen={isDocModalOpen}
        onClose={() => setIsDocModalOpen(false)}
      />
    </div>
  );
}
