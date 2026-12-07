import { useEffect, useState } from 'react';
import { SavedPrompt } from '../types/models';

const STORAGE_KEY = 'omnimatrix_saved_prompts';
const PROMPTS_UPDATED_EVENT = 'omnimatrix:prompts_updated';

// Curated seed prompts so the library is immediately useful
const SEED_PROMPTS: SavedPrompt[] = [
  {
    id: 'seed-1',
    title: 'Auditoría de Código y Refactor Limpio',
    prompt: `Actúa como un Arquitecto de Software Principal Senior especializado en TypeScript y diseño modular.
Analiza el siguiente fragmento de código bajo 4 dimensiones críticas:
1. Complejidad ciclomática y mantenibilidad
2. Posibles condiciones de carrera o fugas de memoria
3. Cumplimiento de principios SOLID
4. Propuesta de refactorización limpia con código de producción comentado.

Código a revisar:
`,
    originalInput: 'Revisar este código y mejorar su arquitectura',
    targetModelId: 'claude',
    goal: 'code',
    tone: 'Profesional y analítico',
    createdAt: Date.now() - 3600 * 1000 * 24 * 3,
    tags: ['Arquitectura', 'TypeScript', 'Clean Code'],
    explanation: 'Estructurado con técnicas de Role Prompting y Checklist de Evaluación de 4 pasos.',
  },
  {
    id: 'seed-2',
    title: 'Desafío Lógico y Razonamiento Paso a Paso (Chain-of-Thought)',
    prompt: `Resuelve el siguiente problema aplicando razonamiento paso a paso riguroso (Chain of Thought).
Instrucciones:
1. Desglosa las premisas y las restricciones implícitas.
2. Explora al menos 2 hipótesis alternativas antes de concluir.
3. Señala explícitamente cualquier falacia o trampa heurística común.
4. Entrega la conclusión final de forma concisa y fundamentada.

Problema:
`,
    originalInput: 'Resolver un enigma lógico paso a paso',
    targetModelId: 'deepseek',
    goal: 'reasoning',
    tone: 'Exhaustivo con casos borde',
    createdAt: Date.now() - 3600 * 1000 * 24 * 2,
    tags: ['Lógica', 'DeepSeek', 'Razonamiento'],
    explanation: 'Forza descomposición causal y verificación de contraejemplos.',
  },
  {
    id: 'seed-3',
    title: 'Análisis Crítico de Decisiones Estratégicas',
    prompt: `Actúa como un asesor estratégico y crítico imparcial sin sesgo de complacencia (Devil's Advocate).
Evalúa la siguiente propuesta de negocio o decisión técnica:
- Identifica 3 supuestos no validados de alto riesgo.
- Diseña el peor escenario plausible (Worst-case scenario) y cómo mitigarlo.
- Qué métricas cuantitativas clave determinarían si abandonar o doblar la apuesta en 90 días.

Propuesta:
`,
    originalInput: 'Criticar una idea de negocio buscando riesgos',
    targetModelId: 'gpt',
    goal: 'critical',
    tone: 'Crítico sin filtros',
    createdAt: Date.now() - 3600 * 1000 * 24,
    tags: ['Estrategia', 'Negocios', 'Riesgos'],
    explanation: 'Aplica técnica de Abogado del Diablo para eliminar el sesgo optimista.',
  },
];

export function getSavedPrompts(): SavedPrompt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PROMPTS));
      return SEED_PROMPTS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_PROMPTS;
    return parsed;
  } catch (error) {
    console.error('Error reading saved prompts from localStorage:', error);
    return SEED_PROMPTS;
  }
}

export function savePrompt(data: {
  title?: string;
  prompt: string;
  originalInput?: string;
  targetModelId?: string;
  goal?: string;
  tone?: string;
  tags?: string[];
  explanation?: string;
}): SavedPrompt {
  const current = getSavedPrompts();

  // Create automatic title if missing
  const autoTitle =
    data.title?.trim() ||
    (data.originalInput?.trim() ? data.originalInput.slice(0, 45) : data.prompt.slice(0, 45)) +
      (data.prompt.length > 45 ? '...' : '');

  const newPrompt: SavedPrompt = {
    id: `prompt-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: autoTitle,
    prompt: data.prompt.trim(),
    originalInput: data.originalInput?.trim(),
    targetModelId: data.targetModelId || 'gemini',
    goal: data.goal || 'general',
    tone: data.tone,
    createdAt: Date.now(),
    tags: data.tags || (data.goal ? [data.goal] : ['General']),
    explanation: data.explanation,
  };

  // Avoid identical duplicate on top
  const filtered = current.filter((p) => p.prompt.trim() !== newPrompt.prompt);
  const updated = [newPrompt, ...filtered];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(PROMPTS_UPDATED_EVENT, { detail: updated }));
  } catch (err) {
    console.error('Error saving prompt:', err);
  }

  return newPrompt;
}

export function deleteSavedPrompt(id: string): void {
  const current = getSavedPrompts();
  const updated = current.filter((p) => p.id !== id);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent(PROMPTS_UPDATED_EVENT, { detail: updated }));
  } catch (err) {
    console.error('Error deleting prompt:', err);
  }
}

export function clearAllSavedPrompts(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new CustomEvent(PROMPTS_UPDATED_EVENT, { detail: [] }));
  } catch (err) {
    console.error('Error clearing prompts:', err);
  }
}

// React Hook to stay synchronized with stored prompts
export function useSavedPrompts() {
  const [prompts, setPrompts] = useState<SavedPrompt[]>(() => getSavedPrompts());

  useEffect(() => {
    const handleUpdate = () => {
      setPrompts(getSavedPrompts());
    };

    window.addEventListener(PROMPTS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener(PROMPTS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, []);

  return {
    prompts,
    savePrompt,
    deleteSavedPrompt,
    clearAllSavedPrompts,
  };
}
