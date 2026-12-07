# OmniVerso Local 3.3.0 para Windows

OmniVerso es una aplicación de escritorio en navegador que usa modelos locales de **Ollama**. Esta versión incorpora una biblioteca para consultar documentos propios y conserva el chat, la comparación de modelos y las herramientas de la edición anterior.

## Qué puedes hacer

| Módulo | Función |
| --- | --- |
| Chat local | Elegir un modelo instalado, usar habilidades sin cambiar de modelo y recibir respuestas en tiempo real con opción de detenerlas. |
| Comparación y tribunal | Comparar las respuestas de modelos instalados y pedirle a un modelo auxiliar que las evalúe. |
| Biblioteca documental | Cargar documentos, seleccionar las fuentes y hacer preguntas. Muestra fragmentos recuperados, referencias y similitud. Permite reindexar o eliminar documentos. |
| Herramientas locales | Usar calculadora, SymPy, Python restringido, SQL temporal y gráficas desde la interfaz. |
| Datos y trazabilidad | Conservar el historial y la biblioteca localmente, respaldar el estado y consultar el registro de ejecuciones de herramientas del backend. |

## Instalar y arrancar

**Requisitos:** Windows, Node.js 22.13 o superior con soporte para `node:sqlite` (se recomienda Node.js 24 LTS), Ollama y al menos un modelo generativo local. Para la biblioteca y las herramientas, instala también Python 3.11 o 3.12 con el lanzador `py`.

1. Ejecuta [`Preparar.cmd`](Preparar.cmd). Instala las dependencias, ejecuta las pruebas y compila la interfaz.
2. Para usar la biblioteca o las herramientas, ejecuta [`PrepararHerramientas.cmd`](PrepararHerramientas.cmd). Para la biblioteca, descarga además el modelo de indexación: `ollama pull nomic-embed-text`.
3. Con Ollama en funcionamiento, ejecuta [`Iniciar.cmd`](Iniciar.cmd) y abre <http://127.0.0.1:3000>. Selecciona un modelo generativo instalado. `nomic-embed-text` solo indexa y busca contenido; no es un modelo de chat.
4. Si el puerto está ocupado, cierra la otra instancia o cambia `PORT` en tu archivo local `.env`.

La instalación inicial necesita Internet para descargar dependencias y modelos. El repositorio no incluye binarios ni pesos. La aplicación se comunica con Ollama en el mismo equipo y no requiere una clave de Gemini u OpenAI.

## Uso diario

1. **Chat:** selecciona un modelo local, escribe tu consulta y envíala. Puedes elegir una habilidad para orientar la respuesta y usar **Detener** si no quieres esperar a que termine.
2. **Comparación:** selecciona los modelos que quieres contrastar y envía la misma consulta a todos. Para el tribunal, configura un modelo auxiliar que revise las respuestas.
3. **Herramientas locales:** abre la herramienta que necesites y ejecútala desde la interfaz. El SQL trabaja sobre una base temporal, no sobre el historial. El Python restringido no es un entorno aislado del sistema: no lo uses para ejecutar código de origen desconocido.
4. **Biblioteca:** sigue los pasos de la sección siguiente. El chat documental es independiente del chat general y no tiene streaming ni cancelación propia.

## Consultar un documento

Abre **Biblioteca**, carga un archivo, selecciónalo como fuente y escribe la pregunta. Se admiten PDF con texto, DOCX, XLSX, CSV, TXT, Markdown y JSON. No hay OCR para PDF escaneados ni recálculo de fórmulas de Excel. Límite: 10 MB por archivo, 50 documentos y 2.000 fragmentos por documento. Revisa los fragmentos citados antes de confiar en una respuesta.

La base `data/omniverso.sqlite` guarda el texto extraído y su índice sin cifrado en reposo. Cierra la aplicación antes de copiar la carpeta `data/` para respaldarla o migrarla. No subas esa carpeta a Git si contiene documentos o historial de uso.

## Novedades de la versión 3.3.0

- Añade la biblioteca documental y un chat separado que responde con los documentos seleccionados.
- Extrae y divide el texto en fragmentos, los indexa con `nomic-embed-text` y guarda el índice en SQLite.
- Muestra los fragmentos recuperados, su similitud, las referencias y el tiempo de respuesta. Si no hay evidencia suficiente, lo indica.
- Permite reindexar desde el texto almacenado y eliminar documentos del índice activo. Eliminar no borra respaldos ni garantiza un borrado forense.
- Mantiene los módulos anteriores de chat, comparación, tribunal y herramientas locales.

## Verificación

`npm run lint`, `npm run build` y `npm test` pasaron al preparar esta versión en el entorno de revisión. Queda por verificar el arranque completo en Windows con Ollama y documentos reales.
