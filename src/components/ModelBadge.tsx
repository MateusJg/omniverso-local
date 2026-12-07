import React from 'react';
import {
  Brain,
  Sparkles,
  Zap,
  FileText,
  Globe2,
  Cpu,
  Languages,
  Workflow,
  ShieldCheck,
  Radio,
  Feather,
  Layers,
  HeartHandshake,
  GraduationCap,
  Compass,
  Gauge,
  Bot,
  Flame,
  Palette,
  Aperture,
  Mic,
  Image as ImageIcon
} from 'lucide-react';
import { AIModel } from '../types/models';
import { AI_MODELS, placeholder } from '../data/models';

interface ModelBadgeProps {
  modelId?: string;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
  className?: string;
}

export const getModelIconComponent = (iconName: string) => {
  switch (iconName) {
    case 'Brain': return Brain;
    case 'Sparkles': return Sparkles;
    case 'Zap': return Zap;
    case 'FileText': return FileText;
    case 'Globe2': return Globe2;
    case 'Cpu': return Cpu;
    case 'Languages': return Languages;
    case 'Workflow': return Workflow;
    case 'ShieldCheck': return ShieldCheck;
    case 'Radio': return Radio;
    case 'Feather': return Feather;
    case 'Layers': return Layers;
    case 'HeartHandshake': return HeartHandshake;
    case 'GraduationCap': return GraduationCap;
    case 'Compass': return Compass;
    case 'Gauge': return Gauge;
    case 'Flame': return Flame;
    case 'Palette': return Palette;
    case 'Aperture': return Aperture;
    case 'Mic': return Mic;
    case 'Image': return ImageIcon;
    default: return Bot;
  }
};

export const ModelBadge: React.FC<ModelBadgeProps> = ({
  modelId = 'gemini',
  size = 'md',
  showDetails = false,
  className = '',
}) => {
  const model: AIModel = AI_MODELS.find((m) => m.id === modelId) || {...placeholder,name:modelId,shortName:modelId};
  const IconComponent = getModelIconComponent(model.avatarIcon);

  const sizeClasses = {
    sm: {
      box: 'w-5 h-5 text-[10px]',
      icon: 'w-3 h-3',
      text: 'text-xs',
      wrapper: 'gap-1.5',
    },
    md: {
      box: 'w-7 h-7 text-xs',
      icon: 'w-4 h-4',
      text: 'text-sm font-semibold',
      wrapper: 'gap-2',
    },
    lg: {
      box: 'w-9 h-9 text-sm',
      icon: 'w-5 h-5',
      text: 'text-base font-bold',
      wrapper: 'gap-2.5',
    },
  }[size];

  return (
    <div className={`inline-flex items-center ${sizeClasses.wrapper} ${className}`}>
      <div
        className={`flex items-center justify-center rounded-lg shadow-sm font-bold text-white transition-transform ${sizeClasses.box}`}
        style={{ backgroundColor: model.accentColor }}
      >
        <IconComponent className={sizeClasses.icon} />
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className={`text-slate-100 ${sizeClasses.text}`}>{model.name}</span>
          <span className="text-[11px] text-slate-400 font-normal">({model.provider})</span>
        </div>
        {showDetails && (
          <p className="text-[11px] text-slate-400 leading-tight line-clamp-1 mt-0.5">
            {model.tagline}
          </p>
        )}
      </div>
    </div>
  );
};
