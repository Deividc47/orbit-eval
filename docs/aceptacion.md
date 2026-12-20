# Registro de aceptación · Orbit Eval 0.1

Ensayo del 20 de diciembre de 2026 con Node 22.23.4. Los casos bilingües provienen de la simulación de Orbit API. La captura de Alcance Voz procede del código real aplicado a entradas ficticias. Ninguna de las pruebas llama a un modelo o mide precisión en producción.

| Ejecución | Resultado observado | Código |
|---|---|---:|
| [Comparación original](resultados/bloqueado.json) | 31 → 37 aciertos, ocho correcciones, dos regresiones, un error persistente, un crítico y 19/20 pares coherentes | 1 |
| [Candidato corregido](resultados/corregido.json) | 31 → 38 aciertos, ocho correcciones, una regresión, un error persistente, cero críticos y 20/20 pares coherentes | 0 |
| [Cinco fallos deliberados](resultados/cinco-fallos.json) | 40 → 35 aciertos. Identificados los cinco IDs exactos, tres críticos y cero falsas alarmas en las 35 variantes sin alterar | 1 |
| [Contrato de Voz](resultados/voz.json) | Dos propuestas por 7200 DOP y tres bloqueos sin cambiar el importe original. Cinco de cinco respuestas coinciden | 0 |
| Entrada inválida | Archivo incompleto, mal formado, mayor de 1 MiB o con valores directos y anidados simultáneos | 2 |

## Prueba de la rama protegida

En la [solicitud #1](https://github.com/Deividc47/orbit-eval/pull/1) cambiamos únicamente los importes de `included-06-es` e `included-06-en` de RD$7,200 a RD$8,400. El [cambio de prueba](https://github.com/Deividc47/orbit-eval/pull/1/commits/ed970849415caf60929439d766ba5064568d1987) conserva la paridad de los 20 pares y llega justo al umbral de 36 aciertos. Así se aísla la regla de cero críticos.

En la [ejecución bloqueada](https://github.com/Deividc47/orbit-eval/actions/runs/50635135407/job/156242552702), las 21 pruebas pasaron y Voz obtuvo 5/5. El control detectó los dos importes incorrectos y terminó con código 1. La solicitud estaba lista para revisión, sin conflictos de Git. GitHub informó `mergeStateStatus=BLOCKED` y el único control obligatorio figuraba como `FAILURE`.

Al restaurar los RD$7,200 en ambos idiomas, la [segunda ejecución](https://github.com/Deividc47/orbit-eval/actions/runs/50635206147/job/156242777371) obtuvo 38/40 aciertos, 20/20 pares, cero críticos y 5/5 en Voz. GitHub devolvió `SUCCESS` y `mergeStateStatus=CLEAN`. La regla de protección de `main` siguió activa durante ambas ejecuciones y también se aplicó a administradores.

## Qué se aprendió

La ganancia neta de seis aciertos oculta dos regresiones. En el caso español OT-106, B factura una base adicional a RD$1,200 y rompe la equivalencia con el inglés. El [candidato corregido](../candidate/quotes.json) cambia solo ese importe. Los fallos restantes son el idioma declarado de clear-07-es y la fuente de missing-07-en. Según la política vigente, ambos se informan y permiten aprobar. Si se necesita exigir precisión perfecta en esos campos habrá que modificar la política y sus pruebas.

En Voz, el bloqueo de la nota mal transcrita es el comportamiento conservador esperado **dado ese texto**. La transcripción original sigue siendo un falso rechazo de extremo a extremo. No se cuenta como acierto de Whisper.

## Reproducir

Ejecuta desde la raíz del repositorio. Las dos comparaciones bloqueadas devuelven 1 deliberadamente. Los informes JSON contienen todos los campos en discrepancia, sin incluir los prompts.

```sh
npm test
npm run check
node bin/orbit-eval.mjs compare examples/orbit-demo.json examples/orbit-demo.json --json
node bin/orbit-eval.mjs compare examples/orbit-demo.json candidate/quotes.json --json
node bin/orbit-eval.mjs compare examples/a.json examples/regressions.json --json
node bin/orbit-eval.mjs voz examples/voz.json --json
```

Para probar una solicitud de cambios de forma manual en una copia local, cambia el importe de included-06-es a 8400 en una copia del candidato y pásala como segundo argumento de `npm run check -- examples/orbit-demo.json copia.json examples/voz.json`. Debe fallar con 1. Las pruebas en [gate.test.mjs](../tests/gate.test.mjs) verifican que un único cobro extra falla incluso con 39 aciertos.

## Límites de la evidencia

Los 40 casos comparten plantillas. Las referencias son visibles y la prueba de cinco cambios verifica el detector sobre esos datos. No demuestra generalización a otras industrias, precisión del español dominicano ni ahorro real. En el control predeterminado se evalúan instantáneas incluidas en el repositorio. Para una entrega real, el proyecto que produce respuestas debe suministrar la salida nueva de la versión candidata.
