import React, { useState } from 'react';
import { Search, Sparkles, MessageSquare, SplitSquareVertical, ArrowRight, CheckCircle2, Globe, Cpu, Zap, Layers } from 'lucide-react';
import { AI_MODELS, placeholder } from '../data/models';
import { AIModel } from '../types/models';
import { getModelIconComponent } from './ModelBadge';

interface ModelCatalogProps {
  onStartChatWithModel: (modelId: string) => void;
  onCompareWithModel: (modelId: string) => void;
}

export const ModelCatalog: React.FC<ModelCatalogProps> = ({
  onStartChatWithModel,
  onCompareWithModel,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'multilingual' | 'reasoning' | 'global' | 'creative' | 'code' | 'visual_audio' | 'open_weights'>('all');
  const [selectedModalModel, setSelectedModalModel] = useState<AIModel | null>(null);

  const filterCategories = [
    { id: 'all', label: `Todos los Modelos (${AI_MODELS.length})` },
    { id: 'visual_audio', label: 'Visual & Audio (Midjourney, Flux, SD3, Whisper)' },
    { id: 'open_weights', label: 'Pesos Abiertos (Llama, DeepSeek, Mistral)' },
    { id: 'global', label: 'Gigantes Globales' },
    { id: 'multilingual', label: 'Pioneros Multilingües & Asiáticos' },
    { id: 'reasoning', label: 'Razonamiento Profundo' },
    { id: 'code', label: 'Programación & Lógica' },
    { id: 'creative', label: 'Creatividad & Narrativa' },
  ];

  const filteredModels = AI_MODELS.filter((model) => {
    // Search filter
    const q = search.toLowerCase();
    const matchesSearch =
      model.name.toLowerCase().includes(q) ||
      model.provider.toLowerCase().includes(q) ||
      model.tagline.toLowerCase().includes(q) ||
      model.description.toLowerCase().includes(q) ||
      model.linguisticStrengths.some((l) => l.toLowerCase().includes(q));

    if (!matchesSearch) return false;

    if (categoryFilter === 'visual_audio') {
      return ['midjourney', 'flux', 'stablediffusion', 'whisper'].includes(model.id);
    }
    if (categoryFilter === 'open_weights') {
      return ['llama', 'deepseek', 'mistral', 'qwen', 'yi', 'stablediffusion', 'flux'].includes(model.id);
    }
    if (categoryFilter === 'global') {
      return ['claude', 'gpt', 'gemini', 'grok', 'llama'].includes(model.id);
    }
    if (categoryFilter === 'multilingual') {
      return ['qwen', 'kimi', 'ernie', 'glm', 'yi', 'minimax', 'mimo', 'seed', 'step', 'zai', 'whisper'].includes(model.id);
    }
    if (categoryFilter === 'reasoning') {
      return ['deepseek', 'claude', 'kimi', 'step', 'glm', 'gemini', 'llama'].includes(model.id);
    }
    if (categoryFilter === 'code') {
      return ['claude', 'deepseek', 'mistral', 'gemini', 'gpt', 'llama'].includes(model.id);
    }
    if (categoryFilter === 'creative') {
      return ['midjourney', 'flux', 'stablediffusion', 'seed', 'minimax', 'grok', 'gpt', 'claude'].includes(model.id);
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Hero Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100 tracking-tight flex items-center gap-3">
              <span>Matriz Unificada de 21 Modelos de IA</span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30">
                21 Motores
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-2 max-w-3xl">
              Explora los modelos locales detectados en Ollama. Las capacidades dependen del modelo instalado.
            </p>
          </div>
        </div>

        {/* Filter controls */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mt-6">
          {/* Category buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 p-1 bg-slate-900/80 rounded-xl border border-slate-800">
            {filterCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id as any)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative min-w-[280px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por modelo, idioma, capacidad..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Grid of 16 Models */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredModels.map((model) => {
          const Icon = getModelIconComponent(model.avatarIcon);

          return (
            <div
              key={model.id}
              className="group relative flex flex-col justify-between p-5 rounded-2xl bg-slate-900/70 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900 transition-all shadow-sm hover:shadow-md"
            >
              <div>
                {/* Header with icon and provider */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm"
                      style={{ backgroundColor: model.accentColor }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-100 text-sm group-hover:text-indigo-300 transition-colors">
                        {model.name}
                      </h3>
                      <p className="text-xs text-slate-400">{model.provider}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 bg-slate-950/60 px-2 py-0.5 rounded border border-slate-800">
                    {model.origin.split(',')[0]}
                  </span>
                </div>

                {/* Tagline */}
                <p className="text-xs text-slate-300 font-medium mb-3 line-clamp-2">
                  {model.tagline}
                </p>

                {/* Metrics / Capabilities */}
                <div className="space-y-1.5 py-2.5 border-y border-slate-800/80 text-[11px]">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3 h-3 text-slate-500" /> Ventana de Contexto:
                    </span>
                    <span className="font-mono text-slate-200 font-semibold">{model.contextWindow}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Cpu className="w-3 h-3 text-slate-500" /> Nivel de Razonamiento:
                    </span>
                    <span className={`font-semibold ${model.reasoningRating === 'Extremo' ? 'text-indigo-400' : 'text-slate-300'}`}>
                      {model.reasoningRating}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-slate-500" /> Velocidad:
                    </span>
                    <span className="font-semibold text-emerald-400">{model.speedRating}</span>
                  </div>
                </div>

                {/* Linguistic Strengths */}
                <div className="mt-3">
                  <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
                    <Globe className="w-3 h-3 text-indigo-400" /> Especialidades Lingüísticas:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {model.linguisticStrengths.slice(0, 3).map((lang, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-800/90 text-slate-300 border border-slate-750"
                      >
                        {lang}
                      </span>
                    ))}
                    {model.linguisticStrengths.length > 3 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded text-slate-500">
                        +{model.linguisticStrengths.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 pt-4 mt-4 border-t border-slate-800/80">
                <button
                  type="button"
                  onClick={() => onStartChatWithModel(model.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Iniciar Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCompareWithModel(model.id)}
                  title="Añadir al Ring de Comparación"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                >
                  <SplitSquareVertical className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedModalModel(model)}
                  title="Ver ficha técnica completa"
                  className="p-2 rounded-xl bg-slate-800/50 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Model Detail Modal */}
      {selectedModalModel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-lg shadow-md"
                  style={{ backgroundColor: selectedModalModel.accentColor }}
                >
                  {React.createElement(getModelIconComponent(selectedModalModel.avatarIcon), { className: 'w-6 h-6' })}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-100">{selectedModalModel.name}</h2>
                  <p className="text-xs text-slate-400">
                    {selectedModalModel.provider} · {selectedModalModel.origin}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedModalModel(null)}
                className="text-slate-400 hover:text-white text-sm p-1 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-300 mb-5 leading-relaxed">
              {selectedModalModel.description}
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-slate-950/80 rounded-xl border border-slate-800/80 mb-5 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Contexto</span>
                <span className="font-semibold text-slate-200">{selectedModalModel.contextWindow}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Razonamiento</span>
                <span className="font-semibold text-indigo-400">{selectedModalModel.reasoningRating}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Velocidad</span>
                <span className="font-semibold text-emerald-400">{selectedModalModel.speedRating}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">CoT / Thinking</span>
                <span className="font-semibold text-slate-200">
                  {selectedModalModel.supportsThinking ? 'Soportado (<think>)' : 'Directo'}
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-1.5">Fortalezas Lingüísticas & Dialectos</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedModalModel.linguisticStrengths.map((lang, i) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-200 border border-slate-700/60">
                      {lang}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-1.5">Casos de Uso Primarios</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedModalModel.primaryUseCases.map((useCase, i) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-indigo-950/50 text-indigo-300 border border-indigo-800/40">
                      {useCase}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedModalModel(null)}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  onCompareWithModel(selectedModalModel.id);
                  setSelectedModalModel(null);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Abrir en Ring
              </button>
              <button
                type="button"
                onClick={() => {
                  onStartChatWithModel(selectedModalModel.id);
                  setSelectedModalModel(null);
                }}
                className="px-5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md"
              >
                Abrir en Chat Unificado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
