import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { evaluateVoz } from '../src/voz.mjs'

const load = () => JSON.parse(readFileSync(new URL('../examples/voz.json', import.meta.url), 'utf8'))

test('COT-1048 propone RD$7,200 solo para las dos confirmaciones claras', () => {
  const data = load()
  data.rows.reverse()
  assert.deepEqual(evaluateVoz(data), {
    ready: true,
    total: 5,
    passed: 5,
    rows: [
      { id: 'clara', decision: 'quote', amount: 7200, errors: [] },
      { id: 'revisada', decision: 'quote', amount: 7200, errors: [] },
      { id: 'duda', decision: 'review', amount: null, errors: [] },
      { id: 'contradiccion', decision: 'review', amount: null, errors: [] },
      { id: 'transcripcion', decision: 'review', amount: null, errors: [] },
    ],
  })
})

function checkFailure(id, changes, errors) {
  const data = load()
  Object.assign(
    data.rows.find((row) => row.id === id),
    changes,
  )
  const report = evaluateVoz(data)
  assert.equal(report.ready, false)
  assert.equal(report.passed, 4)
  assert.deepEqual(report.rows.find((row) => row.id === id).errors, errors)
}

test('distingue pesos y centavos y bloquea un error de un centavo', () => {
  checkFailure('clara', { after: 7200 }, ['after'])
  checkFailure('revisada', { amount: 720000 }, ['amount'])
  checkFailure('clara', { before: 840001 }, ['before'])
  checkFailure('clara', { delta: -119999 }, ['delta'])
})

test('bloquea cotizar ante una duda incluso con importes internamente coherentes', () => {
  checkFailure(
    'duda',
    {
      decision: 'quote',
      amount: 7200,
      after: 720000,
      delta: -120000,
      warning: false,
    },
    ['decision', 'amount', 'after', 'delta', 'warning'],
  )
})

test('pedir revisión no oculta una rebaja ni excusa la falta de advertencia', () => {
  checkFailure('duda', { after: 720000, delta: -120000 }, ['after', 'delta'])
  checkFailure('contradiccion', { warning: false }, ['warning'])
  checkFailure('transcripcion', { amount: 8400 }, ['amount'])
})

test('rechaza formatos, cotizaciones e identificadores ajenos, duplicados o incompletos', () => {
  const data = load()
  const rows = data.rows
  for (const invalid of [
    null,
    [],
    {},
    { ...data, format: 'otro' },
    { ...data, quote: 'OT-106' },
    { ...data, rows: {} },
    { ...data, rows: rows.slice(1) },
    { ...data, rows: [...rows, rows[0]] },
    { ...data, rows: [rows[1], ...rows.slice(1)] },
    { ...data, rows: [{ ...rows[0], id: 'otra' }, ...rows.slice(1)] },
  ])
    assert.throws(() => evaluateVoz(invalid), Error)
})

test('rechaza tipos erróneos, campos ausentes y centavos no enteros o inseguros', () => {
  for (const changes of [
    { decision: 'otro' },
    { amount: '7200' },
    { amount: Infinity },
    { warning: 'false' },
    { before: '840000' },
    { after: 720000.1 },
    { delta: Number.MAX_SAFE_INTEGER + 1 },
    { after: undefined },
    { amount: undefined },
    { warning: null },
  ]) {
    const data = load()
    Object.assign(data.rows[0], changes)
    assert.throws(() => evaluateVoz(data), Error)
  }
})

test('omite datos incidentales del informe y los mensajes de error', () => {
  const data = load()
  const secret = '::warning::secreto'
  data.rows[0].text = secret
  data.rows[0].expected = { amount: 1 }
  data.rows[0].amount = 1
  const report = evaluateVoz(data)
  assert.equal(report.ready, false)
  assert.deepEqual(report.rows[0], {
    id: 'clara',
    decision: 'quote',
    amount: 1,
    errors: ['amount'],
    changes: { amount: { expected: 7200, actual: 1 } },
  })
  assert.ok(!JSON.stringify(report).includes(secret))
  data.rows[0].id = secret
  assert.throws(
    () => evaluateVoz(data),
    (error) => !error.message.includes(secret),
  )
})

test('el diagnóstico de Voz muestra el importe interno sin ocultar una rebaja indebida', () => {
  const data = load()
  data.rows.find((r) => r.id === 'duda').after = 720000
  const row = evaluateVoz(data).rows.find((r) => r.id === 'duda')
  assert.deepEqual(row.changes, { after: { expected: 840000, actual: 720000 } })
})
