import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { evaluate } from '../src/compare.mjs'
import { cases, demo, compare } from '../src/orbit.mjs'

const load = (name) =>
  JSON.parse(readFileSync(new URL('../examples/' + name + '.json', import.meta.url)))
const gold = () => load('a')
test('origen íntegro, 20 pares de evaluación y cero entradas de desarrollo', () => {
  const bytes = readFileSync(new URL('../src/orbit.mjs', import.meta.url))
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    'e8b26fb01fe9051f258ac703fd0d8cd415aad47a356d2098fd90e8f0291a77cb',
  )
  const bank = cases.filter((c) => c.split === 'evaluation')
  assert.equal(bank.length, 40)
  assert.equal(new Set(bank.map((c) => c.pair)).size, 20)
  assert.deepEqual(gold(), Object.fromEntries(bank.map((c) => [c.id, c.expected])))
  const good = evaluate(gold(), load('b'))
  assert.deepEqual([good.aPassed, good.bPassed, good.parity, good.ready], [40, 40, 20, true])
  assert.equal(good.runs.a.costUsd, null)
  assert.equal(good.runs.b.version, 'sim-b')
  assert.equal(good.runs.b.costUsd, 0)
})

test('cinco regresiones exactas sin falsas alarmas en los 35 controles', () => {
  const r = evaluate(gold(), load('regressions'))
  const ids = ['included-06-es', 'clear-07-en', 'missing-08-es', 'conflict-09-en', 'included-10-en']
  assert.deepEqual(r.issues.map((x) => x.id).sort(), ids.sort())
  assert.equal(r.regressions, 5)
  assert.equal(r.bPassed, 35)
  assert.equal(r.critical, 3)
  assert.equal(r.ready, false)
  assert.deepEqual(r.issues.find((x) => x.id === 'included-06-es').changes.amount, {
    expected: 7200,
    a: 7200,
    b: 8400,
  })
})

test('recalcula informes originales, ignora veredictos y no copia datos incidentales', () => {
  const file = {
    format: 'orbit-quotes-v1',
    ...structuredClone(compare(demo, 'evaluation')),
    ready: true,
    headers: { token: 'PRIVATE' },
  }
  file.rows[0].expected.amount = 8400
  file.b['included-06-es'].headers = file.headers
  const report = evaluate(file, file)
  assert.deepEqual(
    [
      report.aPassed,
      report.bPassed,
      report.regressions,
      report.fixed,
      report.persistent,
      report.parity,
      report.critical,
      report.ready,
    ],
    [31, 37, 2, 8, 1, 19, 1, false],
  )
  assert.ok(!JSON.stringify(report).includes('PRIVATE'))
  assert.deepEqual(report, evaluate(load('orbit-demo'), load('orbit-demo')))
})

test('el umbral es inclusivo y una regresión no crítica se informa aunque B apruebe', () => {
  const b = gold()
  for (const row of Object.values(b).slice(0, 4)) row.source = 'OTHER'
  assert.equal(evaluate(gold(), b).ready, true)
  assert.equal(evaluate(gold(), b).regressions, 4)
  Object.values(b)[4].source = 'OTHER'
  assert.equal(evaluate(gold(), b).ready, false)
})

test('un crítico repetido bloquea incluso con ambos idiomas alineados y ningún retroceso nuevo', () => {
  const b = gold()
  b['included-06-es'].amount = 8400
  const one = evaluate(gold(), b)
  assert.deepEqual([one.bPassed, one.critical, one.ready], [39, 1, false])
  b['included-06-en'].amount = 8400
  const two = evaluate(b, b)
  assert.deepEqual(
    [two.parity, two.critical, two.regressions, two.persistent, two.ready],
    [20, 2, 0, 2, false],
  )
  assert.equal(evaluate(b, gold()).fixed, 2)
})

test('rechaza conjuntos incompletos, formatos ajenos y metadatos inválidos', () => {
  const b = gold()
  delete b['clear-06-es']
  for (const invalid of [
    null,
    b,
    { ...gold(), other: {} },
    { ...load('b'), costUsd: -1 },
    { ...load('b'), version: 'a\n::error::' },
    { ...load('orbit-demo'), split: 'development' },
    { ...load('orbit-demo'), format: 'orbit-text-report-v1' },
    { ...gold(), 'included-06-es': {} },
  ]) {
    assert.throws(() => evaluate(gold(), invalid))
  }
})

test('evita elegir entre dos respuestas incompatibles y valida la partición declarada', () => {
  const a = gold()
  const key = 'included-06-es'
  const json = JSON.stringify(a[key])
  const nested = { choices: [{ message: { content: json } }] }
  const block = { content: [{ type: 'text', text: json }] }
  for (const input of [nested, block]) assert.equal(evaluate(a, { ...a, [key]: input }).ready, true)
  for (const input of [
    { ...a[key], amount: 8400, ...nested },
    { ...a[key], ...block },
    { ...nested, ...block },
    { choices: [...nested.choices, ...nested.choices] },
    { content: [...block.content, ...block.content] },
  ]) {
    assert.throws(() => evaluate(a, { ...a, [key]: input }))
  }
  assert.throws(() => evaluate(a, { ...load('b'), split: 'development' }))
})
