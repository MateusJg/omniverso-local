import React from 'react';
import {
  MessageSquare,
  SplitSquareVertical,
  Workflow,
  LayoutGrid,
  FileDown,
  Layers,
  Sparkles,
  Bookmark,
  Zap,
  BookOpen,
  Scale
} from 'lucide-react';

export type ActiveTab = 'chat' | 'arena' | 'consensus' | 'skills' | 'workflows' | 'catalog' | 'tools' | 'rag' | 'documents';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  selectedExportCount: number;
  onOpenExportModal: () => void;
  savedPromptsCount: number;
  onOpenSavedPromptsModal: () => void;
  onOpenDocModal?: () => void;
  activeSkillName?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  selectedExportCount,
  onOpenExportModal,
  savedPromptsCount,
  onOpenSavedPromptsModal,
  onOpenDocModal,
  activeSkillName,
}) => {
  const tabs = [
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'arena', label: 'Ring', icon: SplitSquareVertical },
    { id: 'consensus', label: 'Tribunal', icon: Scale },
    { id: 'skills', label: 'Skills', icon: Zap, badge: activeSkillName },
    { id: 'workflows', label: 'Flujos', icon: Workflow },
    { id: 'rag', label: 'Biblioteca', icon: BookOpen },
    { id: 'documents', label: 'Documentos', icon: FileDown },
    { id: 'tools', label: 'Herramientas', icon: Zap },
    { id: 'catalog', label: 'Matrix', icon: LayoutGrid },
  ];

  return (
    <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center text-white shadow-md">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-slate-100 text-sm tracking-tight block">
              OmniVerso
            </span>
            <p className="text-[11px] text-slate-400 block font-medium">
              Multimodelos · V3.4.1
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 p-1 bg-slate-900/90 border border-slate-800 rounded-xl overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as ActiveTab)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${tab.badge ? 'text-amber-400' : ''}`} />
                <span className="inline">{tab.label}</span>
                {tab.badge && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" title={`Skill activo: ${tab.badge}`} />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Access Actions */}
        <div className="flex items-center gap-2">
          {/* Saved Prompts Library Button */}
          <button
            type="button"
            onClick={onOpenSavedPromptsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-all shadow-sm"
            title="Abrir Biblioteca de Prompts"
          >
            <Bookmark className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Biblioteca de Prompts</span>
            <span className="hidden md:inline-flex px-1.5 py-0.2 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-mono border border-indigo-500/30">
              {savedPromptsCount}
            </span>
          </button>

          {/* Global Export Button */}
          <button
            type="button"
            onClick={onOpenExportModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              selectedExportCount > 0
                ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 hover:bg-indigo-600/50 shadow-sm'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <FileDown className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Exportar</span>
            {selectedExportCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-indigo-500 text-white text-[10px] font-bold flex items-center justify-center">
                {selectedExportCount}
              </span>
            )}
          </button>

          {/* Documentation / Manual Button (placed last on the right, after Exportar) */}
          {onOpenDocModal && (
            <button
              type="button"
              onClick={onOpenDocModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600/10 border border-indigo-500/30 text-indigo-300 hover:text-white hover:bg-indigo-600/30 hover:border-indigo-500/50 transition-all shadow-sm"
              title="Abrir Manual / Guía de Utilidades"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Manual/Guía</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
