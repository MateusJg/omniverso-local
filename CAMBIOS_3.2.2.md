# OmniVerso 3.2.2
- Python restringido: for sobre listas/range, if/elif/else, comparaciones y asignaciones acumulativas. Máximo acumulado 10000 iteraciones, 100000 pasos y 64000 caracteres de salida. Se conserva timeout de 15 segundos del servidor.
- Autocorrección: instrucciones específicas para Python, SQL o JavaScript; conservar lenguaje. El modelo puede incumplirlas; ejecución sigue siendo manual.
- Auditoría de tablas: reconoce encabezados, totales y números con negrita Markdown.
- Se conserva el scroll de 3.2.1. No se añade aislamiento completo de memoria ni se habilitan imports, while, break, continue o comprensiones.
- Validación: 9 pruebas unittest y tests/verification.mjs correctos. Build Vite, regresión Markdown completa, Excel y ejecución Windows pendientes.
