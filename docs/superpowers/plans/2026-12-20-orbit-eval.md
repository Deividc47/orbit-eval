# Orbit Eval · Plan de implementación del primer piloto

> Para ejecución con agentes, usar Superpowers subagent-driven-development o executing-plans. Registrar cada prueba fallida antes de implementar, comprobar el resultado y revisar el cambio antes del commit.

**Objetivo.** Decidir en una sola ejecución si una versión candidata de un asistente de cotizaciones supera controles reproducibles. [Diseño aprobado](../specs/2026-12-20-orbit-eval-design.md).

**Arquitectura.** El lector local valida los archivos. El núcleo de Orbit aplica las referencias y clasifica cada variante. Un adaptador independiente verifica los importes de Alcance Voz. El comando presenta el resultado y transmite la decisión al proceso que lo invocó. Node.js 22.14+, módulos ES, node:test y GitHub Actions. Sin dependencias de terceros ni llamadas a modelos.

**Presupuesto orientativo.** 12–16 horas de desarrollo humano. Una única persona puede completar las etapas en el orden indicado. Los bloques 1 y 2 se pueden probar por separado. Los tiempos no representan horas facturadas.

## 1. Congelar referencias y contrastar A/B · 3–4 h

- [x] Escribir `tests/compare.test.mjs`. Antes de implementar, ejecutar `node --test tests/compare.test.mjs`. Comprobar el fallo por ausencia del comparador.
- [x] Copiar sin modificaciones `src/evaluations.mjs` de Orbit API 0.3 a `src/orbit.mjs`. Fijar huella y commit en `ORIGEN.md`. La prueba comprueba la huella y evita mezclar los 40 registros de desarrollo con los de evaluación.
- [x] Crear `src/compare.mjs`. Aceptar un mapa por ID o un informe de Orbit API con formato y partición verificados. Normalizar con `parseRun`, calcular con `compare` y emitir solo datos permitidos. Comprobar también metadatos opcionales de versión y costo en USD, sin asumir costo cero. No confiar en respuestas esperadas aportadas por el candidato.
- [x] Generar `examples/a.json`, `examples/b.json` y `examples/regressions.json`. El primer archivo es la referencia perfecta. El segundo debe pasar. El tercero contiene exactamente cinco variantes alteradas en cinco campos distintos. Mantener separado el ejemplo original 31 → 37. Probar por identidad de casos y no solo por conteo.

```js
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { evaluate } from './src/compare.mjs'
const load = name => JSON.parse(readFileSync('examples/' + name + '.json', 'utf8'))
const bad = evaluate(load('a'), load('regressions'))
assert.equal(bad.regressions, 5)
assert.equal(bad.ready, false)
assert.equal(evaluate(load('a'), load('b')).ready, true)
```

- [x] Repetir la prueba. Verificar 36/40 y 35/40 con errores no críticos, un importe erróneo con 39/40, un crítico preexistente y dos errores idénticos en un mismo par. Confirmar con `git commit -m "feat: comparar respuestas con la referencia bilingüe de Orbit"`.

## 2. Contrato de Alcance Voz · 2–3 h

- [x] Escribir `tests/voz.test.mjs` y ejecutar `node --test tests/voz.test.mjs`. Antes de crear el adaptador comprobar que la prueba falla.
- [x] En `src/voz.mjs` definir expectativas manuales para frases claras, duda, contradicción y la transcripción fallida documentada. Comparar centavos enteros, advertencia y diferencia. Rechazar una rebaja oculta aunque el asistente haya pedido revisión. Devolver `{ ready, total, passed, rows }` mediante `evaluateVoz(data)`.
- [x] Crear `scripts/capture-voz.mjs`. Capturar solo ID y campos de decisión y precio desde una copia de confianza. Ejecutar `node scripts/capture-voz.mjs ../alcance-voz > examples/voz.json`. La prueba normal usará la copia JSON y no resolverá rutas externas.
- [x] Probar una salida con centavos mal interpretados y otra que autoriza una duda. Las dos deben bloquear. Confirmar con `git commit -m "feat: comprobar por separado el contrato de Alcance Voz"`.

## 3. Comando local · 3–4 h

- [x] Crear `tests/cli.test.mjs`. Usar procesos reales con `spawnSync`, recoger salida y código. Ejecutar `node --test tests/cli.test.mjs` y observar los fallos iniciales.
- [x] Crear `bin/orbit-eval.mjs`, `src/cli.mjs` y `package.json`. Comandos `compare A.json B.json` y `voz resultados.json`. Soportar `--json` y ayuda. Distinguir 0 aprobado, 1 bloqueado y 2 entrada inválida. Limitar a 1 MiB por archivo, sin mostrar sus contenidos ante errores.
- [x] Mostrar campos y versiones, críticos, regresiones, correcciones, persistentes y coherencia por pares. Permitir leer desde otra carpeta. Comprobar que los errores no exponen credenciales incidentales ni falsifican líneas de comando de Actions.
- [x] Ejecutar las tres invocaciones del diseño y comparar el informe JSON con el legible. Confirmar con `git commit -m "feat: exponer Orbit Eval en la terminal"`.

## 4. Control de entrega y documentación · 4–5 h

- [x] Crear la prueba de integración en `tests/gate.test.mjs`. Verificar éxito, fallo crítico y archivo roto con el mismo punto de entrada que usará la automatización.
- [x] Crear `scripts/check.mjs` y `.github/workflows/orbit-eval.yml`. Ejecutar primero las pruebas y después `npm run check` contra el candidato. Usar permisos de lectura. El fallo deliberado debe probarse en un subproceso y nunca confundirse con un candidato aprobado.
- [x] Preparar `README.md` con una demostración de un minuto, formato, límites y activación del control obligatorio. Guardar un informe de aceptación con datos reales de las pruebas locales e identificar los resultados simulados.
- [x] Verificar `npm test`, `npm run check` y `git diff --check`. Ensayar una copia limpia obtenida con `git archive HEAD`, sin proyectos hermanos, y comparar la captura de Voz con la generada desde su código. Confirmar con `git commit -m "ci: detener el control ante errores de cotización"`.
- [x] **Publicación posterior al piloto local.** Ejecutar el flujo en GitHub, exigir el control en la rama protegida y probar una [solicitud con un error crítico deliberado](https://github.com/Deividc47/orbit-eval/pull/1). [Resultados](../../aceptacion.md#prueba-de-la-rama-protegida).


## Cierre del piloto local · 20 de diciembre de 2026

- Diseño y plan en Git. Los módulos de los repositorios fuente permanecen intactos. La captura regenerada de Alcance Voz y la copia del motor de Orbit coincidieron con sus referencias.
- 21 pruebas correctas en una exportación limpia sin node_modules. El control combinado devolvió 0 para la demostración reparada, 1 con regresiones y 2 con un archivo ausente. Los cuatro informes JSON fueron idénticos al repetir las pruebas en esa copia.
- [Registro de aceptación](../../aceptacion.md) y [guía rápida](../../../README.md). El piloto se entregó primero en local. La publicación y la prueba remota se realizaron en una segunda etapa.
