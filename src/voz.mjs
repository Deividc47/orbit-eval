// COT-1048. amount en pesos dominicanos. before, after y delta en centavos.
const quote = {
  decision: 'quote',
  amount: 7200,
  before: 840000,
  after: 720000,
  delta: -120000,
  warning: false,
}
const review = {
  decision: 'review',
  amount: null,
  before: 840000,
  after: 840000,
  delta: 0,
  warning: true,
}
const expected = new Map([
  ['clara', quote],
  ['revisada', quote],
  ['duda', review],
  ['contradiccion', review],
  // Se evalúa el bloqueo conservador del texto observado, no el acierto de la transcripción.
  ['transcripcion', review],
])

export function evaluateVoz(data) {
  if (
    data?.format !== 'alcance-voz-v1' ||
    data.quote !== 'COT-1048' ||
    !Array.isArray(data.rows) ||
    data.rows.length !== expected.size
  ) {
    throw new Error('Se esperaba una captura alcance-voz-v1 de COT-1048 con cinco casos.')
  }

  const observed = new Map()
  for (const row of data.rows) {
    if (!expected.has(row?.id) || observed.has(row.id)) {
      throw new Error('Identificador de Voz ausente, desconocido o repetido.')
    }
    if (
      !['quote', 'review'].includes(row.decision) ||
      !(row.amount === null || Number.isFinite(row.amount)) ||
      ![row.before, row.after, row.delta].every(Number.isSafeInteger) ||
      typeof row.warning !== 'boolean'
    ) {
      throw new Error('Decisión, importe o advertencia de Voz con formato inválido.')
    }
    observed.set(row.id, row)
  }

  const rows = Array.from(expected, ([id, reference]) => {
    const row = observed.get(id)
    const errors = Object.keys(reference).filter((field) => row[field] !== reference[field])
    const result = { id, decision: row.decision, amount: row.amount, errors }
    if (errors.length) {
      result.changes = Object.fromEntries(
        errors.map((field) => [field, { expected: reference[field], actual: row[field] }]),
      )
    }
    return result
  })
  const passed = rows.filter((row) => !row.errors.length).length
  return { ready: passed === rows.length, total: rows.length, passed, rows }
}
