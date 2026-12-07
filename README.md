# OmniVerso V3.0.6 — Smart Renderer para Windows

Basada en V2. Requiere Node.js 22.13 o posterior (24 LTS recomendado), Ollama y modelos locales. No incluye binarios ni pesos. Cierre V2 antes de iniciar. Extraiga en carpeta independiente. Ejecute Preparar.cmd (Internet para npm), luego Iniciar.cmd. Abra http://127.0.0.1:3000. Si el puerto está ocupado, cierre la instancia anterior o cambie PORT en .env. Si Ollama no está disponible, inícielo y use Reintentar conexión. No se requiere Gemini ni API key.

## Cambios
- Catálogo de modelos de /api/tags; excluye modelos marcados como remotos/cloud o sin tamaño. Servidor Ollama fijo en loopback. Se retiró el SDK Gemini. No es un aislamiento de red del proceso Ollama; para garantía offline desconecte Internet o bloquee salida con firewall.
- Chat con modelo real y skill independiente. Streaming NDJSON y cancelación del envío principal; otras operaciones conservan respuesta completa. Comparación y tribunal usan IDs reales; inferencias en cola para evitar cargar varios modelos grandes simultáneamente. Tribunal usa modelo auxiliar configurado como juez (puede coincidir con un participante).
- Configuración local: modelo auxiliar, temperatura, estado de conexión, actualización de catálogo mediante recarga. El selector original elige el modelo del chat. SQLite en data/omniverso.sqlite; historial, selección, prompts, skills y estado de arena/tribunal se sincronizan con almacenamiento de navegador. Copia JSON desde Configuración local. Importación combina claves y reemplaza las incluidas. No incluye modelos ni archivos externos. Cierre el servidor antes de copiar el archivo SQLite.
- Para semipportable: extraiga ZIP oficial de Node.js Windows x64 en runtime/ de forma que runtime/node.exe y runtime/npm.cmd existan. Prepare una vez; copie carpeta completa incluyendo node_modules, dist, runtime y data a otro Windows de arquitectura compatible. Ollama debe estar instalado/ejecutándose aparte. No se incluyen binarios. No copie datos sensibles sin protección.
- Se eliminó @types/jszip y se difiere carga de App hasta conectar. No se midió rendimiento ni tamaño final.

## Pruebas pendientes
Se verificó sintaxis TypeScript mediante transpileModule (no comprobación de tipos) y operación SQLite básica en Node 22.16 Linux. No se pudo instalar npm por ausencia de caché/registro accesible. No se verificó compilación Vite, Windows, Ollama real, cancelación, migración o todos los módulos. Los textos de ayuda, recomendaciones históricas de skills y algunos filtros/presets heredados pueden aún mencionar modelos anteriores; no representan conexiones reales. Los adjuntos binarios distintos de imágenes siguen sin soporte directo. La interfaz de comparación y tribunal no tiene streaming visible ni cancelación propia. Los datos de V2 en el mismo origen del navegador pueden migrar al primer inicio; conserve copia previa. No se garantiza portabilidad autónoma ni funcionamiento completo hasta probar.

## Prueba sugerida
1. Preparar.cmd; Iniciar.cmd; comprobar consola y catálogo.
2. Chat Gemma 3, luego otro modelo; verificar ollama ps durante inferencia.
3. Detener generación del chat; comprobar respuesta parcial.
4. Comparar dos modelos y generar tribunal; probar skills, prompts, workflows.
5. Exportar copia, reiniciar y verificar historial; importar en instalación de prueba.
6. Desconectar Internet y repetir chat. Confirmar que no aparece glm-5.2:cloud.


Consulta CAMBIOS_3.0.6.md para novedades y límites de validación.

## V3.1.0 — Local AI Tools

Ejecute `Preparar.cmd` y, por separado, `PrepararHerramientas.cmd` (Python 3.11/3.12 con lanzador `py`, acceso a pip para instalar SymPy). Luego `Iniciar.cmd`. La pestaña Herramientas incluye calculadora, SymPy, Python restringido, SQL temporal y gráficas. Puede usar `OMNIVERSO_PYTHON` para indicar un intérprete con SymPy instalado. No se envían datos a servicios externos durante la ejecución.

Ejemplos: `120+180+75+90+35`, `solve(Eq(x**2-4,0),x)`, `integrate(x**2,(x,0,2))`. Python admite asignaciones, print y funciones permitidas; no admite imports, atributos, bucles ni acceso a archivos. SQL usa una base en memoria por solicitud, no la base de conversaciones. El proceso tiene límite de 15 segundos y salida limitada; no constituye un sandbox de sistema operativo ni garantiza límites de memoria. No ejecutar entradas hostiles. Las herramientas se activan manualmente, no mediante llamadas automáticas de Ollama. Comparación manual exacta o numérica, no equivalencia simbólica general. Gráficas de categorías con valores no negativos; dispersión usa índice como eje X. XLSX conserva celdas textuales de tablas del chat como texto; resultados SQL numéricos conservan tipo. 

Pruebas locales: `python tools/test_local_tools.py` (con SymPy instalado) y `npm test`. Compilación Vite y pruebas visuales pendientes en Windows.

## V3.1.1
Consultar [CAMBIOS_3.1.1.md](CAMBIOS_3.1.1.md) para instalación, cambios y límites.

## V3.2.0
Consultar [CAMBIOS_3.2.0.md](CAMBIOS_3.2.0.md).

## V3.2.2
Consultar [CAMBIOS_3.2.2.md](CAMBIOS_3.2.2.md).

## V3.2.3
Consultar [CAMBIOS_3.2.3.md](CAMBIOS_3.2.3.md).

## V3.2.4
Consultar [CAMBIOS_3.2.4.md](CAMBIOS_3.2.4.md). Historial local de herramientas: últimos 30 resultados, guardados en el navegador; puede borrarse o exportarse. No se guardan automáticamente los códigos fuente en este historial.

## V3.2.5 — Procedencia y trazabilidad
- El chat recibe metadatos separados del texto de Ollama. Una afirmación del modelo no acredita ejecución. Las respuestas históricas sin metadatos se muestran sin registro verificable.
- Las herramientas del backend registran identificador, motor, fecha, duración y estado en SQLite (tabla execution_audit, máximo 500 registros). No se guarda el código en este registro; se conserva un hash del resultado cuando existe. El registro se consulta y borra desde Herramientas locales. Es independiente del historial del navegador y de la copia JSON de estado; respaldar SQLite con la aplicación detenida.
- Comparación literal o numérica (tolerancia absoluta 1e-9) disponible en la calculadora/SymPy; el backend también devuelve comparación si se proporciona expected al ejecutar. No demuestra equivalencia simbólica ni veracidad general.
- Preparación RAG: metadatos separados del contenido, identificadores y registro persistente; no incluye indexación ni búsqueda documental todavía.
- Instalar en carpeta nueva: Preparar.cmd, PrepararHerramientas.cmd si corresponde, Iniciar.cmd. Para migrar datos, detener ambas versiones y copiar la carpeta data completa. No sobrescribir una base activa.
- Pruebas: npm test y python -m unittest discover -s tools -p "test_*.py". Validar compilación y ejecución en Windows.
- Límites: registro local no firmado, no resistente a manipulación por el propietario del equipo; no certifica exactitud de IA. Gráficas y JavaScript del navegador no son ejecuciones certificadas por el backend. La interfaz de comparación y flujos conserva su presentación previa; la API de generación devuelve procedencia.

## V3.3.0 — Biblioteca documental y RAG local

En Windows, ejecute `Preparar.cmd`, `PrepararHerramientas.cmd`, `ollama pull nomic-embed-text` y `Iniciar.cmd`. Abra Biblioteca, cargue documentos, seleccione uno o varios, elija un modelo generativo y consulte. El modelo de embeddings no aparece como modelo de chat. Se conservan las herramientas anteriores y la base SQLite; para migrar, cierre la aplicación anterior y copie su carpeta data (incluidos archivos WAL/SHM si existen) tras respaldarla.

Formatos: PDF con texto (pypdf), DOCX (párrafos y tablas), XLSX (valores almacenados por hoja/fila), CSV, TXT, MD y JSON UTF-8. No hay OCR ni evaluación de fórmulas Excel. Máximo 10 MB por archivo, 50 documentos, 2000 fragmentos por documento. Fragmentos de 1050 caracteres con solapamiento de 150; búsqueda coseno, hasta 4 resultados con umbral inicial 0.35. Estos parámetros son heurísticos. El índice guarda texto extraído y vectores en SQLite; reindexar utiliza el texto guardado, no el archivo original. Eliminar quita registros activos, no garantiza borrado forense ni de respaldos.

El chat documental está en Biblioteca, separado del historial del chat general. Muestra referencias numeradas, texto recuperado, similitud y duración; las citas generadas por IA pueden ser incorrectas. Los documentos se tratan como datos no confiables; la instrucción de sistema mitiga, pero no elimina, la inyección de prompts. No se habilitan herramientas en la consulta RAG. Las solicitudes se envían únicamente a Ollama en loopback; la instalación inicial descarga dependencias y modelos. El procesamiento es local, no implica cifrado en reposo. No hay streaming ni cancelación RAG en esta versión.

Pruebas: `npm test`, `.venv\Scripts\python.exe -m unittest discover -s tools -p test_local_tools.py`. Validar en Windows carga, consulta, fuentes, reinicio, eliminación y reindexación. Compilación Vite y Ollama real pendientes de verificación en entorno Windows.
