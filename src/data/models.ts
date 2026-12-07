import { AIModel } from '../types/models';
export const AI_MODELS: AIModel[] = [];
export const placeholder: AIModel = {id:'',name:'Sin modelo disponible',shortName:'IA',provider:'Ollama',tagline:'Conecta Ollama',description:'',badge:'Local',origin:'Local',avatarIcon:'Brain',accentColor:'#6366f1',bgGrad:'',contextWindow:'No verificado',linguisticStrengths:[],primaryUseCases:[],supportsThinking:false,systemPersona:'Responde con precisión y reconoce tus límites.',speedRating:'Media',reasoningRating:'Alto'};
export function installModels(names: string[]) { AI_MODELS.splice(0,AI_MODELS.length,...names.map(name=>({...placeholder,id:name,name,shortName:name,tagline:'Modelo disponible en Ollama',badge:'Local',description:'Modelo detectado automáticamente; capacidades no verificadas.'}))); }
export const WORKFLOW_PRESETS = [
  {
    id: 'deep-reasoning-and-polish',
    name: 'Arquitectura & Refactorización de Software',
    description: 'Diseño lógico riguroso con DeepSeek R1, refactorización limpia con Claude 3.5 y optimización de rendimiento con Gemini.',
    icon: 'Code2',
    steps: [
      {
        id: 's1',
        title: 'Paso 1: Análisis Algorítmico y Lógica',
        modelId: 'deepseek',
        instructionTemplate: 'Desglosa la arquitectura óptima, algoritmos y posibles casos borde para el siguiente problema técnico:',
        roleTag: 'Análisis de Lógica'
      },
      {
        id: 's2',
        title: 'Paso 2: Código Limpio y Patrones',
        modelId: 'claude',
        instructionTemplate: 'A partir de la solución técnica anterior de DeepSeek, escribe una implementación limpia, modular, documentada y tipada en TypeScript/Python:',
        roleTag: 'Implementación Refinada'
      },
      {
        id: 's3',
        title: 'Paso 3: Optimización y Pruebas Unitarias',
        modelId: 'gemini',
        instructionTemplate: 'Examina el código generado por Claude. Añade optimizaciones de rendimiento y una suite completa de pruebas unitarias:',
        roleTag: 'Optimización y Tests'
      }
    ]
  },
  {
    id: 'multilingual-localization',
    name: 'Localización Cultural & Comercial Global',
    description: 'Traducción culturalmente adaptada con Qwen, revisión idiomática con ERNIE y pulido corporativo con GPT-4o.',
    icon: 'Languages',
    steps: [
      {
        id: 's1',
        title: 'Paso 1: Adaptación Lingüística & Matices',
        modelId: 'qwen',
        instructionTemplate: 'Traduce y adapta culturalmente el siguiente contenido preservando el sentido comercial y modismos nativos:',
        roleTag: 'Traducción Cultural'
      },
      {
        id: 's2',
        title: 'Paso 2: Verificación de Proverbios y Resonancia',
        modelId: 'ernie',
        instructionTemplate: 'Evalúa la traducción anterior con base en el grafo de conocimiento cultural. Ajusta giros de lenguaje y añade equivalencias idiomáticas auténticas:',
        roleTag: 'Verificación Cultural'
      },
      {
        id: 's3',
        title: 'Paso 3: Síntesis Ejecutiva Global',
        modelId: 'gpt',
        instructionTemplate: 'Crea una versión final pulida y profesional lista para publicación o lanzamiento internacional:',
        roleTag: 'Edición Final'
      }
    ]
  },
  {
    id: 'creative-editorial',
    name: 'Creación de Contenido & Viral Storytelling',
    description: 'Generación de conceptos con Seed (ByteDance), desarrollo literario con MiniMax y edición periodística con Mistral.',
    icon: 'Sparkles',
    steps: [
      {
        id: 's1',
        title: 'Paso 1: Gancho & Ángulo de Alto Impacto',
        modelId: 'seed',
        instructionTemplate: 'Genera 3 ángulos disruptivos y un borrador dinámico que capture la atención inmediata del público para:',
        roleTag: 'Gancho Disruptivo'
      },
      {
        id: 's2',
        title: 'Paso 2: Narrativa Inmersiva',
        modelId: 'minimax',
        instructionTemplate: 'Desarrolla el borrador anterior dándole profundidad emocional, metáforas vívidas y un arco narrativo cautivador:',
        roleTag: 'Desarrollo Emocional'
      },
      {
        id: 's3',
        title: 'Paso 3: Pulido y Concisión Periodística',
        modelId: 'mistral',
        instructionTemplate: 'Edita el texto final para eliminar cualquier redundancia, dotándolo de una cadencia elegante, contundente y memorable:',
        roleTag: 'Pulido Periodístico'
      }
    ]
  },
  {
    id: 'academic-research',
    name: 'Investigación Académica & Contraste Crítico',
    description: 'Extracción rigurosa con Kimi, fundamentación teórica con GLM-4 y contraste de sesgos con Grok.',
    icon: 'GraduationCap',
    steps: [
      {
        id: 's1',
        title: 'Paso 1: Marco Teórico y Antecedentes',
        modelId: 'glm',
        instructionTemplate: 'Proporciona una fundamentación científica rigurosa y estructura metodológica para investigar:',
        roleTag: 'Marco Científico'
      },
      {
        id: 's2',
        title: 'Paso 2: Síntesis Profunda y Evidencia',
        modelId: 'kimi',
        instructionTemplate: 'Analiza a fondo las implicaciones prácticas y la literatura existente sobre el marco propuesto por GLM:',
        roleTag: 'Síntesis de Evidencia'
      },
      {
        id: 's3',
        title: 'Paso 3: Cuestionamiento Crítico y Anti-Dogma',
        modelId: 'grok',
        instructionTemplate: 'Examina críticamente las conclusiones anteriores. Señala qué suposiciones podrían ser erróneas o estar sesgadas:',
        roleTag: 'Contraste Crítico'
      }
    ]
  }
];

export function configureWorkflows(){ for(const preset of WORKFLOW_PRESETS) preset.steps.forEach((step,i)=>{step.modelId=AI_MODELS[i%Math.max(1,AI_MODELS.length)]?.id || '';}); }
