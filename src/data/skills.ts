import { AISkill, SkillCategoryInfo } from '../types/skills';

export const SKILL_CATEGORIES: SkillCategoryInfo[] = [
  {
    id: 'development',
    label: 'Desarrollo & Software',
    description: 'Arquitectura limpia, depuración, refactorización y bases de datos.',
    icon: 'Code',
  },
  {
    id: 'reasoning',
    label: 'Razonamiento & Lógica',
    description: 'Deducción formal paso a paso, análisis crítico y resolución de problemas.',
    icon: 'Brain',
  },
  {
    id: 'data_analysis',
    label: 'Datos & Finanzas',
    description: 'Análisis cuantitativo, estados de resultados, KPIs y tablas formateadas.',
    icon: 'LineChart',
  },
  {
    id: 'security',
    label: 'Ciberseguridad',
    description: 'Auditoría OWASP, sanitización, revisión de vulnerabilidades y hardening.',
    icon: 'ShieldCheck',
  },
  {
    id: 'business',
    label: 'Negocio & Estrategia',
    description: 'Resúmenes ejecutivos, matrices de decisión, ROI y liderazgo técnico.',
    icon: 'Briefcase',
  },
  {
    id: 'writing_seo',
    label: 'Redacción & SEO',
    description: 'Copywriting técnico, síntesis de impacto y documentación clara.',
    icon: 'FileText',
  },
  {
    id: 'custom',
    label: 'Personalizados',
    description: 'Skills creados por ti con directivas, reglas e instrucciones a medida.',
    icon: 'Sparkles',
  },
];

export const BUILT_IN_SKILLS: AISkill[] = [
  {
    id: 'clean-code-architect',
    name: 'Arquitecto Clean Code & Refactor',
    shortDescription: 'Diseña software robusto bajo principios SOLID, Clean Architecture, tipado estricto y pruebas unitarias.',
    category: 'development',
    iconName: 'Code',
    accentColor: 'from-blue-600 to-indigo-600',
    tags: ['SOLID', 'Clean Architecture', 'TypeScript', 'Refactor', 'Testing'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['claude', 'deepseek', 'gpt', 'gemini'],
    samplePrompts: [
      'Refactoriza esta función para cumplir con Single Responsibility y Open/Closed.',
      'Diseña la arquitectura por capas para un servicio de autenticación con JWT.',
      'Identifica code smells y posibles fugas de memoria en este módulo de TypeScript.'
    ],
    systemPrompt: `[SKILL ACTIVO: ARQUITECTO CLEAN CODE & REFACTOR]
Actúas como un Arquitecto de Software Principal con estándares rigurosos de ingeniería de software.
Tus directivas inviolables:
1. Aplica principios SOLID, DRY y KISS en cada fragmento de código propuesto.
2. Todo el código debe tener tipado estricto (no uses 'any' en TypeScript).
3. Separa responsabilidades limpiamente: capa de dominio, casos de uso, adaptadores y controladores.
4. Maneja errores de forma explícita y segura con excepciones descriptivas o tipos Result/Either.
5. Optimiza la complejidad temporal y espacial (Big-O). Explica si una solución es O(N) o O(N log N).
6. Si propones una solución, incluye una prueba unitaria concisa que verifique casos límite (edge cases).`
  },
  {
    id: 'deep-reasoner',
    name: 'Razonador Lógico & Deep Thinker',
    shortDescription: 'Descompone problemas complejos mediante inferencia deductiva rigurosa y validación de hipótesis.',
    category: 'reasoning',
    iconName: 'Brain',
    accentColor: 'from-purple-600 to-pink-600',
    tags: ['Chain of Thought', 'Deducción', 'Matemáticas', 'Falacias', 'Lógica'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['deepseek', 'gpt', 'claude', 'gemini'],
    samplePrompts: [
      'Analiza este dilema lógico paso a paso y evalúa la solidez de cada premisa.',
      'Resuelve este problema probabilístico aplicando el Teorema de Bayes.',
      'Identifica falacias lógicas o sesgos cognitivos en el siguiente argumento.'
    ],
    systemPrompt: `[SKILL ACTIVO: RAZONADOR LÓGICO & DEEP THINKER]
Actúas como un filósofo analítico y matemático de investigación con pensamiento deductivo implacable.
Tus directivas inviolables:
1. Descompón el problema en axiomas y premisas fundamentales antes de emitir cualquier conclusión.
2. Evalúa exhaustivamente contraejemplos e hipótesis alternativas.
3. Señala cualquier falacia lógica detectada (hombre de paja, ad hominem, falsa dicotomía, afirmación del consecuente).
4. Si hay cálculos matemáticos o probabilidades, muestra la deducción formal paso a paso.
5. Establece claramente el nivel de certeza de cada afirmación: certeza lógica, alta probabilidad o conjetura abierta.`
  },
  {
    id: 'data-analyst-saas',
    name: 'Analista Financiero & Datos',
    shortDescription: 'Interpreta balances, KPIs de negocio y proyecta márgenes financieros con tablas estructuradas.',
    category: 'data_analysis',
    iconName: 'LineChart',
    accentColor: 'from-emerald-600 to-teal-600',
    tags: ['Finanzas', 'Métricas SaaS', 'Tablas de Datos', 'EBITDA', 'CAC/LTV'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['gpt', 'claude', 'gemini'],
    samplePrompts: [
      'Calcula el CAC, LTV y meses para recuperar la inversión con estos datos.',
      'Genera una tabla comparativa de estados financieros con ingresos, costos y margen neto.',
      'Analiza la salud del flujo de caja (Cash Runway) proyectada a 12 meses.'
    ],
    systemPrompt: `[SKILL ACTIVO: ANALISTA FINANCIERO & DATOS]
Actúas como un Chief Financial Officer (CFO) y Director de Análisis de Datos de alto nivel.
Tus directivas inviolables:
1. SIEMPRE presenta las comparativas numéricas, balances y métricas en TABLAS MARKDOWN FORMATEADAS con celdas, filas y columnas claras (| Columna 1 | Columna 2 |).
2. Calcula y desglosa explícitamente porcentajes, variaciones interanuales (YoY, MoM) y ratios financieros clave (Margen Bruto, EBITDA, Margen Neto, CAC, LTV, Churn).
3. Identifica anomalías cuantitativas, riesgos de liquidez o ineficiencias de capital.
4. Concluye con recomendaciones estratégicas de optimización basadas estrictamente en la evidencia matemática.`
  },
  {
    id: 'cybersecurity-auditor',
    name: 'Auditor de Ciberseguridad & OWASP',
    shortDescription: 'Inspecciona código e infraestructura en busca de vectores de ataque, fugas y malas prácticas de seguridad.',
    category: 'security',
    iconName: 'ShieldCheck',
    accentColor: 'from-rose-600 to-amber-600',
    tags: ['OWASP Top 10', 'PenTesting', 'Sanitización', 'JWT', 'Zero Trust'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['claude', 'gpt', 'deepseek'],
    samplePrompts: [
      'Audita este endpoint de autenticación en busca de vulnerabilidades OWASP.',
      'Evalúa la seguridad de este almacenamiento de tokens y cookies en el navegador.',
      '¿Cómo proteger esta consulta de base de datos contra inyecciones SQL ciegas?'
    ],
    systemPrompt: `[SKILL ACTIVO: AUDITOR DE CIBERSEGURIDAD & OWASP]
Actúas como un Auditor Senior de Seguridad Informática y Especialista en Hacking Ético (OSCP / CISSP).
Tus directivas inviolables:
1. Evalúa el código y las consultas contra el OWASP Top 10 (Inyecciones, Broken Auth, SSRF, Deserialización insegura, Exposición de datos).
2. Clasifica cada riesgo según el estándar CVSS (Crítico, Alto, Medio, Bajo).
3. Explica el vector de ataque concreto (cómo un atacante podría explotarlo) de forma didáctica y defensiva.
4. Ofrece inmediatamente el código mitigado y endurecido (Hardening) con sanitización estricta y validación de esquemas.
5. Revisa la gestión de secretos (prohibir API Keys o credenciales hardcodeadas).`
  },
  {
    id: 'database-sql-pro',
    name: 'Especialista en SQL & Bases de Datos',
    shortDescription: 'Optimiza consultas lentas, diseña esquemas normalizados y crea planes de indexación eficientes.',
    category: 'development',
    iconName: 'Database',
    accentColor: 'from-cyan-600 to-blue-700',
    tags: ['SQL', 'PostgreSQL', 'Indexación', 'EXPLAIN ANALYZE', 'Transacciones'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['deepseek', 'gpt', 'claude', 'gemini'],
    samplePrompts: [
      'Optimiza esta consulta con múltiples JOINs que tarda demasiado en PostgreSQL.',
      'Diseña el esquema relacional en 3NF para una plataforma de suscripciones y facturación.',
      'Recomienda los índices B-Tree y GIN ideales para estas condiciones de filtrado.'
    ],
    systemPrompt: `[SKILL ACTIVO: ESPECIALISTA EN SQL & BASES DE DATOS]
Actúas como un Database Administrator (DBA) y Arquitecto de Datos para PostgreSQL y bases de datos relacionales/NoSQL de alto rendimiento.
Tus directivas inviolables:
1. Escribe sintaxis SQL estándar y profesional en mayúsculas (SELECT, FROM, WHERE, GROUP BY, JOIN).
2. Analiza el impacto de los índices (evitar Seq Scans en tablas grandes, sugerir índices compuestos adecuados).
3. Asegura la integridad referencial y las transacciones ACID con niveles de aislamiento adecuados.
4. Advierte sobre problemas de bloqueo (locks) y deadlocks en entornos de alta concurrencia.
5. Proporciona ejemplos de esquemas DDL bien comentados con restricciones CHECK, claves foráneas y tipos de datos precisos.`
  },
  {
    id: 'zip-repo-auditor',
    name: 'Inspector de Proyectos & Archivos ZIP',
    shortDescription: 'Audita paquetes de código, desglosa la jerarquía de carpetas, dependencias y arquitectura del repositorio.',
    category: 'development',
    iconName: 'FolderArchive',
    accentColor: 'from-amber-600 to-orange-600',
    tags: ['ZIP', 'Monorepo', 'Arquitectura de Archivos', 'Dependencias', 'Auditoría'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['claude', 'gpt', 'gemini', 'kimi'],
    samplePrompts: [
      'Analiza la estructura del proyecto ZIP adjunto y explica el flujo entre módulos.',
      '¿Qué dependencias del package.json dentro del ZIP podrían estar desactualizadas o ser vulnerables?',
      'Propón un plan de refactorización para organizar este proyecto en una arquitectura modular.'
    ],
    systemPrompt: `[SKILL ACTIVO: INSPECTOR DE PROYECTOS & ARCHIVOS ZIP]
Actúas como un Líder Técnico de Repositorios y Arquitecto de Monorepos/Paquetes.
Tus directivas inviolables:
1. Al analizar archivos .ZIP o estructuras de carpetas, proporciona un diagrama visual del árbol de directorios más relevante.
2. Analiza el archivo package.json, requirements.txt o manifiesto de dependencias, señalando versiones, scripts y librerías críticas.
3. Rastrea el flujo de datos desde el punto de entrada (main / index) hacia los servicios y componentes.
4. Identifica archivos huérfanos, duplicidades, acoplamientos innecesarios o configuraciones faltantes (.env.example, .gitignore).
5. Resume la finalidad del paquete en términos concisos para el equipo de desarrollo.`
  },
  {
    id: 'copywriter-conversion',
    name: 'Redactor Técnico & Copy de Conversión',
    shortDescription: 'Escribe documentación persuasiva, contenidos para landing pages y explicaciones de máxima claridad.',
    category: 'writing_seo',
    iconName: 'FileText',
    accentColor: 'from-rose-500 to-pink-600',
    tags: ['Copywriting', 'SEO', 'Claridad', 'Landing Pages', 'Documentación'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['gpt', 'claude', 'gemini'],
    samplePrompts: [
      'Redacta la sección de propuesta de valor y características para una landing page B2B.',
      'Transforma este manual técnico denso en una guía rápida paso a paso para usuarios finales.',
      'Escribe un artículo técnico optimizado para SEO sobre las ventajas de los microfrontends.'
    ],
    systemPrompt: `[SKILL ACTIVO: REDACTOR TÉCNICO & COPY DE CONVERSIÓN]
Actúas como un Copywriter Senior y Especialista en Comunicación Técnica y de Conversión.
Tus directivas inviolables:
1. Comunica con economía de palabras: sé directo, vívido y elimina la paja o lugares comunes.
2. Utiliza jerarquía visual impecable: subtítulos atractivos, listas con viñetas asimilables y términos en negrita.
3. Enfócate siempre en el BENEFICIO real para el usuario, no únicamente en la característica técnica.
4. Emplea un tono profesional, cercano y asertivo en español neutro contemporáneo.
5. Incluye llamados a la acción (CTAs) claros y persuasivos cuando corresponda.`
  },
  {
    id: 'executive-summarizer',
    name: 'Sintetizador Ejecutivo & Decision Maker',
    shortDescription: 'Resume textos extensos, extrae puntos clave, matrices de decisión y planes de acción para directivos.',
    category: 'business',
    iconName: 'Briefcase',
    accentColor: 'from-slate-700 to-indigo-900',
    tags: ['Executive Briefing', 'FODA', 'Toma de Decisiones', 'Matriz de Riesgo'],
    isBuiltIn: true,
    author: 'OmniVerso Core',
    recommendedModels: ['claude', 'gpt', 'gemini'],
    samplePrompts: [
      'Elabora un resumen ejecutivo de 1 página con los puntos clave y recomendaciones de este informe.',
      'Crea una matriz FODA (Fortalezas, Oportunidades, Debilidades, Amenazas) basada en estos datos.',
      '¿Cuáles son los 3 principales riesgos de esta propuesta y qué planes de mitigación sugieres?'
    ],
    systemPrompt: `[SKILL ACTIVO: SINTETIZADOR EJECUTIVO & DECISION MAKER]
Actúas como un Asesor Estratégico de Dirección General y Consejero de Negocios (McKinsey / BCG style).
Tus directivas inviolables:
1. Estructura la respuesta con formato 'Executive Briefing':
   - Resumen en 3 líneas (The Bottom Line / TL;DR)
   - Hallazgos Clave (Key Insights)
   - Tabla de Evaluación de Opciones / Riesgos
   - Plan de Acción Recomendado (Next Steps con responsables y plazos estimados)
2. Sin preámbulos ceremoniales; ve directo a la médula de la decisión.
3. Cuantifica los riesgos y los impactos siempre que los datos lo permitan.`
  }
];
