# Integrar Orbit Eval

[Volver al proyecto](../README.md) · [Procedencia](../ORIGEN.md)

Ejecuta los comandos desde la raíz del repositorio.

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

- [Mapa de respuestas](../examples/a.json) con los 40 IDs exactos de evaluación. Los importes van en pesos dominicanos. Si se requiere aclaración, la decisión es `review` y el importe es `null`.
- [Informe de Orbit](../examples/orbit-demo.json) con `format: "orbit-quotes-v1"` y `split: "evaluation"`. El comparador vuelve a calcular todos los resultados con sus propias referencias. Los conjuntos personalizados de texto quedan fuera de este piloto.
- [Ejecución con metadatos](../examples/b.json) con `format: "orbit-eval-run-v1"`, `version`, `results` y un costo total opcional en `costUsd`. Identifica cada versión con hasta 64 letras ASCII, números, puntos, guiones y guiones bajos, empezando por un carácter alfanumérico. El costo declarado no influye en la aprobación. Si no está disponible se informa como desconocido.

Los datos de ejemplo son visibles. Para evaluar a un proveedor, genera sus respuestas a partir de las preguntas sin compartir la clave de resultados esperados. Usa únicamente datos autorizados y evita colocar datos privados en los cinco campos evaluados.

### Desde Alcance Voz

Hay una captura incluida en el repositorio. Para actualizarla sin escribir en Alcance Voz, usa una copia local de confianza. El comando importa su código y llama a `review(text)` sobre cinco notas ficticias.

```sh
mkdir -p tmp
node scripts/capture-voz.mjs ../alcance-voz > tmp/voz-actual.json
node bin/orbit-eval.mjs voz tmp/voz-actual.json --json
```

Una confirmación de COT-1048 devuelve 720000 centavos, equivalentes a RD$7,200. Ante una duda, la pantalla conserva 840000 centavos, pero no existe una nueva cantidad autorizada. Orbit Eval exige `amount: null`, `decision: "review"`, advertencia activa y diferencia cero. Esta prueba mide la interpretación del texto en español. La transcripción de audio se evalúa en Alcance Voz.
