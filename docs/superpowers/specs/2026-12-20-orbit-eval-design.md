# Orbit Eval · Piloto 0.1

**Pregunta de lanzamiento.** ¿La versión B introduce un error que justifique detener su publicación aunque tenga más aciertos que A?

**Usuario.** Un desarrollador o una agencia que cambia el modelo, el prompt o las reglas de cotización. Ejecuta la misma comparación en su terminal y en una solicitud de cambios. El piloto trabaja con respuestas ya generadas y no consume tokens.

## Una tarea y dos fuentes de evidencia

- **Orbit API.** Comparar dos archivos JSON de respuestas A y B contra la referencia fija de evaluación de Orbit. Aceptar mapas por ID o el informe de cotizaciones `orbit-quotes-v1` usando el lado correspondiente. No confiar en el puntaje, la respuesta esperada ni el veredicto que declare un archivo importado. Reutilizar el motor puro de `universal-api-tester/src/evaluations.mjs` de la rama local 0.3, commit `0a58b3e51ddc3821b58cb1eb9aa9c05788032075`. Documentar la procedencia. Mantener fuera el servidor, los conectores y la interfaz de Orbit.
- **Alcance Voz.** Verificar por separado el contrato de COT-1048 con respuestas españolas obtenidas de `review(text)` en `alcance-voz/public/review.mjs`, commit `f3ede9d482e514fb8052d7dd5adcea5399796f48`. Comparar decisiones e importes contra expectativas escritas a mano. Confirmación de una base reutilizable → 720000 centavos → 7200 DOP. Duda → conservar 840000 centavos en la interfaz, devolver `review` y `amount: null`. Comprobar también que nunca se descuente ante una duda. Usar muestras reproducibles sin audio, clientes ni transcripciones privadas. Poder actualizar los ejemplos desde una copia local de Alcance Voz. No confundir COT-1048 con OT-106 ni atribuir reconocimiento en inglés a Alcance Voz.
- **Distribución.** Repositorio autónomo `orbit-eval`, Node.js 22 y pruebas nativas. Una instalación limpia debe poder evaluar los archivos de ejemplo sin descargar los proyectos originales. La comprobación con el código vivo de Voz es opcional y separada. Ninguna modificación a los dos repositorios fuente.

## Interfaz propuesta

```sh
node bin/orbit-eval.mjs compare examples/a.json examples/b.json --json
node bin/orbit-eval.mjs compare examples/a.json examples/regressions.json
node bin/orbit-eval.mjs voz examples/voz.json
```

Por defecto, informe legible con aciertos A/B, regresiones, correcciones, errores persistentes, criticidad y coherencia bilingüe. Identificar ID, idioma, campos discrepantes, valores esperado y observado. En JSON indicar también versión del evaluador, conjunto, orígenes y costos si se declararon. Costo desconocido se representa como nulo. Excluir cabeceras, claves y texto incidental de proveedores.

| Salida | Significado | Ejemplo |
|---|---|---|
| 0 | Cumple las reglas | 40/40, 20 pares, cero críticos |
| 1 | Evaluación válida que no supera el umbral | Importe incorrecto, incluso con 39/40 |
| 2 | Datos o comando inválidos | ID ausente, conjunto equivocado, archivo ilegible o mayor de 1 MiB |

## Reglas y validación

1. Solo las 40 variantes reservadas de evaluación, 20 pares ES/EN repartidos entre cuatro situaciones. Comparar importe en pesos, moneda, decisión, idioma y fuente. Mantener separados los 20 pares de desarrollo. Las referencias son públicas y sintéticas.
2. Regresión significa que A acertaba y B falla en una variante. Contar una vez aunque cambien varios campos. Un error crítico ya presente en A también bloquea B. Un importe o moneda incorrectos y cotizar cuando se exigía revisión son críticos. Exigir al menos 36/40 aciertos, coherencia de importe, moneda y decisión en 20/20 pares y cero críticos. Las regresiones no críticas se informan aunque se cumpla el umbral.
3. Inyectar cinco fallos conocidos en variantes distintas de una copia perfecta. Exigir identificar sus cinco IDs exactos y cero falsas alarmas sobre las otras 35. Reproducir también la demostración original de Orbit, donde B mejora de 31 a 37 aciertos pero conserva una regresión crítica. Esta prueba mide al comparador, no la precisión de un modelo.
4. En GitHub Actions, probar ejemplos positivos y negativos con códigos de salida explícitos. Ejecutar aparte el comando de decisión sobre el candidato, sin ignorar fallos. Devolver un control fallido si el candidato incumple las reglas. Para impedir la fusión de una solicitud de cambios se necesita marcar ese control como obligatorio en el repositorio de destino.
5. Sin publicación, claves, cambios de protección de ramas, juez generativo, panel web, llamadas a modelos ni tratamiento de audio en este alcance. La ejecución remota y la validación comercial se documentan aparte.

## Elección de arquitectura

La herramienta de terminal aporta una decisión automática y reproducible al proceso de entrega. Una extensión de Orbit facilitaría inspeccionar resultados, pero ya existe una interfaz A/B. Una aplicación web adicional repetiría la importación y comparación y dejaría pendiente el control automático.
