import { readFileSync, statSync } from 'node:fs'
import { evaluate } from './compare.mjs'
import { evaluateVoz } from './voz.mjs'
import pkg from '../package.json' with { type: 'json' }

const usage = `Orbit Eval · ${pkg.version}
  orbit-eval compare A.json B.json [--json]
  orbit-eval voz captura.json [--json]

0 aprobado · 1 bloqueado · 2 entrada inválida
Máximo 1 MiB por archivo. Solo cotizaciones de evaluación o captura COT-1048.`

function read(file) {
  const info = statSync(file)
  if (!info.isFile() || info.size > 1048576) throw Error('file')
  return JSON.parse(readFileSync(file, 'utf8'))
}
const labels = { regression: 'REGRESIÓN', failed: 'PERSISTENTE', fixed: 'CORREGIDO' }
const show = (value) =>
  JSON.stringify(value)
    .replaceAll('::', '∷')
    .replace(/[\u0085\u009b\u2028\u2029]/g, ' ')
function summarize(report) {
  if (report.command === 'voz') {
    return [
      'Alcance Voz · COT-1048 · ' + report.passed + '/' + report.total,
      ...report.rows.map(
        (r) =>
          `  ${r.id} · ${r.decision} · ${r.amount === null ? 'sin precio autorizado' : r.amount + ' DOP'} · ${r.errors.map((key) => key + ' esperado ' + r.changes[key].expected + ', recibido ' + r.changes[key].actual).join(' | ') || 'OK'}`,
      ),
    ]
  }
  const r = report
  const details = [
    'Cotizaciones · 20 pares ES/EN · evaluación',
    ...['a', 'b'].map((key) => {
      const meta = r.runs[key]
      return `${key.toUpperCase()}  ${r[key + 'Passed']}/${r.total} · ${meta.version ?? 'sin versión declarada'} · ${meta.costUsd === null ? 'costo desconocido' : 'USD ' + meta.costUsd}`
    }),
    `Regresiones ${r.regressions} · Correcciones ${r.fixed} · Persistentes ${r.persistent}`,
    `Críticos en B ${r.critical} · Pares coherentes ${r.parity}/20 · ES ${r.byLanguage.es.passed}/20 · EN ${r.byLanguage.en.passed}/20`,
  ]
  for (const issue of r.issues) {
    const changes = Object.entries(issue.changes).map(
      ([field, values]) =>
        `${field} esperado ${show(values.expected)}, A ${show(values.a)}, B ${show(values.b)}`,
    )
    details.push(
      `  ${issue.critical ? 'CRÍTICO · ' : ''}${labels[issue.status]} · ${issue.id} · ${changes.join(' | ')}`,
    )
  }
  details.push('Criterio de B · mínimo 36/40, 20/20 pares y cero críticos.')
  return details
}

export function run(argv) {
  if (argv.length === 1 && ['--help', '-h'].includes(argv[0])) {
    console.log(usage)
    return 0
  }
  const json = argv.at(-1) === '--json'
  const [command, ...files] = json ? argv.slice(0, -1) : argv
  let error = 'Uso incorrecto. Consulta orbit-eval --help.'
  try {
    if (!((command === 'compare' && files.length === 2) || (command === 'voz' && files.length === 1)))
      throw Error()
    const inputs = files.map((file, i) => {
      error = `Archivo ${i + 1} ilegible, JSON inválido o tamaño superior a 1 MiB.`
      return read(file)
    })
    error =
      command === 'voz'
        ? 'Se requiere una captura válida de Alcance Voz con cinco casos.'
        : 'Se requieren 40 IDs de evaluación por versión y respuestas válidas de Orbit.'
    const metrics = command === 'compare' ? evaluate(...inputs) : evaluateVoz(inputs[0])
    const report = { version: pkg.version, command, ...metrics }
    const title = `Orbit Eval ${pkg.version} · ${report.ready ? 'APROBADO' : 'BLOQUEADO'}`
    console.log(json ? JSON.stringify(report, null, 2) : [title, ...summarize(report)].join('\n'))
    return report.ready ? 0 : 1
  } catch {
    console.error(json ? JSON.stringify({ code: 2, error }) : 'Orbit Eval · ' + error)
    return 2
  }
}
