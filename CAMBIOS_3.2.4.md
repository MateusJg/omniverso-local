# OmniVerso V3.2.4
- Python: entrada UTF-8 explícita, modo aislado con `-X utf8`, decodificación incremental de salida Node.
- Chat: identificación del motor local para cálculos nuevos y cero tokens IA; el modelo seleccionado se conserva para ramificaciones.
- Python restringido: break y continue dentro de for; se conservan límites y prohibición de while/imports.
- Consola: estado, motor, tiempo, copia y descarga TXT. Herramientas: exportación JSON e historial local de hasta 30 ejecuciones, borrable y exportable; resultados largos se truncan en el historial.
- Pruebas: Unicode por subprocess, control de bucles, regresiones anteriores. No se certifica aislamiento de JavaScript ni seguridad integral.

## Windows
Cerrar la versión anterior, extraer en carpeta nueva, respaldar data y exportar conversaciones. Ejecutar Preparar.cmd, PrepararHerramientas.cmd e Iniciar.cmd. No incluye dependencias instaladas ni modelos. Validar compilación y ejecución real en Windows.

## Pruebas manuales
1. Python: print("números, Bogotá, ñ, €") — texto intacto.
2. Chat: SymPy: integrate(x**2,(x,0,2)) — 8/3, SymPy y 0 tokens IA.
3. Chat: Calcula: 120+180+75+90+35 — 500, Calculadora.
4. Python: for i in range(10): con break al llegar a 5 y continue para pares; acumular impares — 4.
5. Copiar y descargar resultado, abrir historial, exportar y borrar. Repetir pruebas de tablas, XLSX, CSV y Mermaid.
