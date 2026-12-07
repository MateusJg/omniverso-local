# OmniVerso V3.0.3 — Smart Renderer para Windows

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


Consulta CAMBIOS_3.0.3.md para novedades y límites de validación.
