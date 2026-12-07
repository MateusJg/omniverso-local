import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check, Sparkles } from 'lucide-react';
import { AIModel } from '../types/models';
import { AI_MODELS, placeholder } from '../data/models';
import { getModelIconComponent } from './ModelBadge';

interface ModelSelectorProps {
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  className?: string;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectedModelId,
  onSelectModel,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentModel = AI_MODELS.find((m) => m.id === selectedModelId) || AI_MODELS[0] || placeholder;
  const CurrentIcon = getModelIconComponent(currentModel.avatarIcon);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredModels = AI_MODELS.filter((m) => {
    const query = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(query) ||
      m.provider.toLowerCase().includes(query) ||
      m.tagline.toLowerCase().includes(query) ||
      m.linguisticStrengths.some((l) => l.toLowerCase().includes(query)) ||
      m.badge.toLowerCase().includes(query)
    );
  });

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 hover:border-slate-600 text-slate-200 hover:text-white transition-all shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        <div
          className="w-5 h-5 rounded-md flex items-center justify-center text-white"
          style={{ backgroundColor: currentModel.accentColor }}
        >
          <CurrentIcon className="w-3 h-3" />
        </div>
        <div className="text-left">
          <div className="text-xs font-semibold flex items-center gap-1.5">
            <span>{currentModel.name}</span>
            <span className="text-[10px] text-slate-400 font-normal">({currentModel.provider})</span>
          </div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
      </button>

      {isOpen && (
        <div className="absolute z-50 left-0 bottom-full mb-2 w-80 max-h-96 rounded-xl bg-slate-900/95 backdrop-blur-md border border-slate-750 shadow-2xl p-2 flex flex-col">
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar modelo o idioma (ej. Claude, Kimi, Chino)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              autoFocus
            />
          </div>

          <div className="overflow-y-auto max-h-72 space-y-1 pr-1">
            {filteredModels.map((model) => {
              const Icon = getModelIconComponent(model.avatarIcon);
              const isSelected = model.id === selectedModelId;

              return (
                <button
                  key={model.id}
                  type="button"
                  onClick={() => {
                    onSelectModel(model.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-start gap-2.5 p-2 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-indigo-600/20 border border-indigo-500/40 text-slate-100'
                      : 'hover:bg-slate-800/60 text-slate-300'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-white shrink-0 mt-0.5"
                    style={{ backgroundColor: model.accentColor }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold truncate text-slate-100">{model.name}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{model.tagline}</p>
                    <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                      <span>{model.provider}</span>
                      <span aria-hidden="true">·</span>
                      <span>{model.contextWindow}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-indigo-400/90">{model.badge}</span>
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredModels.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-500">
                No se encontraron modelos con "{search}"
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
