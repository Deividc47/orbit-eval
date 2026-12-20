# Procedencia y actualización

Los dos proyectos fuente permanecen independientes y sin cambios.

| Fuente | Referencia utilizada | Reutilización |
|---|---|---|
| Orbit API · rama local de Evaluaciones 0.3 | `0a58b3e51ddc3821b58cb1eb9aa9c05788032075` | Copia exacta de `src/evaluations.mjs` en [src/orbit.mjs](src/orbit.mjs). Incluye casos, referencias, lector de resultados y reglas A/B. |
| Alcance Voz · piloto 0.1 | `f3ede9d482e514fb8052d7dd5adcea5399796f48` | Ejecutar [review](https://github.com/Deividc47/alcance-voz/blob/f3ede9d482e514fb8052d7dd5adcea5399796f48/public/review.mjs) sobre notas ficticias y capturar campos numéricos y de decisión. El evaluador contrasta esa salida con una referencia manual propia. |

SHA-256 del núcleo de Orbit, verificado por prueba automática

```text
e8b26fb01fe9051f258ac703fd0d8cd415aad47a356d2098fd90e8f0291a77cb
```

## Datos de ejemplo

- `a.json` es la referencia de evaluación perfecta, en formato de mapa. Está congelada para detectar cambios en las respuestas esperadas. `b.json` es una ejecución sintética sin errores con costo declarado de cero.
- `regressions.json` modifica una vez cada campo. Cambia importe en included-06-es, moneda en clear-07-en, decisión en missing-08-es, idioma en conflict-09-en y fuente en included-10-en.
- `orbit-demo.json` conserva los dos lados de la demostración de Orbit, sin sus métricas ni textos de entrada. Los resultados salen de `compare(demo, 'evaluation')`.
- `voz.json` registra la decisión de Alcance Voz sobre texto. COT-1048 y OT-106 describen importes comparables, pero usan identificadores y contratos diferentes. El ensayo de texto no evalúa el audio.

Para actualizar las capturas, conserva antes los resultados anteriores en Git y revisa los cambios de forma independiente. Solo ejecutar el adaptador de Voz sobre una copia local de confianza, pues importa código de ese proyecto. No regenerar las referencias desde la versión candidata durante la integración continua.

El [candidato de ejemplo](candidate/quotes.json) conserva las 40 salidas B de la demo de Orbit salvo el importe de `included-06-es`, corregido de 8400 a 7200. El costo declarado de cero corresponde a una simulación local. Los informes originales sin metadatos de costo lo dejan sin determinar. El contrato de importación corresponde a la versión 0.3 de Orbit, sin depender de los cambios en desarrollo de su rama 0.4.
