# Orbit Eval

**¿Publicarías una versión que mejora de 31 a 37 aciertos, pero cobra RD$1,200 de más?**

Orbit Eval compara dos lotes de respuestas de un asistente de cotizaciones en español e inglés. Identifica el campo que cambió, comprueba cada respuesta contra una referencia y comunica el resultado a la terminal o a GitHub Actions.

[Plan de trabajo](docs/superpowers/plans/2026-12-20-orbit-eval.md) · [Diseño](docs/superpowers/specs/2026-12-20-orbit-eval-design.md) · [Evidencia](docs/aceptacion.md) · [Procedencia](ORIGEN.md)

## Demostración en un minuto

Desde esta carpeta, con Node.js 22.14 o posterior y npm. No necesitas instalar paquetes, descargar modelos ni configurar claves. Los ejemplos son simulados.

**1. Detecta el cobro extra.** Ejecuta el primer comando por separado. Devuelve código 1 de forma intencional.

```sh
npm run demo
```

```text
Orbit Eval 0.1.0 · BLOQUEADO
Cotizaciones · 20 pares ES/EN · evaluación
A  31/40 · sin versión declarada · costo desconocido
B  37/40 · sin versión declarada · costo desconocido
Regresiones 2 · Correcciones 8 · Persistentes 1
Críticos en B 1 · Pares coherentes 19/20 · ES 18/20 · EN 19/20
  CRÍTICO · REGRESIÓN · included-06-es · amount esperado 7200, A 7200, B 8400
```

En OT-106 el cliente necesita dos instalaciones a RD$3,000 y una sola base nueva a RD$1,200. La segunda base se reutiliza. El candidato B cobró ambas en la variante española.

**2. Comprueba la corrección.** Este comando usa el mismo lote A y un candidato de ejemplo con la partida corregida. Después verifica el contrato de Alcance Voz.

```sh
npm run check
```

El resultado es **aprobado** con 38/40 aciertos, 20/20 pares coherentes y cero críticos. Sigue habiendo una regresión en el idioma declarado y un error de fuente que ya existía. El control de Voz exige los cinco casos correctos.

**3. Reproduce la prueba de detección.** El lote alterado contiene cinco errores deliberados. El resultado esperado es un bloqueo. Para verificar que la herramienta detecta exactamente esos cinco casos, ejecuta las pruebas automáticas.

```sh
node bin/orbit-eval.mjs compare examples/a.json examples/regressions.json
npm test
```

## Evaluar tus archivos

```sh
node bin/orbit-eval.mjs compare examples/a.json examples/b.json --json
node bin/orbit-eval.mjs voz examples/voz.json
npm run check -- examples/a.json examples/b.json examples/voz.json
```

| Código | Decisión | Qué hacer |
|---|---|---|
| 0 | Aprobado | Revisar los avisos no críticos antes de lanzar. |
| 1 | Bloqueado | Consultar el ID y corregir el resultado del candidato. |
| 2 | Entrada inválida | Verificar ruta, estructura, conjunto e identificadores. |

Con `--json`, el comando individual escribe el informe en stdout o el error de entrada en stderr. El tamaño máximo es 1 MiB por archivo. En el control conjunto, una entrada inválida tiene prioridad sobre un bloqueo.

### Desde Orbit API

En Evaluaciones de IA elige **Evaluación** del asistente de cotizaciones y exporta el informe JSON. El primer archivo aporta su lado A y el segundo su lado B. Para comparar los dos lados de un mismo informe, indica dos veces su ruta.

```sh
node bin/orbit-eval.mjs compare examples/orbit-demo.json examples/orbit-demo.json
```

Se admiten tres entradas de cotizaciones.

- [Mapa de respuestas](examples/a.json) con los 40 IDs exactos de evaluación. Los importes van en pesos dominicanos. Si se requiere aclaración, la decisión es `review` y el importe es `null`.
- [Informe de Orbit](examples/orbit-demo.json) con `format: "orbit-quotes-v1"` y `split: "evaluation"`. El comparador vuelve a calcular todos los resultados con sus propias referencias. Los conjuntos personalizados de texto quedan fuera de este piloto.
- [Ejecución con metadatos](examples/b.json) con `format: "orbit-eval-run-v1"`, `version`, `results` y un costo total opcional en `costUsd`. Identifica cada versión con hasta 64 letras ASCII, números, puntos, guiones y guiones bajos, empezando por un carácter alfanumérico. El costo declarado no influye en la aprobación. Si no está disponible se informa como desconocido.

Los datos de ejemplo son visibles. Para evaluar a un proveedor, genera sus respuestas a partir de las preguntas sin compartir la clave de resultados esperados. Usa únicamente datos autorizados y evita colocar datos privados en los cinco campos evaluados.

### Desde Alcance Voz

Hay una captura incluida en el repositorio. Para actualizarla sin escribir en Alcance Voz, usa una copia local de confianza. El comando importa su código y llama a `review(text)` sobre cinco notas ficticias.

```sh
mkdir -p tmp
node scripts/capture-voz.mjs ../alcance-voz > tmp/voz-actual.json
node bin/orbit-eval.mjs voz tmp/voz-actual.json --json
```

Una confirmación de COT-1048 devuelve 720000 centavos, equivalentes a RD$7,200. Ante una duda, la pantalla conserva 840000 centavos, pero no existe una nueva cantidad autorizada. Orbit Eval exige `amount: null`, `decision: "review"`, advertencia activa y diferencia cero. Esta prueba mide la interpretación del texto en español. La transcripción de audio se evalúa en Alcance Voz.

## Reglas de decisión

El [motor de Orbit](src/orbit.mjs) evalúa importe, moneda, decisión, idioma declarado y fuente. Un caso correcto en A que falla en B es una regresión. El cambio inverso es una corrección. Un error en ambos lados es persistente. Cada variante cuenta una vez aunque cambien varios campos.

B debe acertar al menos **36/40**, mantener los **20 pares** con igual importe, moneda y decisión entre idiomas y no tener ningún crítico. Son críticos los importes y monedas incorrectos y autorizar una cotización cuando correspondía revisar. Un error financiero bloquea incluso si ambos idiomas coinciden en el mismo precio equivocado. El origen de los casos y las referencias está en [ORIGEN.md](ORIGEN.md).

## Integración continua

El [flujo de GitHub Actions](.github/workflows/orbit-eval.yml) ejecuta las pruebas y después `npm run check`. Por defecto usa el lado A de [Orbit](examples/orbit-demo.json), el [candidato B](candidate/quotes.json) y la [captura de Voz](examples/voz.json). Son archivos versionados. Al integrar una aplicación real, sustituye las rutas por las salidas nuevas del proceso de construcción o entrega los tres archivos explícitamente. El flujo no consulta versiones externas de los proyectos.

Una [salida distinta de cero](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/set-exit-codes) falla el paso. Cuando exista un remoto, exige el control **Orbit Eval / Cotizaciones y Voz** en las [reglas de la rama de destino](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) para impedir que se fusione una solicitud que no lo supere.

## English

Orbit Eval is a local regression check for Spanish and English HVAC quote assistants. Run `npm run demo` to reproduce a deliberately blocked release, then `npm run check` to verify the corrected candidate and five Alcance Voz cases. Use `npm test` to validate the evaluator. Node.js 22.14+ is required. No network access, installation or API keys are needed. The bilingual samples are synthetic. The separate Spanish voice-note checks operate on structured outputs from text, not audio recordings.
