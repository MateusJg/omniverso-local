# V3.0.4
- Analizador de bloques por líneas, compatible con CRLF, sangría, fences de backticks y tildes, alias y bloques incompletos.
- Clasificación compartida para Markdown tabular, CSV, JSON y Mermaid; acceso al original en bloques tabulares y diagnóstico cuando no se pueden convertir.
- CSV sin comillas en bloques explícitos; detección heurística en texto aislado.
- Mermaid informa el error de la biblioteca. KaTeX, Ollama y numeración existentes conservados.
- Versión visible en la barra superior y atributo data-renderer-version.
- Pruebas de regresión y clasificación de respuesta completa superadas con TypeScript disponible globalmente. No se verificó compilación Vite ni navegador real; no se ha confirmado la causa exacta del fallo observado en Windows.
- No incluye ejecución Python/SQL ni verificación matemática. No ejecutar código generado no confiable.
