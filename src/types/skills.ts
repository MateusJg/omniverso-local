export type SkillCategory =
  | 'development'
  | 'data_analysis'
  | 'writing_seo'
  | 'reasoning'
  | 'security'
  | 'business'
  | 'custom';

export interface AISkill {
  id: string;
  name: string;
  shortDescription: string;
  category: SkillCategory;
  iconName: string;
  accentColor: string; // e.g. from-indigo-500 to-sky-500
  tags: string[];
  isBuiltIn: boolean;
  systemPrompt: string;
  recommendedModels?: string[];
  samplePrompts: string[];
  author?: string;
  createdAt?: number;
}

export interface SkillCategoryInfo {
  id: SkillCategory;
  label: string;
  description: string;
  icon: string;
}
