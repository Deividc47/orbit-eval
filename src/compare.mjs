import { compare, parseRun } from './orbit.mjs'

const split = 'evaluation'

function readSide(input, side) {
  let results = input
  let version = null
  let costUsd = null
  const format = input?.format ?? 'map'
  if (format === 'orbit-quotes-v1') {
    if (input.split !== split) throw Error('split')
    results = input[side]
  } else if (format === 'orbit-eval-run-v1') {
    results = input.results
    version = input.version
    costUsd = input.costUsd ?? null
    if (typeof version !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(version))
      throw Error('version')
    if (costUsd !== null && (!Number.isFinite(costUsd) || costUsd < 0)) throw Error('cost')
  } else if (format !== 'map') throw Error('format')
  return { answers: parseRun(results, split), meta: { format, version, costUsd } }
}

export function evaluate(inputA, inputB) {
  const a = readSide(inputA, 'a')
  const b = readSide(inputB, 'b')
  const report = compare({ a: a.answers, b: b.answers }, split)
  const issues = report.rows
    .filter((row) => row.status !== 'passed')
    .map((row) => {
      const changes = {}
      for (const field of new Set([...row.errorsA, ...row.errorsB])) {
        changes[field] = {
          expected: row.expected[field],
          a: a.answers[row.id][field],
          b: b.answers[row.id][field],
        }
      }
      return { id: row.id, language: row.lang, status: row.status, critical: row.critical, changes }
    })
  return {
    split,
    runs: { a: a.meta, b: b.meta },
    total: report.rows.length,
    aPassed: report.aPassed,
    bPassed: report.bPassed,
    parity: report.parity,
    regressions: report.regressions,
    fixed: report.fixed,
    persistent: issues.filter((row) => row.status === 'failed').length,
    critical: report.critical,
    byLanguage: report.byLanguage,
    byScenario: report.byScenario,
    ready: report.ready,
    issues,
  }
}
