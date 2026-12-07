# Última versión: OmniVerso 3.3.0

## Novedad principal: biblioteca documental local

- Incorpora extracción de texto, fragmentación, indexación con `nomic-embed-text` de Ollama y persistencia en SQLite.
- Añade un chat documental separado del chat general. Busca solo en los documentos seleccionados y muestra los fragmentos recuperados, la referencia, la similitud y el tiempo de respuesta.
- Permite reindexar a partir del texto almacenado y eliminar documentos del índice activo.
- Conserva el chat general, las habilidades, la comparación, el tribunal y las herramientas locales.

## Límites de esta versión

- Hasta 10 MB por archivo, 50 documentos y 2.000 fragmentos por documento. No incluye OCR ni evalúa fórmulas de Excel.
- El chat documental no usa streaming ni ofrece cancelación propia. Si no encuentra evidencia suficiente, lo indica; aun así, comprueba las citas en los documentos.
- La eliminación del índice no borra copias de seguridad ni garantiza un borrado forense.

[Volver al README](README.md)
