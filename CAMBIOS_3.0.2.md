# OmniVerso 3.0.2
- Corrección de avance del analizador Markdown para líneas incompletas.
- Normal por defecto; streaming opcional con vista previa de texto cada 200 ms, sin guardar fragmentos.
- Configuración de modelo, temperatura y tokens; GLM4 preferido en instalación nueva.
- Temporizador, cancelación del chat y regeneración, diagnóstico y recuperación de errores React.
- SQLite WAL y guardado diferido de historial; mantener modelo cargado 5 minutos.

Instalación nueva: cerrar servidor anterior, ejecutar Preparar.cmd y luego Iniciar.cmd. Para migrar datos, exportar copia JSON desde la versión anterior e importar desde Configuración local. Las preferencias anteriores pueden prevalecer sobre los valores iniciales; seleccionar GLM4 y Normal y guardar.
Prueba de regresión: node tests/markdown-regression.cjs (después de instalar dependencias). La prueba usa un renderizador simulado, no un navegador. Compilación completa y pruebas con Ollama/Windows pendientes.
