import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Search,
  Check,
  Copy,
  Layers,
  Sparkles,
  MessageSquare,
  SplitSquareVertical,
  Zap,
  Workflow,
  LayoutGrid,
  FileDown,
  Bookmark,
  FolderArchive,
  Terminal,
  ShieldCheck,
  ChevronRight,
  Cpu
} from 'lucide-react';
import { AI_MODELS, placeholder } from '../data/models';

interface DocumentationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type DocSectionId =
  | 'overview'
  | 'models'
  | 'chat'
  | 'skills'
  | 'arena'
  | 'workflows'
  | 'prompt_generator'
  | 'saved_prompts'
  | 'multimodal_zip'
  | 'catalog'
  | 'export'
  | 'architecture'
  | 'installation'
  | 'structure';

interface DocNavSection {
  id: DocSectionId;
  title: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTIONS: DocNavSection[] = [
  { id: 'overview', title: '1. Visión General', category: 'Fundamentos', icon: Sparkles },
  { id: 'models', title: '2. Los 21 Modelos de IA', category: 'Fundamentos', icon: Cpu },
  { id: 'chat', title: '3.1 Chat Unificado & Handoff', category: 'Módulos', icon: MessageSquare },
  { id: 'skills', title: '3.2 Módulo de Skills', category: 'Módulos', icon: Zap },
  { id: 'arena', title: '3.3 Ring Multimodelo', category: 'Módulos', icon: SplitSquareVertical },
  { id: 'workflows', title: '3.4 Estudio de Flujos', category: 'Módulos', icon: Workflow },
  { id: 'prompt_generator', title: '3.5 Generador de Prompts', category: 'Herramientas', icon: Sparkles },
  { id: 'saved_prompts', title: '3.6 Biblioteca de Prompts', category: 'Herramientas', icon: Bookmark },
  { id: 'multimodal_zip', title: '3.7 Adjuntos & Descompresor ZIP', category: 'Herramientas', icon: FolderArchive },
  { id: 'catalog', title: '3.8 Matriz y Filtros', category: 'Exploración', icon: LayoutGrid },
  { id: 'export', title: '3.9 Centro de Exportación', category: 'Herramientas', icon: FileDown },
  { id: 'architecture', title: '4. Arquitectura Técnica', category: 'Técnico', icon: Layers },
  { id: 'installation', title: '5. Instalación Local', category: 'Técnico', icon: Terminal },
  { id: 'structure', title: '6. Estructura del Código', category: 'Técnico', icon: ShieldCheck },
];

export const DocumentationModal: React.FC<DocumentationModalProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<DocSectionId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const filteredSections = SECTIONS.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-6xl h-[88vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                Manual y Guía de Utilidades
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono">
                  OmniVerso v2.5
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Documentación interactiva interna — Navegación directa sin redirecciones externas
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body: Sidebar + Main Viewer */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Nav */}
          <div className="w-64 sm:w-72 border-r border-slate-800 bg-slate-950/30 flex flex-col p-3 shrink-0">
            {/* Search within docs */}
            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar sección o función..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Section list */}
            <div className="flex-1 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
              {filteredSections.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-left transition-all ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                      <span className="truncate">{sec.title}</span>
                    </div>
                    {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Reading Area */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 text-slate-300 leading-relaxed text-sm">
            {activeSection === 'overview' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🌟</span>
                  <h3 className="text-xl font-bold text-slate-100">1. Visión General</h3>
                </div>
                <p>
                  <strong>OmniVerso</strong> es una estación de trabajo integral diseñada para
                  desarrolladores, investigadores, arquitectos de software y creadores. En lugar de
                  estar limitado a un único proveedor de IA en silos cerrados, OmniVerso unifica
                  <strong> modelos locales detectados en Ollama</strong> bajo una
                  misma interfaz colaborativa.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-1">
                    <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" /> Transferencia de Contexto (Handoff)
                    </h4>
                    <p className="text-xs text-slate-400">
                      Cambia de modelo en cualquier turno del chat sin perder el hilo conceptual ni la memoria.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-1">
                    <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" /> Inyección de Habilidades (Skills)
                    </h4>
                    <p className="text-xs text-slate-400">
                      Aplica directivas metodológicas inviolables (Clean Code, OWASP, SQL, Finanzas) a cualquier IA.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-1">
                    <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <SplitSquareVertical className="w-3.5 h-3.5" /> Cuadrilátero de Comparación
                    </h4>
                    <p className="text-xs text-slate-400">
                      Enfrenta de 2 a 4 modelos en paralelo con métricas de latencia en vivo y votación con animación.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 space-y-1">
                    <h4 className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                      <Workflow className="w-3.5 h-3.5" /> Pipelines Secuenciales
                    </h4>
                    <p className="text-xs text-slate-400">
                      Encadena flujos multi-paso delegando cada fase en el modelo óptimo.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'models' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🤖</span>
                  <h3 className="text-xl font-bold text-slate-100">2. Los 21 Modelos de IA Integrados</h3>
                </div>
                <p className="text-xs text-slate-400">
                  La suite modela y orquesta 21 identidades y perfiles cognitivos especializados (abarcando modelos de razonamiento profundo, directores de arte visual, lingüística y pesos abiertos) ejecutados a través del motor de inferencia de Google GenAI con alineación de identidad de cada arquitectura:
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                        <th className="p-2.5">Modelo</th>
                        <th className="p-2.5">Desarrollador</th>
                        <th className="p-2.5">Especialidad Cognitiva</th>
                        <th className="p-2.5">Contexto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                      {AI_MODELS.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-800/30">
                          <td className="p-2.5 font-bold text-slate-200 font-sans flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                              style={{ backgroundColor: m.accentColor }}
                            />
                            {m.name}
                          </td>
                          <td className="p-2.5 text-indigo-300">{m.provider}</td>
                          <td className="p-2.5 text-slate-300 font-sans">{m.tagline}</td>
                          <td className="p-2.5 text-slate-400">{m.contextWindow}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeSection === 'chat' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💬</span>
                  <h3 className="text-xl font-bold text-slate-100">3.1 Chat Unificado con Transferencia de Contexto</h3>
                </div>
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">1. Continuidad e Intercambio Dinámico</h4>
                    <p className="text-xs text-slate-400">
                      En la barra inferior de entrada, puedes seleccionar cualquiera de los modelos locales para cada turno.
                      No necesitas abrir chats nuevos: el modelo entrante lee todo el contexto de la conversación previa.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">2. Botón de Transferencia & Destilación Canónica (Lean Handoff)</h4>
                    <p className="text-xs text-slate-400">
                      Transfiere el flujo a otro modelo conservando el historial, o activa la <strong>Destilación Canónica</strong> para extraer automáticamente solo hechos clave, decisiones y tareas pendientes, ahorrando hasta un <strong>65% de tokens</strong> y eliminando ruido.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">3. Enrutador Inteligente por Complejidad</h4>
                    <p className="text-xs text-slate-400">
                      Analiza en tiempo real la consulta (código algorítmico, demostraciones matemáticas, consultas de baja latencia o arte visual) y sugiere con 1 clic el modelo óptimo según el balance de costo, latencia y especialización.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">4. Visualizador de Pensamiento (Chain-of-Thought)</h4>
                    <p className="text-xs text-slate-400">
                      Modelos de razonamiento profundo como DeepSeek R1, Kimi K1.5 y Step-2 exponen su proceso reflexivo
                      en un acordeón colapsable con la etiqueta &lt;think&gt;, permitiéndote auditar su lógica paso a paso.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">5. Sandbox de Ejecución JS Aislado (Iframe Sandbox) y Auto-Corrección</h4>
                    <p className="text-xs text-slate-400">
                      Ejecuta código de forma segura en un sandbox con iframe aislado (sin acceso a cookies, origen ni DOM principal) con captura de consola y tiempo límite. Si el código arroja un error, el botón <strong>Auto-corregir con IA</strong> alimenta la traza del fallo de vuelta al modelo para autoreparación autónoma.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                    <h4 className="font-bold text-sm text-slate-200">6. Contexto Cronológico en Vivo</h4>
                    <p className="text-xs text-slate-400">
                      La app inyecta automáticamente la hora local precisa del usuario (ej. Bogotá, Colombia) y la hora
                      universal coordinada (UTC) para evitar alucinaciones en consultas temporales.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'skills' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">⚡</span>
                  <h3 className="text-xl font-bold text-slate-100">3.2 Módulo de Skills (Habilidades Especializadas)</h3>
                </div>
                <p>
                  Las habilidades permiten activar marcos de trabajo profesionales sin tener que reescribir prompts largos.
                  El servidor inyecta las directivas metodológicas en la instrucción del sistema del modelo seleccionado:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">🛠️ Clean Code & Refactor</span>
                    <p className="text-xs text-slate-400">Enfocado en principios SOLID, TypeScript estricto, inmutabilidad y pruebas unitarias.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">🧠 Razonador Lógico & Deep Thinker</span>
                    <p className="text-xs text-slate-400">Deducción paso a paso, análisis de falacias lógicas y verificación de hipótesis.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">📈 Analista Financiero & Datos</span>
                    <p className="text-xs text-slate-400">Presentación rigurosa en tablas formateadas con bordes de celda, EBITDA y ratios.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">🛡️ Auditor de Ciberseguridad & OWASP</span>
                    <p className="text-xs text-slate-400">Evaluación de vectores de inyección, autenticación, sanitización y hardening.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">🗄️ SQL & Bases de Datos</span>
                    <p className="text-xs text-slate-400">Optimización con EXPLAIN ANALYZE, indexación B-Tree/GIN y normalización.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                    <span className="text-xs font-bold text-indigo-300">📦 Inspector de ZIPs & Proyectos</span>
                    <p className="text-xs text-slate-400">Auditoría de dependencias, scripts de package.json y mapas de directorios.</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/50">
                  <h4 className="text-xs font-bold text-indigo-200 mb-1">Creación y Portabilidad de Skills:</h4>
                  <p className="text-xs text-indigo-300/90">
                    Puedes diseñar nuevas habilidades desde la pestaña <strong>Skills</strong>, duplicar las existentes y exportar o
                    importar paquetes en formato <code>.json</code> para compartirlos con tu equipo.
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'arena' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🥊</span>
                  <h3 className="text-xl font-bold text-slate-100">3.3 Ring Multimodelo (Enfrentamientos en Paralelo)</h3>
                </div>
                <p>
                  El Ring permite evaluar objetivamente cómo resuelven distintos modelos el mismo requerimiento técnico o creativo frente a frente:
                </p>
                <ul className="list-disc list-inside space-y-2 text-xs text-slate-300">
                  <li><strong>Selección de 2 a 4 Modelos:</strong> Elige cualquier combinación o usa los enfrentamientos preconfigurados.</li>
                  <li><strong>Enfrentamientos Sugeridos:</strong>
                    <ul className="list-circle list-inside ml-4 mt-1 space-y-1 text-slate-400">
                      <li><em>Los 4 Gigantes:</em> Gemini vs. Claude vs. GPT vs. DeepSeek.</li>
                      <li><em>Vanguardia Visual & Fotorrealismo:</em> Midjourney v6 vs. Flux.1 vs. SD 3 vs. Llama 3.2.</li>
                      <li><em>Pesos Abiertos & Audio:</em> Llama 3.1/3.2 vs. Whisper vs. DeepSeek vs. Mistral.</li>
                      <li><em>Titanes Lingüísticos Asiáticos:</em> Qwen vs. Kimi vs. ERNIE vs. GLM.</li>
                    </ul>
                  </li>
                  <li><strong>Métricas de Rendimiento en Tiempo Real:</strong> Compara la latencia en milisegundos (ms), recuento de palabras y cálculo de tokens generados.</li>
                  <li><strong>Votación de Ganador:</strong> Marca el mejor resultado con animación de confetti y transfiere el contenido directamente al Chat Unificado para continuar la iteración.</li>
                </ul>
              </div>
            )}

            {activeSection === 'workflows' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🔄</span>
                  <h3 className="text-xl font-bold text-slate-100">3.4 Estudio de Flujos de Trabajo (Workflow Studio)</h3>
                </div>
                <p>
                  Permite la orquestación secuencial de inteligencia artificial (*Pipeline Chaining*), donde la salida de una fase se convierte en la entrada enriquecida de la siguiente:
                </p>
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                  <h4 className="text-xs font-bold text-slate-200">Ejemplo de Flujo de Software:</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="px-2 py-1 bg-indigo-600/30 text-indigo-300 rounded-md font-mono">Fase 1: DeepSeek R1</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-amber-600/30 text-amber-300 rounded-md font-mono">Fase 2: Claude 3.5</span>
                    <span>➔</span>
                    <span className="px-2 py-1 bg-sky-600/30 text-sky-300 rounded-md font-mono">Fase 3: Gemini Flash</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Primero se demuestra la viabilidad algorítmica, luego se escribe código limpio bajo principios SOLID y finalmente se analizan optimizaciones de concurrencia y despliegue.
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'prompt_generator' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🪄</span>
                  <h3 className="text-xl font-bold text-slate-100">3.5 Generador y Optimizador de Prompts IA</h3>
                </div>
                <p>
                  Accesible desde el botón con icono de varita mágica en el compositor de chat o barra superior. Convierte requerimientos ambiguos en instrucciones de nivel profesional:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Asignación de Rol (Role Framing)</strong>
                    Establece la autoridad técnica del modelo (ej. Arquitecto Principal, Auditor Forense).
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Delimitación de Contexto</strong>
                    Define restricciones inviolables, librerías permitidas y casos borde a contemplar.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Salida Estructurada</strong>
                    Exige formatos predecibles como esquemas JSON, tablas Markdown o bloques de código sin prosa de relleno.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Hoja de Ruta de Verificación</strong>
                    Incluye preguntas de clarificación previas antes de ejecutar tareas complejas.
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'saved_prompts' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💾</span>
                  <h3 className="text-xl font-bold text-slate-100">3.6 Biblioteca de Prompts Guardados</h3>
                </div>
                <p>
                  Permite archivar y reutilizar tus mejores instrucciones directamente desde el navegador (LocalStorage):
                </p>
                <ul className="list-disc list-inside space-y-2 text-xs text-slate-300">
                  <li><strong>Guardado en 1 clic:</strong> Presiona el icono de marcador (bookmark) en cualquier prompt del chat o de la arena.</li>
                  <li><strong>Organización por Etiquetas y Categorías:</strong> Clasifica por Código, Redacción, Finanzas, etc.</li>
                  <li><strong>Inserción Directa:</strong> Pulsa <em>"Usar Prompt"</em> para cargarlo automáticamente en el compositor de chat o arena sin tener que copiar y pegar manualmente.</li>
                </ul>
              </div>
            )}

            {activeSection === 'multimodal_zip' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📦</span>
                  <h3 className="text-xl font-bold text-slate-100">3.7 Procesamiento Multimodal y Descompresor ZIP</h3>
                </div>
                <p>
                  Soporta una amplia variedad de archivos adjuntos mediante conversión nativa y análisis del lado del cliente:
                </p>
                <div className="space-y-3 text-xs">
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Archivos Comprimidos (.ZIP, .TAR, .GZ)</strong>
                    El visor integrado descomprime paquetes en el navegador con <code>JSZip</code>, mostrando el árbol de carpetas, peso individual de ficheros y previsualización de archivos clave (como <code>package.json</code> o <code>README.md</code>).
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-slate-200 block mb-1">Documentos, Código e Imágenes</strong>
                    Arrastra imágenes (PNG, JPEG, WebP), PDFs, documentos de texto y archivos de código (.ts, .py, .java, etc.) para análisis y contraste de datos.
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'catalog' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📊</span>
                  <h3 className="text-xl font-bold text-slate-100">3.8 Catálogo y Matriz de Modelos</h3>
                </div>
                <p>
                  Un directorio interactivo para consultar la ficha técnica de cada una de las 21 IAs:
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="px-2.5 py-1 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">Visual & Audio (Midjourney, Flux, SD3, Whisper)</span>
                  <span className="px-2.5 py-1 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">Pesos Abiertos (Llama, DeepSeek, Mistral)</span>
                  <span className="px-2.5 py-1 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">Gigantes Globales (Claude, GPT, Gemini, Grok)</span>
                  <span className="px-2.5 py-1 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">Pioneros Multilingües & Asiáticos</span>
                  <span className="px-2.5 py-1 bg-slate-800 rounded-lg border border-slate-700 text-slate-300">Razonamiento Profundo</span>
                </div>
              </div>
            )}

            {activeSection === 'export' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📤</span>
                  <h3 className="text-xl font-bold text-slate-100">3.9 Centro de Exportación de Sesiones</h3>
                </div>
                <p>
                  Permite exportar conversaciones o comparativas seleccionando solo los mensajes que te interesan:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-indigo-300 block mb-1">Markdown (.md)</strong>
                    Ideal para guardar en Obsidian, Notion o repositorios de GitHub con metadatos de modelo y latencia.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-indigo-300 block mb-1">Texto Plano (.txt)</strong>
                    Formato ligero sin marcas de diseño para terminales o informes rápidos.
                  </div>
                  <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50">
                    <strong className="text-indigo-300 block mb-1">JSON Estructurado</strong>
                    Incluye tokens estimados, timestamp, roles y directivas de skills para procesamiento por software.
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'architecture' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🏗️</span>
                  <h3 className="text-xl font-bold text-slate-100">4. Arquitectura Técnica y Tecnologías</h3>
                </div>
                <div className="p-4 bg-slate-950 font-mono text-xs text-slate-300 rounded-xl border border-slate-800 overflow-x-auto">
                  <pre>{`┌────────────────────────────────────────────────────────┐
│                   Cliente (React SPA)                  │
│  - React 18 + TypeScript + Vite                        │
│  - Tailwind CSS + Lucide Icons + Canvas Confetti       │
│  - JSZip (Procesamiento de archivos .ZIP)              │
│  - Sandbox de Ejecución JS Aislado (Iframe Sandbox)    │
│  - IndexedDB Tiered Storage (Capacidad de alta cuota)  │
│  - Enrutamiento por Complejidad en Cliente             │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / API REST (/api/*)
                            │ + Validación Zod en el Borde
┌───────────────────────────▼────────────────────────────┐
│              Servidor Backend Proxy (server.ts)        │
│  - Node.js + Express + tsx                             │
│  - Validación Estructural Estricta con Zod             │
│  - Destilación Canónica de Contexto (/api/context/distill)│
│  - Inyección de Directivas de Skills en systemPrompt   │
│  - Manejo de Contexto Temporal en Vivo (Hora local/UTC)│
│  - Conversión Multimodal (Base64 Part Buffers)         │
│  - Enrutamiento con Resiliencia hacia SDK Google GenAI │
└────────────────────────────────────────────────────────┘`}</pre>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                    <strong className="text-indigo-300 block">Seguridad Estructural (Zod):</strong>
                    Rechaza cargas maliciosas, sobredimensionadas o esquemas erróneos en milisegundos sin consumir cuota de LLMs.
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
                    <strong className="text-indigo-300 block">Persistencia Escalonada (IndexedDB):</strong>
                    Permite almacenar historiales completos, sesiones y adjuntos de gran tamaño evitando el límite de 5MB de LocalStorage.
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'installation' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">🚀</span>
                  <h3 className="text-xl font-bold text-slate-100">5. Instalación y Despliegue Local</h3>
                </div>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">1. Clonar e instalar dependencias</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('git clone <URL_DEL_REPOSITORIO>\ncd omniverso\nnpm install', 'install')}
                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                      >
                        {copiedCode === 'install' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode === 'install' ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800">
                      git clone &lt;URL_DEL_REPOSITORIO&gt;{'\n'}cd omniverso{'\n'}npm install
                    </pre>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">2. Configurar variables de entorno (.env)</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('GEMINI_API_KEY=tu_clave_de_gemini\nPORT=3000', 'env')}
                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                      >
                        {copiedCode === 'env' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode === 'env' ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800">
                      GEMINI_API_KEY=tu_clave_de_gemini{'\n'}PORT=3000
                    </pre>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">3. Iniciar el servidor de desarrollo</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('npm run dev', 'dev')}
                        className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                      >
                        {copiedCode === 'dev' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedCode === 'dev' ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                    <pre className="p-3 bg-slate-950 rounded-xl text-xs font-mono text-emerald-400 border border-slate-800">
                      npm run dev
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {activeSection === 'structure' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">📁</span>
                  <h3 className="text-xl font-bold text-slate-100">6. Estructura del Código</h3>
                </div>
                <div className="p-4 bg-slate-950 font-mono text-xs text-slate-300 rounded-xl border border-slate-800 overflow-x-auto">
                  <pre>{`├── server.ts                    # Servidor Express, endpoints /api/* e inyección de Skills
├── package.json                 # Scripts y dependencias del proyecto
├── index.html                   # Entrypoint HTML con metadatos y fuentes
├── src/
│   ├── App.tsx                  # Enrutador de pestañas, estado global y orquestación
│   ├── main.tsx                 # Montaje de la aplicación React
│   ├── types/
│   │   ├── models.ts            # Interfaces de ChatMessage, AIModel, AttachedFile
│   │   └── skills.ts            # Interfaces y tipos del Módulo de Skills
│   ├── data/
│   │   ├── models.ts            # Configuración de los modelos locales y flujos predefinidos
│   │   └── skills.ts            # Base de datos de Skills preconfigurados del sistema
│   ├── utils/
│   │   ├── promptStorage.ts     # Hook y persistencia de Biblioteca de Prompts
│   │   ├── skillStorage.ts      # Hook y persistencia del Módulo de Skills
│   │   └── fileUtils.ts         # Utilidades de lectura base64 y descompresión ZIP
│   └── components/
│       ├── Navbar.tsx           # Barra de navegación superior con badges y accesos
│       ├── UnifiedChat.tsx      # Chat unificado, handoff, archivos y reasoning
│       ├── ComparisonArena.tsx  # Cuadrilátero de comparación paralela de modelos
│       ├── SkillsHub.tsx        # Centro de gestión, creación y edición de Skills
│       ├── SkillSelector.tsx    # Menú desplegable interactivo de Skills en tiempo real
│       ├── WorkflowStudio.tsx   # Estudio de pipelines y flujos de trabajo en cadena
│       ├── ModelCatalog.tsx     # Matriz y directorio con filtros de los modelos locales
│       ├── ModelBadge.tsx       # Insignias visuales e iconos dinámicos por modelo
│       ├── ModelSelector.tsx    # Menú selector con buscador de modelos
│       ├── DocumentationModal   # Visor interactivo del Manual y README completo
│       ├── PromptGeneratorModal # Generador y optimizador de prompts con IA
│       ├── SavedPromptsModal    # Gestor de biblioteca de prompts guardados
│       ├── ExportModal.tsx      # Exportador de sesiones a Markdown, TXT y JSON
│       ├── FileAttachmentBar.tsx# Visualizador de archivos adjuntos y paquetes ZIP
│       └── MessageAttachments.tsx# Renderizador de adjuntos dentro de los mensajes
└── README.md                    # Documentación completa de la plataforma`}</pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
