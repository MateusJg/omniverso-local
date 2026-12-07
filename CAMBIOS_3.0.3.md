# OmniVerso 3.0.3 — Smart Renderer
- Tablas Markdown dentro de bloques markdown/md y tablas normales.
- CSV explícito y CSV entrecomillado cuando ocupa el fragmento completo; JSON tabular (arrays de objetos).
- Mermaid local mediante dependencia npm, modo estricto, vista fuente y descarga SVG; fallback ante errores.
- Numeración consecutiva entre bloques matemáticos; KaTeX conservado.
- Descarga CSV con BOM UTF-8; compatible con Excel (no XLSX nativo).
- Instrucciones de formato y coherencia para modelos.
- Se conservan scripts Windows, configuración Ollama y almacenamiento.

## Instalación
Extraer en carpeta nueva. Ejecutar Preparar.cmd (requiere acceso al registro npm para instalar dependencias) y luego Iniciar.cmd. Para migrar datos, detener ambas instancias y respaldar/copiar data y .env de la versión anterior.

## Validación
Pruebas de regresión del analizador, numeración, CSV y JSON realizadas con TypeScript global. No se verificó compilación Vite ni ejecución en navegador/Windows en el entorno de entrega. Mermaid requiere instalación de dependencias. No se incorpora ejecución Python/SQL ni verificación matemática automática.
