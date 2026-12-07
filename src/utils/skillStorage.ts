import { useState, useEffect } from 'react';
import { AISkill } from '../types/skills';
import { BUILT_IN_SKILLS } from '../data/skills';

const STORAGE_KEY_CUSTOM_SKILLS = 'omnimatrix_custom_skills_v1';
const STORAGE_KEY_ACTIVE_SKILL = 'omnimatrix_active_skill_v1';

export function useSkills() {
  const [customSkills, setCustomSkills] = useState<AISkill[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOM_SKILLS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading custom skills from localStorage', e);
    }
    return [];
  });

  const [activeSkillId, setActiveSkillId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_ACTIVE_SKILL);
    } catch {
      return null;
    }
  });

  // Save custom skills to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_SKILLS, JSON.stringify(customSkills));
    } catch (e) {
      console.error('Error saving custom skills to localStorage', e);
    }
  }, [customSkills]);

  // Save active skill id to localStorage
  useEffect(() => {
    try {
      if (activeSkillId) {
        localStorage.setItem(STORAGE_KEY_ACTIVE_SKILL, activeSkillId);
      } else {
        localStorage.removeItem(STORAGE_KEY_ACTIVE_SKILL);
      }
    } catch (e) {
      console.error('Error saving active skill id to localStorage', e);
    }
  }, [activeSkillId]);

  const allSkills: AISkill[] = [...BUILT_IN_SKILLS, ...customSkills];

  const activeSkill = allSkills.find((s) => s.id === activeSkillId) || null;

  const addCustomSkill = (skillData: Omit<AISkill, 'id' | 'isBuiltIn' | 'createdAt'>) => {
    const newSkill: AISkill = {
      ...skillData,
      id: `custom-skill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isBuiltIn: false,
      createdAt: Date.now(),
    };
    setCustomSkills((prev) => [newSkill, ...prev]);
    return newSkill;
  };

  const updateCustomSkill = (id: string, updates: Partial<AISkill>) => {
    setCustomSkills((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const deleteCustomSkill = (id: string) => {
    setCustomSkills((prev) => prev.filter((s) => s.id !== id));
    if (activeSkillId === id) {
      setActiveSkillId(null);
    }
  };

  const duplicateSkill = (skill: AISkill) => {
    const duplicated: AISkill = {
      ...skill,
      id: `custom-skill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${skill.name} (Copia)`,
      isBuiltIn: false,
      createdAt: Date.now(),
    };
    setCustomSkills((prev) => [duplicated, ...prev]);
    return duplicated;
  };

  const exportSkillsJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(customSkills, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `skills-personalizados-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const importSkillsJson = (jsonString: string): { success: boolean; count: number; error?: string } => {
    try {
      const parsed = JSON.parse(jsonString);
      if (!Array.isArray(parsed)) {
        return { success: false, count: 0, error: 'El archivo JSON debe contener un arreglo de skills.' };
      }
      const validSkills: AISkill[] = parsed.filter(
        (item) => item.name && item.systemPrompt
      ).map((item) => ({
        ...item,
        id: `custom-skill-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        isBuiltIn: false,
        createdAt: Date.now(),
      }));

      if (validSkills.length === 0) {
        return { success: false, count: 0, error: 'No se encontraron skills válidos en el archivo.' };
      }

      setCustomSkills((prev) => [...validSkills, ...prev]);
      return { success: true, count: validSkills.length };
    } catch (e: any) {
      return { success: false, count: 0, error: e?.message || 'Error al procesar el archivo JSON.' };
    }
  };

  return {
    allSkills,
    builtInSkills: BUILT_IN_SKILLS,
    customSkills,
    activeSkill,
    activeSkillId,
    setActiveSkillId,
    addCustomSkill,
    updateCustomSkill,
    deleteCustomSkill,
    duplicateSkill,
    exportSkillsJson,
    importSkillsJson,
  };
}
