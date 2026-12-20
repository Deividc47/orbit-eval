# Orbit Eval

[![Orbit Eval en main](https://github.com/Deividc47/orbit-eval/actions/workflows/orbit-eval.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-eval/actions/workflows/orbit-eval.yml)
[English](README.en.md) · [Probar en un minuto](#probar-en-un-minuto) · [Integrar tus datos](docs/entradas.md) · [Resultados](docs/aceptacion.md)

**Detecta errores de precio en respuestas de IA antes de integrar un cambio.** Orbit Eval es una herramienta de terminal que compara dos versiones de un asistente de cotizaciones en español e inglés. GitHub Actions recibe el veredicto y el equipo puede ver qué respuesta cambió, cuánto se desvió y qué regla falló.

## Un cobro de más entre 37 aciertos

Un técnico instala dos aires acondicionados a RD$3,000 cada uno. Puede reutilizar una de las bases, así que solo necesita una nueva de RD$1,200. El total correcto es **RD$7,200**.

En la simulación, la versión B acierta seis casos más que A. Sin embargo, en español cobra dos bases y eleva la factura a **RD$8,400**. Orbit Eval señala el caso exacto y bloquea el cambio.

| Resultado de la simulación | Aciertos de B | Pares ES/EN coherentes | Casos críticos en B | Decisión |
|---|---:|---:|---:|---|
| [B con el sobrecargo](docs/resultados/bloqueado.json) | 37/40 | 19/20 | 1 | **Bloquear** |
| [B con el importe corregido](docs/resultados/corregido.json) | 38/40 | 20/20 | 0 | **Aprobar** |

A obtiene 31/40 en ambas comparaciones. Quedan dos avisos en B después de la corrección, uno por el idioma declarado y otro por la referencia de la orden de trabajo. Los ejemplos son sintéticos y permiten reproducir el comportamiento del evaluador.

> **Prueba en GitHub.** En la [solicitud #1](https://github.com/Deividc47/orbit-eval/pull/1) introdujimos el mismo sobrecargo en ambos idiomas. Con 36/40 aciertos y 20/20 pares coherentes, el único motivo de bloqueo fue el precio. GitHub protegió `main` hasta que corregimos ambos importes.
>
> [Ver el bloqueo](https://github.com/Deividc47/orbit-eval/actions/runs/50635135407/job/156242552702) · [Ver la corrección aprobada](https://github.com/Deividc47/orbit-eval/actions/runs/50635206147/job/156242777371)

## Probar en un minuto

Necesitas **Node.js 22.14 o posterior** y npm. Después de clonar el repositorio puedes trabajar sin conexión. No necesitas instalar paquetes ni configurar claves.

```sh
git clone https://github.com/Deividc47/orbit-eval.git
cd orbit-eval
npm run demo
```

El primer comando de evaluación devuelve **código 1** a propósito. Este es un extracto de la salida.

```text
Orbit Eval 0.1.0 · BLOQUEADO
Cotizaciones · 20 pares ES/EN · evaluación
A  31/40 · sin versión declarada · costo desconocido
B  37/40 · sin versión declarada · costo desconocido
Regresiones 2 · Correcciones 8 · Persistentes 1
Críticos en B 1 · Pares coherentes 19/20 · ES 18/20 · EN 19/20
  CRÍTICO · REGRESIÓN · included-06-es · amount esperado 7200, A 7200, B 8400
```

Comprueba ahora el candidato corregido y ejecuta las pruebas del evaluador.

```sh
npm run check
npm test
```

El control conjunto devuelve **código 0** cuando pasan las cotizaciones y los cinco casos de Alcance Voz. Una entrada inválida devuelve **código 2**.

## Cómo decide

1. **Valida los datos.** El [comparador](src/compare.mjs) exige los 40 identificadores de evaluación. Recalcula los resultados contra las referencias de [Orbit API](src/orbit.mjs), incluso si el archivo importado trae su propio veredicto.
2. **Compara A y B.** Una respuesta correcta que empieza a fallar es una regresión. El cambio inverso es una corrección. Si ambas versiones fallan, el error es persistente. Cada respuesta cuenta una sola vez.
3. **Aplica las reglas de negocio.** B necesita al menos **36/40 aciertos**, **20/20 pares** con el mismo importe, moneda y decisión, y **cero errores críticos**. Un importe o moneda incorrectos, o autorizar un precio que requería revisión, bastan para bloquear el cambio. Cobrar de más en ambos idiomas también lo bloquea.
4. **Verifica [Alcance Voz](https://github.com/Deividc47/alcance-voz) por separado.** El [adaptador](src/voz.mjs) comprueba cinco decisiones sobre notas en español. Ante una duda, la aplicación debe pedir revisión y dejar el importe autorizado en `null`. Esta prueba evalúa la interpretación del texto. El reconocimiento de audio se prueba en Alcance Voz.

## Integración continua

El [flujo de GitHub Actions](.github/workflows/orbit-eval.yml) ejecuta `npm test` y después `npm run check` en cada solicitud hacia `main` y en cada actualización de esa rama. El control **Orbit Eval / Cotizaciones y Voz** falla si cualquiera de los dos comandos devuelve un código distinto de cero.

Los datos predeterminados son [la referencia A](examples/orbit-demo.json), [el candidato B](candidate/quotes.json) y [la captura de Voz](examples/voz.json). Para evaluar una versión nueva de tu asistente, genera sus respuestas y pasa los archivos al control. El flujo incluido trabaja con las capturas versionadas y no llama a proveedores de IA.

```sh
npm run check -- examples/orbit-demo.json candidate/quotes.json examples/voz.json
node bin/orbit-eval.mjs compare examples/orbit-demo.json candidate/quotes.json --json
```

[Formatos y códigos de salida](docs/entradas.md) · [Pruebas y límites](docs/aceptacion.md) · [Procedencia](ORIGEN.md) · [Diseño](docs/superpowers/specs/2026-12-20-orbit-eval-design.md) · [Plan de trabajo](docs/superpowers/plans/2026-12-20-orbit-eval.md)
