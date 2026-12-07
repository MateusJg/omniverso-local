export interface ExecutionProvenance { id:string; origin:"ai"|"local"; engine:string; status:string; elapsedMs:number; at:string }
export interface AIModel {
  id: string;
  name: string;
  shortName: string;
  provider: string;
  tagline: string;
  description: string;
  badge: string;
  origin: string;
  avatarIcon: string;
  accentColor: string;
  bgGrad: string;
  contextWindow: string;
  linguisticStrengths: string[];
  primaryUseCases: string[];
  supportsThinking: boolean;
  systemPersona: string;
  speedRating: 'Ultra' | 'Rápida' | 'Media';
  reasoningRating: 'Extremo' | 'Muy Alto' | 'Alto';
}

export interface ZipEntryItem {
  name: string;
  size: number;
  isDirectory: boolean;
  previewSnippet?: string;
}

export interface AttachedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  base64Data: string; // Base64 content without data URI prefix
  previewUrl?: string; // Data URL or object URL for rendering in UI
  category: 'image' | 'video' | 'audio' | 'document' | 'code' | 'archive' | 'other';
  archiveEntries?: ZipEntryItem[];
  archiveSummary?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  modelId?: string;
  modelName?: string;
  timestamp: number;
  latencyMs?: number;
  tokensEstimate?: number;
  localEngine?: string;
  provenance?: ExecutionProvenance;
  thinking?: string;
  selectedForExport?: boolean;
  rating?: number; // 1-5
  isWinner?: boolean;
  attachments?: AttachedFile[];
  skillId?: string;
  skillName?: string;
}

export interface ConversationThread {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  defaultModelId: string;
  tags?: string[];
}

export interface ComparisonArenaSession {
  id: string;
  prompt: string;
  selectedModelIds: string[];
  results: Record<string, {
    content: string;
    thinking?: string;
    latencyMs: number;
    tokensEstimate: number;
    rating?: number;
    isWinner?: boolean;
    error?: string;
  }>;
  status: 'idle' | 'generating' | 'completed';
  createdAt: number;
}

export interface WorkflowStep {
  id: string;
  title: string;
  modelId: string;
  instructionTemplate: string; // e.g. "Revisa críticamente el texto anterior y sugiere 3 mejoras clave en cuanto a coherencia y tono."
  roleTag: string;
}

export interface WorkflowPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  steps: WorkflowStep[];
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  initialInput: string;
  currentStepIndex: number;
  status: 'idle' | 'running' | 'completed' | 'error';
  stepResults: {
    stepId: string;
    stepTitle: string;
    modelId: string;
    modelName: string;
    input: string;
    output: string;
    latencyMs: number;
    thinking?: string;
    selectedForExport?: boolean;
  }[];
  createdAt: number;
}

export type ExportFormat = 'markdown' | 'json' | 'txt' | 'html' | 'clipboard';

export interface ExportOptions {
  includeModelName: boolean;
  includeTimestamp: boolean;
  includeStats: boolean;
  includeThinking: boolean;
  format: ExportFormat;
}

export interface SavedPrompt {
  id: string;
  title: string;
  prompt: string;
  originalInput?: string;
  targetModelId?: string;
  goal?: string;
  tone?: string;
  createdAt: number;
  tags?: string[];
  explanation?: string;
}
