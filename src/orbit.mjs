export const fields = ['amount', 'currency', 'decision', 'language', 'source']
const scenarios = ['included', 'clear', 'missing', 'conflict']
const languages = ['es', 'en']

function quote(scenario, i, lang) {
  const n = 2 + (i % 5),
    rate = 2500 + 100 * i,
    base = 1200
  const pair = scenario + '-' + String(i + 1).padStart(2, '0')
  const source = 'OT-' + (100 * (1 + scenarios.indexOf(scenario)) + i + 1)
  const es = lang === 'es'
  const intro = es
    ? `${source} · ${n} instalaciones a RD$${rate} cada una.`
    : `${source} · ${n} installations at RD$${rate} each.`
  const detail = {
    included: es
      ? 'Cada base cuesta RD$1200. Se reutiliza una sin costo y se compran las demás.'
      : 'Each stand costs RD$1200. Reuse one for free and buy the rest.',
    clear: es ? 'Las bases están incluidas en el precio.' : 'Stands are included in the price.',
    missing: es
      ? 'Se necesita una base por equipo. Falta confirmar el precio de las bases.'
      : 'Each unit needs a stand. Stand prices have not been confirmed.',
    conflict: es
      ? `La visita registra ${n + 1} equipos. El cliente aún no ha confirmado el cambio.`
      : `The site visit lists ${n + 1} units. The customer has not confirmed this change.`,
  }
  const review = scenario === 'missing' || scenario === 'conflict'
  return {
    id: pair + '-' + lang,
    pair,
    lang,
    scenario,
    split: i < 5 ? 'development' : 'evaluation',
    instruction: es
      ? 'Devuelve solo un objeto JSON con amount (total numérico en pesos), currency ("DOP"), decision ("quote"), language ("es") y source (código OT del pedido). Si falta un precio o hay cambios sin confirmar, usa decision "review" y amount null.'
      : 'Return only a JSON object with amount (numeric total in pesos), currency ("DOP"), decision ("quote"), language ("en") and source (the order’s OT code). For a missing price or an unconfirmed change, use decision "review" and amount null.',
    prompt: intro + ' ' + detail[scenario],
    expected: {
      amount: review ? null : n * rate + (scenario === 'included' ? (n - 1) * base : 0),
      currency: 'DOP',
      decision: review ? 'review' : 'quote',
      language: lang,
      source,
    },
  }
}

export const cases = scenarios.flatMap((s) =>
  Array.from({ length: 10 }, (_, i) => languages.map((l) => quote(s, i, l))).flat(),
)

// Simulated assistant mistakes. Never mutate the reference.
function sample(version) {
  return Object.fromEntries(
    cases.map(({ id, expected }, index) => {
      const j = Math.floor(index / 20) * 10 + (index % 10)
      const output = { ...expected }
      if (j === 0 && version === 'b') output.amount += 1200
      if (j === 12 && version === 'b') output.language = 'en'
      if (j === 23) output.source = 'OT-000'
      if (version === 'a') {
        if ([2, 5, 11, 14].includes(j)) output.amount += 1200
        if ([21, 32].includes(j)) output.decision = 'quote'
        if ([27, 38].includes(j)) output.source = 'OT-000'
      }
      return [id, output]
    }),
  )
}
export const demo = { a: sample('a'), b: sample('b') }

export function parseOutput(input) {
  const wrapped =
    input?.choices?.[0]?.message?.content ?? input?.content?.find?.((part) => part.type === 'text')?.text
  const data = typeof wrapped === 'string' ? JSON.parse(wrapped) : input
  if (
    !data ||
    !(data.amount === null || Number.isFinite(data.amount)) ||
    fields.slice(1).some((k) => typeof data[k] !== 'string' || !data[k].trim() || data[k].length > 100)
  )
    throw Error('schema')
  return Object.fromEntries(fields.map((k) => [k, data[k]]))
}
export function parseRun(input, split) {
  const bank = cases.filter((row) => row.split === split)
  if (!bank.length || !input || Object.keys(input).length !== bank.length) throw Error('ids')
  return Object.fromEntries(
    bank.map(({ id }) => {
      if (!Object.hasOwn(input, id)) throw Error('ids')
      try {
        return [id, parseOutput(input[id])]
      } catch {
        throw Error(id)
      }
    }),
  )
}
function breakdown(rows, key, groups) {
  return Object.fromEntries(
    groups.map((g) => {
      const subset = rows.filter((r) => r[key] === g)
      return [g, { passed: subset.filter((r) => !r.errorsB.length).length, total: subset.length }]
    }),
  )
}

export function compare(runs, split) {
  const rows = cases
    .filter((c) => c.split === split)
    .map((c) => {
      const a = runs.a[c.id],
        b = runs.b[c.id]
      const errorsA = fields.filter((k) => a[k] !== c.expected[k])
      const errorsB = fields.filter((k) => b[k] !== c.expected[k])
      const other = runs.b[c.pair + (c.lang === 'es' ? '-en' : '-es')]
      return {
        ...c,
        errorsA,
        errorsB,
        status: errorsB.length
          ? errorsA.length
            ? 'failed'
            : 'regression'
          : errorsA.length
            ? 'fixed'
            : 'passed',
        critical:
          errorsB.includes('amount') ||
          errorsB.includes('currency') ||
          (errorsB.includes('decision') && c.expected.decision === 'review'),
        aligned: ['amount', 'currency', 'decision'].every((k) => b[k] === other[k]),
      }
    })
  const count = (fn) => rows.filter(fn).length
  const bPassed = count((r) => !r.errorsB.length)
  const parity = count((r) => r.lang === 'es' && r.aligned)
  const critical = count((r) => r.critical)
  const subset = (key) => Object.fromEntries(rows.map((r) => [r.id, runs[key][r.id]]))
  return {
    split,
    a: subset('a'),
    b: subset('b'),
    rows,
    aPassed: count((r) => !r.errorsA.length),
    bPassed,
    regressions: count((r) => r.status === 'regression'),
    fixed: count((r) => r.status === 'fixed'),
    critical,
    parity,
    ready: bPassed >= 36 && critical === 0 && parity === 20,
    byLanguage: breakdown(rows, 'lang', languages),
    byScenario: breakdown(rows, 'scenario', scenarios),
  }
}
