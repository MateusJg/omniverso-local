import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  ChevronDown,
  Check,
  Plus,
  Sparkles,
  X,
  Code,
  Brain,
  LineChart,
  ShieldCheck,
  Briefcase,
  FileText,
  Database,
  FolderArchive
} from 'lucide-react';
import { AISkill } from '../types/skills';

interface SkillSelectorProps {
  allSkills: AISkill[];
  activeSkillId: string | null;
  onSelectSkill: (skillId: string | null) => void;
  onOpenSkillsHub?: () => void;
  compact?: boolean;
}

export const SkillSelector: React.FC<SkillSelectorProps> = ({
  allSkills,
  activeSkillId,
  onSelectSkill,
  onOpenSkillsHub,
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const activeSkill = allSkills.find((s) => s.id === activeSkillId);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Code':
        return <Code className="w-3.5 h-3.5 text-indigo-400" />;
      case 'Brain':
        return <Brain className="w-3.5 h-3.5 text-purple-400" />;
      case 'LineChart':
        return <LineChart className="w-3.5 h-3.5 text-emerald-400" />;
      case 'ShieldCheck':
        return <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />;
      case 'Briefcase':
        return <Briefcase className="w-3.5 h-3.5 text-amber-400" />;
      case 'FileText':
        return <FileText className="w-3.5 h-3.5 text-pink-400" />;
      case 'Database':
        return <Database className="w-3.5 h-3.5 text-cyan-400" />;
      case 'FolderArchive':
        return <FolderArchive className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-indigo-400" />;
    }
  };

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
          activeSkill
            ? 'bg-indigo-950/70 border-indigo-500/50 text-indigo-200 hover:bg-indigo-900/60 shadow-xs'
            : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-750 hover:text-white'
        }`}
        title="Seleccionar habilidad especializada (Skill) para guiar al modelo"
      >
        <Zap className={`w-3.5 h-3.5 ${activeSkill ? 'text-amber-400 fill-amber-400/20' : 'text-slate-400'}`} />
        <span className="truncate max-w-[150px] sm:max-w-[200px]">
          {activeSkill ? activeSkill.name : 'Skill: Ninguno'}
        </span>
        <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-80 max-h-96 overflow-y-auto rounded-2xl bg-slate-900 border border-slate-750 shadow-2xl z-40 p-2 space-y-1 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-800 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-indigo-400" />
              <span>Habilidad Especializada</span>
            </span>
            {onOpenSkillsHub && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenSkillsHub();
                }}
                className="text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Ver todas →
              </button>
            )}
          </div>

          {/* Option: None / Standard */}
          <button
            type="button"
            onClick={() => {
              onSelectSkill(null);
              setIsOpen(false);
            }}
            className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition-colors ${
              !activeSkillId
                ? 'bg-slate-800 text-white font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center text-slate-400 text-xs">
                ⚡
              </span>
              <div className="text-left">
                <span className="block font-medium">Personalidad Estándar</span>
                <span className="block text-[10px] text-slate-500">Sin reglas o restricciones adicionales</span>
              </div>
            </div>
            {!activeSkillId && <Check className="w-3.5 h-3.5 text-indigo-400" />}
          </button>

          {/* List of Skills */}
          <div className="pt-1 space-y-1">
            {allSkills.map((skill) => {
              const isSelected = skill.id === activeSkillId;

              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    onSelectSkill(skill.id);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition-colors ${
                    isSelected
                      ? 'bg-indigo-950/80 border border-indigo-500/40 text-white font-medium'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden text-left">
                    <div className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700/60 flex items-center justify-center shrink-0">
                      {getCategoryIcon(skill.iconName)}
                    </div>
                    <div className="overflow-hidden">
                      <span className="block font-medium truncate">{skill.name}</span>
                      <span className="block text-[10px] text-slate-400 truncate">
                        {skill.shortDescription}
                      </span>
                    </div>
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0 ml-1.5" />}
                </button>
              );
            })}
          </div>

          {onOpenSkillsHub && (
            <div className="pt-2 border-t border-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenSkillsHub();
                }}
                className="w-full py-1.5 px-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 text-indigo-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Explorar o Crear Skills</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
