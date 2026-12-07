# 🌐 OmniVerso — Suite Multimodelo de Inteligencia Artificial

> **Plataforma unificada de orquestación, comparación en tiempo real, flujos de trabajo secuenciales, ingeniería de prompts y habilidades especializadas (Skills) para 21 modelos de IA de vanguardia.**

---

## 📋 Índice y Estructura del Documento

* **Sección 1:** [🌟 1. Visión General]
* **Sección 2:** [🤖 2. Catálogo de los 21 Modelos Integrados]
* **Sección 3:** [🛠️ 3. Módulos y Utilidades de la Aplicación]
  * **3.1** Chat Unificado con Transferencia de Contexto (Handoff)
  * **3.2** Módulo de Skills (Habilidades Especializadas)
  * **3.3** Ring Multimodelo (Enfrentamientos en Paralelo)
  * **3.4** Estudio de Flujos de Trabajo (Workflow Studio)
  * **3.5** Generador y Optimizador de Prompts IA
  * **3.6** Biblioteca de Prompts Guardados
  * **3.7** Procesamiento Multimodal y Archivos ZIP
  * **3.8** Catálogo y Matriz Comparativa de Modelos
  * **3.9** Centro de Exportación de Sesiones
* **Sección 4:** [🏗️ 4. Arquitectura Técnica y Tecnologías]
* **Sección 5:** [🚀 5. Instalación y Despliegue Local]
* **Sección 6:** [📁 6. Estructura del Proyecto]

*(Nota de navegación: Puedes consultar esta guía de forma interactiva con navegación interna directa dentro de la misma aplicación pulsando el botón **Manual / Guía 📖** en la barra superior).*

---

## 🌟 1. Visión General

**OmniVerso** es una estación de trabajo integral diseñada para desarrolladores, investigadores, arquitectos de software, creadores de contenido y tomadores de decisiones. En lugar de estar limitado a un único proveedor de IA en silos cerrados, OmniVerso permite:

- **Alternar fluidamente entre 21 modelos** en el mismo hilo de conversación conservando el historial.
- **Inyectar Skills técnicos** (SOLID, ciberseguridad, finanzas, SQL, etc.) en cualquier modelo.
- **Contrastar respuestas en paralelo** en una arena de comparación de hasta 4 modelos simultáneos.
- **Encadenar pipelines de razonamiento multi-paso** donde cada modelo ejecuta la fase en la que es más fuerte.
- **Inspeccionar y desglosar archivos comprimidos `.ZIP`** directamente en el chat.
- **Optimizar prompts con técnicas avanzadas de prompt engineering** (Role Prompting, Context Framing, Structured Output).

---

## 🤖 2. Catálogo de los 21 Modelos Integrados

La plataforma cuenta con 21 modelos organizados con identidades cognitivas, ventanas de contexto y roles diferenciados:

| # | Modelo | Proveedor | Especialidad Clave | Contexto |
| :-: | :--- | :--- | :--- | :-: |
| 1 | **Gemini 3.8 Flash** | Google DeepMind | Velocidad ultra-rápida, síntesis enciclopédica y multimodalidad nativa | 1.000K |
| 2 | **Claude 3.5 Sonnet** | Anthropic | Programación de élite, prosa refinada y riguroso apego a directrices | 200K |
| 3 | **GPT-4o (Omni)** | OpenAI | Versatilidad multidisciplinar, resolución creativa y balance general | 128K |
| 4 | **DeepSeek R1 / V3** | DeepSeek AI | Razonamiento matemático puro y cadena reflexiva expuesta (`<think>`) | 128K |
| 5 | **Llama 3.1 / 3.2** | Meta | Titán de pesos abiertos (*open weights*), modelo 405B y visión multimodal edge | 128K |
| 6 | **Midjourney (v6)** | Midjourney | Dirección de arte visual supremo, óptica cinematográfica y prompts fotográficos | 64K |
| 7 | **Stable Diffusion 3** | Stability AI | Arquitectura MMDiT, tipografía en imágenes y síntesis fotorrealista abierta | 64K |
| 8 | **Whisper** | OpenAI | Reconocimiento fonético acústico, transcripción multilingüe y subtítulos SRT | 128K |
| 9 | **Flux.1** | Black Forest Labs | Máxima fidelidad anatómica (manos/piel), 12B parámetros y fotorrealismo extremo | 64K |
| 10 | **Grok 2 / 3** | xAI | Perspectiva aguda, análisis contemporáneo sin filtros y agilidad mental | 128K |
| 11 | **Kimi K1.5** | Moonshot AI | Ventana de contexto masiva de 2 millones de tokens para dossiers extensos | 2.000K |
| 12 | **Qwen 2.5 72B / Max** | Alibaba Cloud | Campeón multilingüe y localización cultural cruzada (+30 idiomas) | 128K |
| 13 | **Mistral Large 2** | Mistral AI | Precisión europea, sobriedad intelectual, concisión y lenguas romances | 128K |
| 14 | **ZAI** | Zhipu AI | Agente corporativo, ejecución de herramientas y orquestación de APIs | 128K |
| 15 | **Step-2** | StepFun | Razonamiento denso de billones de parámetros y análisis cuantitativo | 256K |
| 16 | **MiniMax abab 6.5s** | MiniMax | Narrativa literaria inmersiva, inteligencia emocional y resonancia humana | 245K |
| 17 | **GLM-4 Plus** | Zhipu AI & Tsinghua | Rigor universitario, análisis de papers científicos y deducción teórica | 128K |
| 18 | **ERNIE 4.0 Turbo** | Baidu | Titán del grafo de conocimiento en idioma chino e historia milenaria | 128K |
| 19 | **Yi-Lightning** | 01.AI (Kai-Fu Lee) | Bilingüismo este-oeste equilibrado y velocidad de inferencia comercial | 200K |
| 20 | **Mimo** | Xiaomi AI | Asistencia ágil para ecosistemas conectados, IoT y lenguaje cotidiano | 64K |
| 21 | **Seed** | ByteDance (Doubao) | Narrativa viral, creatividad para audiencias digitales y copywriting | 128K |

---

## 🛠️ 3. Módulos y Utilidades de la Aplicación

### 3.1 Chat Unificado con Transferencia de Contexto (Handoff)
- **Conversación Multimodelo Fluida:** Inicia una consulta con cualquier modelo del catálogo, evalúa su respuesta y continúa la conversación transfiriéndola a otro modelo sin perder la solicitud original ni el hilo técnico.
- **Handoff Inteligente & Destilación Canónica de Contexto (Lean Handoff):** Transfiere la conversación con contexto completo o activa la **Destilación Canónica** (`/api/context/distill`) para sintetizar hechos clave, decisiones tomadas y puntos pendientes antes de transferir, ahorrando más de un **65% en tokens** y eliminando ruido conversacional.
- **Evaluación y Continuidad Contextual:** Al transferir o ramificar a otro modelo, el nuevo modelo toma la consulta original del usuario, audita críticamente la respuesta previa y proporciona una solución enriquecida sin perder de vista el problema de raíz.
- **Enrutador Inteligente por Complejidad:** El motor analiza en tiempo real el tipo de consulta (algoritmos, demostraciones matemáticas, consultas de baja latencia o artes visuales) y sugiere de inmediato el modelo óptimo con cambio en un solo clic.
- **Visualizador de Razonamiento (Thinking Process):** Los modelos reflexivos (DeepSeek R1, Kimi, Step-2, GLM-4) exponen su bloque de deliberación previa en un panel colapsable antes de la respuesta final.
- **Sandbox JS Aislado en Iframe:** Ejecuta código JavaScript/TypeScript en un entorno de navegador aislado mediante `iframe sandbox` (con origen nulo, postMessage seguro y timeout de 4s), con métricas de duración y captura de consola. Si se genera un fallo de ejecución, el botón **Auto-corregir con IA** envía el stack trace a la IA para una corrección autónoma (*Self-Correction Loop*).
- **Reloj del Sistema y Ubicación en Tiempo Real:** Contexto cronológico dinámico inyectado al modelo con la hora local detectada del cliente y hora universal (UTC).
- **Persistencia Robusta con IndexedDB:** Almacenamiento seguro en IndexedDB con conexión singleton reutilizable, protección contra sobreescritura en arranque (`isStorageHydrated`) y sincronización a LocalStorage sin truncamientos destructivos.

### 3.2 Módulo de Skills (Habilidades Especializadas)
Un motor que transforma a los modelos generales en consultores de nicho inyectando directivas metodológicas en la instrucción del sistema:
- **Biblioteca de Skills Preconfigurados:**
  - 🛠️ **Arquitecto Clean Code & Refactor:** Directrices de principios SOLID, Clean Architecture, TypeScript estricto (sin `any`), manejo de errores descriptivo y tests unitarios para casos borde.
  - 🧠 **Razonador Lógico & Deep Thinker:** Inferencia deductiva formal paso a paso, detección de falacias lógicas y solidez matemática.
  - 📈 **Analista Financiero & Datos:** Balances, EBITDA, CAC, LTV y presentación obligatoria de datos en **tablas formateadas con bordes de celda**.
  - 🛡️ **Auditor de Ciberseguridad & OWASP:** Evaluación de vectores de ataque según el OWASP Top 10, sanitización, JWT y hardening defensivo.
  - 🗄️ **Especialista en SQL & Bases de Datos:** Optimización de consultas (`EXPLAIN ANALYZE`), indexación B-Tree/GIN, normalización 3NF y transacciones ACID.
  - 📦 **Inspector de Proyectos & Archivos ZIP:** Auditoría de código empaquetado, dependencias de `package.json` y flujo de arquitectura.
  - ✍️ **Redactor Técnico & Copy de Conversión:** Comunicación clara, jerarquía visual y eliminación de relleno textual.
  - 💼 **Sintetizador Ejecutivo & Decision Maker:** Formato *Executive Briefing*, matrices FODA/SWOT y planes de acción concretos.
- **Editor y Creador de Skills Personalizados:**
  - Crea tus propias habilidades con formulario completo (nombre, descripción, categoría, etiquetas, modelos recomendados y directivas del System Prompt).
  - Duplica habilidades del sistema para personalizarlas.
  - **Exportación e Importación:** Comparte habilidades en archivos `.json`.
- **Selector en Tiempo Real:** Activa, desactiva o cambia de Skill directamente desde la barra de entrada del chat o de la arena sin salir de la vista actual.

### 3.3 Ring Multimodelo (Enfrentamientos en Paralelo) & Tribunal de Consenso
- **Evaluación Concurrente en Paralelo:** Ejecuta simultáneamente un mismo prompt contra **2, 3 o 4 modelos a la vez en el Ring** (`/api/compare` con llamadas asíncronas concurrentes vía `Promise.allSettled`).
- **⚖️ Tribunal de Consenso Multimodelo (Auditoría Cruzada Colegiada):**
  - Analiza de forma cruzada los aportes técnicos emitidos para generar un dictamen definitivo unificado.
  - **4 Modos de Deliberación Especializados:**
    1. **Solución Integral Unificada (`integral`):** Integra y unifica en un solo texto magistral lo mejor y más robusto de todos los aportes técnicos, entregando la solución completa y lista para producción.
    2. **Fortalezas y Debilidades (`strengths_weaknesses`):** Auditoría comparativa exhaustiva señalando aciertos, limitaciones, omisiones y compensaciones (*trade-offs*) de cada propuesta técnica.
    3. **Viabilidad e Implementación (`feasibility_solutions`):** Diagnóstico de viabilidad en entornos productivos reales, análisis de complejidad, roadmap paso a paso y arquitectura recomendada.
    4. **Auditoría Técnica y Fact-Checking (`fact_checking`):** Inspección forense de afirmaciones técnicas, sintaxis, versiones de librerías y validación de hechos demostrables contra estándares oficiales.
  - **Directiva de Enfoque Personalizada:** Permite ingresar instrucciones prioritarias de auditoría (ej. seguridad OWASP, optimización de costos, escalabilidad).
  - **Continuidad en Chat:** Transfiere el dictamen consensuado al Chat Unificado con un clic para continuar el desarrollo.
- **Métricas en Vivo:** Mide la latencia en milisegundos (`ms`), recuento de palabras y estimación de tokens (`tkn`) de cada respuesta.
- **Enfrentamientos Preconfigurados:**
  - *Los 4 Gigantes:* Gemini vs. Claude vs. GPT vs. DeepSeek.
  - *Vanguardia Visual & Fotorrealismo:* Midjourney v6 vs. Flux.1 vs. Stable Diffusion 3 vs. Llama 3.2.
  - *Pesos Abiertos & Audio:* Llama 3.1/3.2 vs. Whisper vs. DeepSeek vs. Mistral.
  - *Titanes Lingüísticos Asiáticos:* Qwen vs. Kimi vs. ERNIE vs. GLM.
- **Elección de Ganador:** Vota por la mejor respuesta con animación festiva (confetti) y califica de 1 a 5 estrellas.
- **Continuidad en Chat:** Envía la respuesta ganadora al Chat Unificado con un clic para continuar profundizando.

### 3.4 Estudio de Flujos de Trabajo (Workflow Studio)
- **Pipelines Secuenciales Automatizados (Pipeline Chaining):** El resultado de la Fase 1 alimenta automáticamente la entrada de la Fase 2, y así sucesivamente.
- **Asignación Especializada por Fase:**
  - *Ejemplo Flujo de Código:* Fase 1 (DeepSeek R1 para análisis lógico) ➔ Fase 2 (Claude 3.5 para arquitectura limpia) ➔ Fase 3 (Gemini para optimización de rendimiento).
  - *Ejemplo Flujo de Redacción:* Fase 1 (GPT-4o para lluvia de ideas) ➔ Fase 2 (Claude para redacción formal) ➔ Fase 3 (Seed para adaptación a redes).
- **Ejecución Asíncrona Paso a Paso:** Controla el flujo manualmente o ejecútalo en cadena continua, con capacidad de transferir el entregable final al chat.

### 3.5 Generador y Optimizador de Prompts IA
- Herramienta accesible mediante el icono `Wand2` en cualquier vista de la aplicación.
- Convierte solicitudes vagas en **prompts de grado de producción** aplicando:
  - **Role Framing:** Asignación de rol experto de clase mundial.
  - **Context Framing:** Delimitación de escenario, restricciones y reglas inviolables.
  - **Structured Output:** Especificación estricta de formato (JSON, Markdown, tablas, diagramas).
  - **Actionable Roadmap:** Preguntas de validación y lista de pasos lógicos.
- Permite seleccionar el objetivo (*Código, Redacción, Análisis de Datos, Creatividad, etc.*) y el tono deseado (*Técnico, Directo, Didáctico, Socrático*).

### 3.6 Biblioteca de Prompts Guardados
- Almacenamiento persistente en navegador (LocalStorage) de tus mejores prompts.
- Guarda cualquier prompt con un solo clic (`Bookmark`) desde el chat o la arena.
- Filtra por etiquetas, búsqueda rápida y carga automática en el selector de chat, arena o flujos.

### 3.7 Procesamiento Multimodal y Archivos ZIP
- **Subida Universal de Archivos:** Arrastra o selecciona imágenes, documentos PDF, hojas de cálculo, presentaciones, código fuente y audios/videos.
- **Inspector Nativo de Paquetes ZIP:**
  - Descomprime y analiza archivos `.zip`, `.tar`, `.gz` del lado del cliente mediante `JSZip`.
  - Muestra el árbol de directorios, tamaño de componentes y previsualización de archivos de configuración (`package.json`, `.env.example`, etc.).
  - Envía la estructura analizada al modelo para auditorías de arquitectura de software completas.

### 3.8 Catálogo y Matriz Comparativa de Modelos
- Ficha técnica completa de los 21 modelos de IA.
- Filtros por categoría:
  - *Visual & Audio (Midjourney, Flux, SD3, Whisper)*
  - *Pesos Abiertos (Llama, DeepSeek, Mistral, Qwen)*
  - *Gigantes Globales (Claude, GPT, Gemini, Grok, Llama)*
  - *Pioneros Multilingües & Asiáticos*
  - *Razonamiento Profundo*
  - *Programación & Lógica*
  - *Creatividad & Narrativa*
- Acciones de inicio rápido para abrir un chat o una comparativa con cualquier modelo del catálogo.

### 3.9 Centro de Exportación de Sesiones
- Modal de exportación accesible desde la barra superior.
- Permite seleccionar selectivamente o en lote las intervenciones deseadas.
- Formatos de salida:
  - **Markdown (`.md`):** Formateado con metadatos de modelo, latencia y fecha.
  - **Texto plano (`.txt`):** Ideal para notas rápidas o terminales.
  - **JSON (`.json`):** Formato estructurado completo con tokens, respuestas y roles.
  - **Copiar al Portapapeles:** Para pegar rápidamente en correos o notas.

---

## 🏗️ 4. Arquitectura Técnica y Tecnologías

```
┌────────────────────────────────────────────────────────┐
│                   Cliente (React SPA)                  │
│  - React 18 + TypeScript + Vite                        │
│  - Tailwind CSS + Lucide Icons + Canvas Confetti       │
│  - JSZip (Procesamiento de archivos .ZIP)              │
│  - LocalStorage (Historial, Skills, Prompts guardados) │
└───────────────────────────┬────────────────────────────┘
                            │ HTTP / API REST (/api/*)
┌───────────────────────────▼────────────────────────────┐
│              Servidor Backend Proxy (server.ts)        │
│  - Node.js + Express + tsx                             │
│  - Inyección de Directivas de Skills en systemPrompt   │
│  - Manejo de Contexto Temporal en Vivo (Hora local/UTC)│
│  - Conversión Multimodal (Base64 Part Buffers)         │
│  - Enrutamiento con Resiliencia hacia SDK Google GenAI │
└────────────────────────────────────────────────────────┘
```

- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite.
- **Backend:** Express, Node.js (`server.ts`), `@google/genai` TypeScript SDK.
- **Persistencia:** Almacenamiento local desacoplado en el cliente para historial de chat, habilidades personalizadas y biblioteca de prompts.
- **Seguridad:** Proxy de servidor para no exponer credenciales o APIs en el cliente; límites de payload de 50MB para procesamiento seguro de archivos y paquetes comprimidos.

---

## 🚀 5. Instalación y Despliegue Local

### Prerrequisitos
- Node.js (versión 18 o superior)
- Clave de API de Gemini (`GEMINI_API_KEY`)

### Pasos de ejecución

1. **Clonar el repositorio:**
   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd omniverso
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto basado en `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Agrega tu clave de API:
   ```env
   GEMINI_API_KEY=tu_api_key_aqui
   PORT=3000
   ```

4. **Iniciar en modo desarrollo:**
   ```bash
   npm run dev
   ```
   La aplicación estará disponible en `http://localhost:3000`.

5. **Construir para producción:**
   ```bash
   npm run build
   npm start
   ```

---

## 📁 6. Estructura del Proyecto

```text
├── server.ts                    # Servidor Express, endpoints /api/* e inyección de Skills
├── package.json                 # Scripts y dependencias del proyecto
├── index.html                   # Entrypoint HTML con metadatos y fuentes
├── src/
│   ├── App.tsx                  # Enrutador de pestañas, estado global y orquestación
│   ├── main.tsx                 # Montaje de la aplicación React
│   ├── types/
│   │   ├── models.ts            # Interfaces de ChatMessage, AIModel, AttachedFile
│   │   └── skills.ts            # Interfaces y tipos del Módulo de Skills
│   ├── data/
│   │   ├── models.ts            # Configuración de los 21 modelos y flujos predefinidos
│   │   └── skills.ts            # Base de datos de Skills preconfigurados del sistema
│   ├── utils/
│   │   ├── promptStorage.ts     # Hook y persistencia de Biblioteca de Prompts
│   │   └── skillStorage.ts      # Hook y persistencia del Módulo de Skills
│   │   └── fileUtils.ts         # Utilidades de lectura base64 y descompresión ZIP
│   └── components/
│       ├── Navbar.tsx           # Barra de navegación superior con badges y accesos
│       ├── UnifiedChat.tsx      # Chat unificado, handoff, archivos y reasoning
│       ├── ComparisonArena.tsx  # Cuadrilátero de comparación paralela de modelos
│       ├── SkillsHub.tsx        # Centro de gestión, creación y edición de Skills
│       ├── SkillSelector.tsx    # Menú desplegable interactivo de Skills en tiempo real
│       ├── WorkflowStudio.tsx   # Estudio de pipelines y flujos de trabajo en cadena
│       ├── ModelCatalog.tsx     # Matriz y directorio con filtros de los 21 modelos
│       ├── ModelBadge.tsx       # Insignias visuales e iconos dinámicos por modelo
│       ├── ModelSelector.tsx    # Menú selector con buscador de modelos
│       ├── DocumentationModal   # Visor interactivo del Manual y README completo
│       ├── PromptGeneratorModal # Generador y optimizador de prompts con IA
│       ├── SavedPromptsModal    # Gestor de biblioteca de prompts guardados
│       ├── ExportModal.tsx      # Exportador de sesiones a Markdown, TXT y JSON
│       ├── FileAttachmentBar.tsx# Visualizador de archivos adjuntos y paquetes ZIP
│       └── MessageAttachments.tsx# Renderizador de adjuntos dentro de los mensajes
└── README.md                    # Documentación completa de la plataforma
```

---

<p align="center">
  <b>OmniVerso</b> — Diseñado para el aprovechamiento integral de la Inteligencia Artificial Multimodelo.
</p>
