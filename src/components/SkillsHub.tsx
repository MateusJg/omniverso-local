import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  Code,
  Brain,
  LineChart,
  ShieldCheck,
  Briefcase,
  FileText,
  FolderArchive,
  Database,
  Check,
  Play,
  Copy,
  Trash2,
  Edit3,
  Download,
  Upload,
  ArrowRight,
  Zap,
  Info,
  Layers,
  ChevronDown,
  ChevronUp,
  X
} from 'lucide-react';
import { AISkill, SkillCategory } from '../types/skills';
import { SKILL_CATEGORIES } from '../data/skills';
import { AI_MODELS, placeholder } from '../data/models';

interface SkillsHubProps {
  allSkills: AISkill[];
  activeSkillId: string | null;
  onSelectActiveSkill: (skillId: string | null) => void;
  onAddCustomSkill: (skillData: Omit<AISkill, 'id' | 'isBuiltIn' | 'createdAt'>) => AISkill;
  onUpdateCustomSkill: (id: string, updates: Partial<AISkill>) => void;
  onDeleteCustomSkill: (id: string) => void;
  onDuplicateSkill: (skill: AISkill) => AISkill;
  onExportJson: () => void;
  onImportJson: (jsonString: string) => { success: boolean; count: number; error?: string };
  onNavigateToChat: (prompt?: string) => void;
  onNavigateToArena: (prompt?: string) => void;
}

export const SkillsHub: React.FC<SkillsHubProps> = ({
  allSkills,
  activeSkillId,
  onSelectActiveSkill,
  onAddCustomSkill,
  onUpdateCustomSkill,
  onDeleteCustomSkill,
  onDuplicateSkill,
  onExportJson,
  onImportJson,
  onNavigateToChat,
  onNavigateToArena,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedSkillId, setExpandedSkillId] = useState<string | null>(null);

  // Modal state for create / edit
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<AISkill | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState<SkillCategory>('development');
  const [formIconName, setFormIconName] = useState('Code');
  const [formAccentColor, setFormAccentColor] = useState('from-indigo-600 to-sky-600');
  const [formTags, setFormTags] = useState('');
  const [formSystemPrompt, setFormSystemPrompt] = useState('');
  const [formRecommendedModels, setFormRecommendedModels] = useState<string[]>(AI_MODELS.slice(0,3).map(m=>m.id));
  const [formSamplePrompts, setFormSamplePrompts] = useState('');

  // Import modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [importNotification, setImportNotification] = useState<{ success: boolean; msg: string } | null>(null);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Code':
        return <Code className="w-5 h-5 text-indigo-400" />;
      case 'Brain':
        return <Brain className="w-5 h-5 text-purple-400" />;
      case 'LineChart':
        return <LineChart className="w-5 h-5 text-emerald-400" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-5 h-5 text-rose-400" />;
      case 'Briefcase':
        return <Briefcase className="w-5 h-5 text-amber-400" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-pink-400" />;
      case 'Database':
        return <Database className="w-5 h-5 text-cyan-400" />;
      case 'FolderArchive':
        return <FolderArchive className="w-5 h-5 text-amber-400" />;
      default:
        return <Sparkles className="w-5 h-5 text-indigo-400" />;
    }
  };

  // Filter skills
  const filteredSkills = allSkills.filter((s) => {
    const matchesCategory =
      selectedCategory === 'all'
        ? true
        : selectedCategory === 'custom'
        ? !s.isBuiltIn
        : s.category === selectedCategory;

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      s.name.toLowerCase().includes(q) ||
      s.shortDescription.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q)) ||
      s.systemPrompt.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const activeSkill = allSkills.find((s) => s.id === activeSkillId);

  const openCreateModal = () => {
    setEditingSkill(null);
    setFormName('');
    setFormDescription('');
    setFormCategory('development');
    setFormIconName('Code');
    setFormAccentColor('from-indigo-600 to-sky-600');
    setFormTags('Clean Code, Modularidad, Calidad');
    setFormRecommendedModels(AI_MODELS.slice(0,3).map(m=>m.id));
    setFormSamplePrompts('Explica cómo implementar este requerimiento con máxima calidad.\nRefactoriza este módulo aplicando buenas prácticas.');
    setFormSystemPrompt(`[SKILL PERSONALIZADO]
Tus directivas principales:
1. Actúa como un experto en tu dominio con rigor técnico.
2. Explica cada concepto con claridad y divide las tareas complejas en pasos lógicos.
3. Si generas código o datos, valida los casos borde y utiliza formatos estructurados.`);
    setIsEditorModalOpen(true);
  };

  const openEditModal = (skill: AISkill) => {
    setEditingSkill(skill);
    setFormName(skill.name);
    setFormDescription(skill.shortDescription);
    setFormCategory(skill.category);
    setFormIconName(skill.iconName);
    setFormAccentColor(skill.accentColor);
    setFormTags(skill.tags.join(', '));
    setFormRecommendedModels(skill.recommendedModels || AI_MODELS.slice(0,3).map(m=>m.id));
    setFormSamplePrompts((skill.samplePrompts || []).join('\n'));
    setFormSystemPrompt(skill.systemPrompt);
    setIsEditorModalOpen(true);
  };

  const handleSaveSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSystemPrompt.trim()) return;

    const tagsArray = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const samplesArray = formSamplePrompts
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingSkill) {
      onUpdateCustomSkill(editingSkill.id, {
        name: formName.trim(),
        shortDescription: formDescription.trim(),
        category: formCategory,
        iconName: formIconName,
        accentColor: formAccentColor,
        tags: tagsArray,
        systemPrompt: formSystemPrompt.trim(),
        recommendedModels: formRecommendedModels,
        samplePrompts: samplesArray,
      });
    } else {
      const created = onAddCustomSkill({
        name: formName.trim(),
        shortDescription: formDescription.trim(),
        category: formCategory,
        iconName: formIconName,
        accentColor: formAccentColor,
        tags: tagsArray,
        systemPrompt: formSystemPrompt.trim(),
        recommendedModels: formRecommendedModels,
        samplePrompts: samplesArray,
        author: 'Personalizado',
      });
      onSelectActiveSkill(created.id);
    }

    setIsEditorModalOpen(false);
  };

  const handleImportSubmit = () => {
    if (!importJsonText.trim()) return;
    const res = onImportJson(importJsonText.trim());
    if (res.success) {
      setImportNotification({ success: true, msg: `¡Se importaron con éxito ${res.count} skill(s)!` });
      setTimeout(() => {
        setIsImportModalOpen(false);
        setImportNotification(null);
        setImportJsonText('');
      }, 1500);
    } else {
      setImportNotification({ success: false, msg: res.error || 'Error al importar archivo.' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in">
      {/* Banner / Header */}
      <div className="relative rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-750 shadow-xl overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
              <Zap className="w-3.5 h-3.5" />
              <span>Skills & Especializaciones Autónomas</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Módulo de Skills de IA
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Activa directivas especializadas, metodologías y restricciones que se inyectan en tiempo real en los modelos (Claude, GPT, Gemini, DeepSeek, etc.) tanto en el Chat Unificado como en la Comparación en Arena.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Nuevo Skill</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium transition-all"
              title="Exportar skills personalizados a archivo JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exportar JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white border border-slate-700 text-xs font-medium transition-all"
              title="Importar skills desde archivo JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Importar</span>
            </button>
          </div>
        </div>

        {/* Active Skill Indicator Bar */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400">Estado del Sistema:</span>
            {activeSkill ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-950/80 border border-indigo-500/50 text-xs text-indigo-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold text-white">{activeSkill.name}</span>
                <span className="text-indigo-400 font-mono text-[10px]">({activeSkill.tags[0]})</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400 italic">
                Ningún Skill activo (los modelos responden en su personalidad general nativa).
              </span>
            )}
          </div>

          {activeSkill && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateToChat()}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 text-xs border border-indigo-500/30 transition-colors"
              >
                <span>Usar en Chat</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectActiveSkill(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-slate-200 text-xs transition-colors"
              >
                Desactivar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-slate-800'
            }`}
          >
            Todos ({allSkills.length})
          </button>
          {SKILL_CATEGORIES.map((cat) => {
            const count =
              cat.id === 'custom'
                ? allSkills.filter((s) => !s.isBuiltIn).length
                : allSkills.filter((s) => s.category === cat.id).length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-850 border border-slate-800'
                }`}
              >
                <span>{cat.label}</span>
                <span className="text-[10px] opacity-70 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[260px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por nombre, tecnología o directiva..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Skills Grid */}
      {filteredSkills.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 rounded-3xl border border-slate-800 space-y-3">
          <Sparkles className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-semibold text-slate-300">No se encontraron skills</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No hay habilidades que coincidan con los filtros seleccionados. Intenta con otro término o crea un nuevo skill personalizado.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Skill Personalizado</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSkills.map((skill) => {
            const isActive = skill.id === activeSkillId;
            const isExpanded = expandedSkillId === skill.id;

            return (
              <div
                key={skill.id}
                className={`relative flex flex-col justify-between rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isActive
                    ? 'bg-slate-900/95 border-indigo-500 shadow-lg shadow-indigo-950/40 ring-1 ring-indigo-500/50'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900/90'
                }`}
              >
                {/* Active Corner Tag */}
                {isActive && (
                  <div className="absolute top-0 right-0 bg-indigo-600 text-white px-3 py-0.5 rounded-bl-xl text-[10px] font-bold tracking-wider uppercase flex items-center gap-1 shadow-sm">
                    <Check className="w-3 h-3" />
                    <span>Activo</span>
                  </div>
                )}

                <div className="p-5 space-y-4">
                  {/* Top line: Icon + Category + Origin */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/80 shadow-xs">
                        {getCategoryIcon(skill.iconName)}
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider block">
                          {SKILL_CATEGORIES.find((c) => c.id === skill.category)?.label || skill.category}
                        </span>
                        <h3 className="text-sm font-bold text-slate-100 leading-snug">
                          {skill.name}
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-300 leading-relaxed min-h-[38px]">
                    {skill.shortDescription}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {skill.tags.map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-2 py-0.5 rounded-md bg-slate-800/80 border border-slate-750 text-slate-400 text-[10px] font-mono"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  {/* Recommended Models */}
                  {skill.recommendedModels && skill.recommendedModels.length > 0 && (
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-1">
                      <span className="text-slate-500">Modelos recomendados:</span>
                      <div className="flex items-center gap-1">
                        {skill.recommendedModels.map((mId) => {
                          const m = AI_MODELS.find((mod) => mod.id === mId);
                          return (
                            <span
                              key={mId}
                              className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 font-medium border border-slate-700/60"
                            >
                              {m?.shortName || mId}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Expandable System Prompt Directives */}
                  <div className="pt-2 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setExpandedSkillId(isExpanded ? null : skill.id)}
                      className="w-full flex items-center justify-between text-[11px] text-slate-400 hover:text-indigo-300 transition-colors py-1"
                    >
                      <span className="flex items-center gap-1">
                        <Info className="w-3 h-3 text-indigo-400" />
                        <span>Ver directivas e instrucciones ({isExpanded ? 'ocultar' : 'desplegar'})</span>
                      </span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 p-3 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-slate-300 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-inner">
                        {skill.systemPrompt}
                      </div>
                    )}
                  </div>

                  {/* Quick sample prompt chips if expanded or present */}
                  {skill.samplePrompts && skill.samplePrompts.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] text-slate-500 font-medium block">
                        Consultas de ejemplo con este skill:
                      </span>
                      <div className="flex flex-col gap-1">
                        {skill.samplePrompts.slice(0, 2).map((sp, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => {
                              onSelectActiveSkill(skill.id);
                              onNavigateToChat(sp);
                            }}
                            className="text-left text-[11px] text-slate-400 hover:text-indigo-300 bg-slate-950/40 hover:bg-slate-950/80 border border-slate-800/70 rounded-lg p-1.5 transition-colors truncate"
                            title="Probar este prompt en el chat"
                          >
                            💡 "{sp}"
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Controls */}
                <div className="p-4 bg-slate-950/70 border-t border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {/* Duplicate button */}
                    <button
                      type="button"
                      onClick={() => onDuplicateSkill(skill)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                      title="Duplicar este skill para personalizarlo"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>

                    {/* Edit button (if custom) */}
                    {!skill.isBuiltIn && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(skill)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-slate-800 transition-colors"
                          title="Editar skill personalizado"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomSkill(skill.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Eliminar skill personalizado"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveSkill(isActive ? null : skill.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs'
                      }`}
                    >
                      {isActive ? 'Desactivar' : 'Activar Skill'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveSkill(skill.id);
                        onNavigateToChat(skill.samplePrompts?.[0] || '');
                      }}
                      className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-indigo-300 border border-slate-700 transition-colors"
                      title="Probar directamente en Chat Unificado"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create / Edit Custom Skill */}
      {isEditorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-slate-900 border border-slate-750 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 bg-slate-950/80 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">
                    {editingSkill ? 'Editar Skill Personalizado' : 'Crear Nuevo Skill'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Define la directiva e instrucciones que guiarán las respuestas de los modelos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditorModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSaveSkill} className="p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-300">Nombre del Skill *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Ej. Auditor de Seguridad Web"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-300">Categoría</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as SkillCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Descripción Corta *</label>
                <input
                  type="text"
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explica brevemente qué objetivo cumple este skill..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">Etiquetas (separadas por comas)</label>
                <input
                  type="text"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="Ej. OWASP, Pentest, JWT, Seguridad"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* System Prompt Directives */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-300">
                    Instrucciones del Sistema (System Prompt) *
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Se inyectará en la llamada al modelo
                  </span>
                </div>
                <textarea
                  rows={7}
                  required
                  value={formSystemPrompt}
                  onChange={(e) => setFormSystemPrompt(e.target.value)}
                  placeholder="[SKILL: Mi Nombre]&#10;Tus directivas inviolables:&#10;1. Responde aplicando...&#10;2. Estructura el código en..."
                  className="w-full p-3 font-mono rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 leading-relaxed text-xs resize-y"
                />
              </div>

              {/* Sample Prompts */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-300">
                  Prompts de Ejemplo (uno por línea)
                </label>
                <textarea
                  rows={3}
                  value={formSamplePrompts}
                  onChange={(e) => setFormSamplePrompts(e.target.value)}
                  placeholder="Audita este endpoint de autenticación.&#10;Identifica posibles fugas de memoria."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 text-xs"
                />
              </div>

              {/* Modal Footer */}
              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditorModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-md"
                >
                  {editingSkill ? 'Guardar Cambios' : 'Crear y Activar Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Import JSON */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-750 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Upload className="w-4 h-4 text-indigo-400" />
                <span>Importar Skills desde JSON</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Pega el contenido JSON de una exportación previa para restaurar o compartir tus habilidades especializadas.
            </p>

            <textarea
              rows={6}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="[ { &quot;name&quot;: &quot;Mi Skill&quot;, &quot;systemPrompt&quot;: &quot;...&quot; } ]"
              className="w-full p-3 font-mono text-xs rounded-xl bg-slate-950 border border-slate-800 text-slate-200 focus:outline-none focus:border-indigo-500"
            />

            {importNotification && (
              <div
                className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                  importNotification.success
                    ? 'bg-emerald-950/60 border border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-950/60 border border-rose-500/50 text-rose-300'
                }`}
              >
                <span>{importNotification.msg}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={!importJsonText.trim()}
                onClick={handleImportSubmit}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold"
              >
                Importar Skills
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
