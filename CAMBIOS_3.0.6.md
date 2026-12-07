# OmniVerso 3.0.6
- Bloques latex, math, tex y katex se presentan con KaTeX y conservan código original desplegable. Se elimina un par exterior de delimitadores si existe. KaTeX sin confianza en comandos HTML, con límites de expansión y tamaño; errores conservan texto.
- Selector de orientación para diagramas graph/flowchart con dirección explícita. Original por defecto; el cambio afecta la vista y exportación, no el texto fuente. Otros diagramas no se modifican.
- Instrucciones al modelo para distinguir LR y TD. Se conserva TypeScript 5.9.3 y la arquitectura anterior.
- Pruebas de regresión y transpilación ejecutadas con TypeScript global 5.8.3. No se verificó Vite completo ni navegador Windows en este entorno. Probar zoom, exportaciones, streaming y cancelación en Windows.
- XLSX nativo, métricas reales de inferencia y optimización de chunks quedan pendientes; no se agregan dependencias en esta revisión.
