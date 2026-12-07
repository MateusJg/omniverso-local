# OmniVerso Local 3.4.1 para Windows

OmniVerso es una aplicación de escritorio en navegador que usa modelos locales de **Ollama**. Incluye chat, comparación de modelos, herramientas locales, una biblioteca para consultar documentos propios y exportación a Word, PDF, Excel y PowerPoint.

## Qué puedes hacer

| Módulo | Función |
| --- | --- |
| Chat local | Elegir un modelo instalado, usar habilidades sin cambiar de modelo y recibir respuestas en tiempo real con opción de detenerlas. |
| Comparación y tribunal | Comparar las respuestas de modelos instalados y pedirle a un modelo auxiliar que las evalúe. |
| Biblioteca documental | Cargar documentos, seleccionar las fuentes y hacer preguntas. Muestra fragmentos recuperados, referencias y similitud. Permite reindexar o eliminar documentos. |
| Documentos | Preparar contenido propio o de una conversación y exportarlo a Word, PDF, Excel o PowerPoint. |
| Herramientas locales | Usar calculadora, SymPy, Python restringido, SQL temporal y gráficas desde la interfaz. |
| Datos y trazabilidad | Conservar el historial y la biblioteca localmente, respaldar el estado y consultar el registro de ejecuciones de herramientas del backend. |

## Instalar y arrancar

**Requisitos:** Windows, Node.js 22.13 o superior con soporte para `node:sqlite` (se recomienda Node.js 24 LTS), Ollama y al menos un modelo generativo local. Para la biblioteca, las herramientas y la exportación de documentos, instala también Python 3.11 o 3.12 con el lanzador `py`.

1. Ejecuta [`Preparar.cmd`](Preparar.cmd). Instala las dependencias, ejecuta las pruebas y compila la interfaz.
2. Para usar la biblioteca, las herramientas o la exportación, ejecuta [`PrepararHerramientas.cmd`](PrepararHerramientas.cmd). Para la biblioteca, descarga además el modelo de indexación: `ollama pull nomic-embed-text`.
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

## Exportar documentos (3.4.1)

Abre **Documentos**, escribe o pega el contenido (o usa **Enviar a Documentos** desde Biblioteca), revisa la vista previa, elige el formato y genera el archivo.

| Formato | Opciones |
| --- | --- |
| Word | Plantilla APA básica, con portada, numeración e índice que puedes actualizar con F9 en Word. Admite tablas y algunas ecuaciones editables, como fracciones, raíces y exponentes. |
| PDF y PowerPoint | Admiten tablas y ecuaciones con las limitaciones de MathText. PowerPoint organiza el contenido por encabezados. |
| Excel | Conserva texto por defecto. Los números y las fórmulas se habilitan de forma explícita. Las fórmulas disponibles son SUM, AVERAGE, MIN y MAX sobre rangos locales. |

El exportador admite gráficos sencillos desde bloques `chart` de dos columnas (etiqueta, valor) y diagramas de flujo simples en bloques `mermaid`. No es un conversor completo de LaTeX o Mermaid. La plantilla Word no certifica el cumplimiento de APA y la exportación no verifica las referencias generadas por el modelo.

## Biblioteca documental

- Añade la biblioteca documental y un chat separado que responde con los documentos seleccionados.
- Extrae y divide el texto en fragmentos, los indexa con `nomic-embed-text` y guarda el índice en SQLite.
- Muestra los fragmentos recuperados, su similitud, las referencias y el tiempo de respuesta. Si no hay evidencia suficiente, lo indica.
- Permite reindexar desde el texto almacenado y eliminar documentos del índice activo. Eliminar no borra respaldos ni garantiza un borrado forense.
- Mantiene los módulos anteriores de chat, comparación, tribunal y herramientas locales.

## Verificación

Para comprobar el proyecto: `npm run lint`, `npm run build` y `npm test`. Para las herramientas y exportaciones de Python, ejecuta las pruebas que incluye `PrepararHerramientas.cmd`. Antes de migrar, guarda una copia de la versión anterior y de `data/`, y verifica biblioteca y herramientas con una base de prueba en Windows.
