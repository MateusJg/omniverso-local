import type { AttachedFile } from '../types/models';
import { AI_MODELS } from '../data/models';
export interface ComplexityRouteResult {
  recommendedModelId: string; recommendedModelName: string; reason: string;
  level: 'light' | 'moderate' | 'complex' | 'visual_audio'; confidence: number; shouldSwitch: boolean;
}
export function analyzeQueryComplexity(prompt: string, currentModelId: string, attachments: AttachedFile[] = [], activeSkillId?: string | null): ComplexityRouteResult | null {
  if (!prompt.trim() || !AI_MODELS.length) return null;
  const code = /\b(python|typescript|javascript|sql|algoritmo|refactorizar|programaci[oó]n|c[oó]digo)\b/i.test(prompt) || ['clean-code','sql-db'].includes(activeSkillId || '');
  if (!code) return null;
  const rec = AI_MODELS.find(m => /coder|code/i.test(m.id) && !/:cloud$/i.test(m.id));
  if (!rec || rec.id === currentModelId) return null;
  return { recommendedModelId: rec.id, recommendedModelName: rec.name, reason: 'Modelo local de programación detectado por su nombre; comprueba su adecuación a la tarea.', level: 'complex', confidence: 0.7, shouldSwitch: true };
}
