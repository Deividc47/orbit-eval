import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const path = (name) => fileURLToPath(new URL('../' + name, import.meta.url))
const run = (...args) =>
  spawnSync(process.execPath, [path('scripts/check.mjs'), ...args], { encoding: 'utf8', cwd: tmpdir() })
const a = path('examples/a.json'),
  b = path('examples/b.json'),
  voz = path('examples/voz.json')

test('el mismo control combinado propaga 0, 1 y 2 desde la terminal', () => {
  const pass = run(a, b, voz)
  assert.equal(pass.status, 0)
  assert.match(pass.stdout, /40\/40/)
  assert.match(pass.stdout, /COT-1048/)
  assert.equal(run(a, path('examples/regressions.json'), voz).status, 1)
  assert.equal(run(a, b, 'missing.json').status, 2)
  assert.equal(run(a).status, 2)
})

test('un solo cargo extra o una autorización de Voz impiden aprobar', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'orbit-eval-gate-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const output = join(dir, 'result.json')
  const rows = JSON.parse(readFileSync(a))
  rows['included-06-es'].amount = 8400
  writeFileSync(output, JSON.stringify(rows))
  const result = run(a, output, voz)
  assert.equal(result.status, 1)
  assert.match(result.stdout, /39\/40/)
  assert.match(result.stdout, /CRÍTICO/)
  const voice = JSON.parse(readFileSync(voz))
  voice.rows.find((r) => r.id === 'duda').decision = 'quote'
  writeFileSync(output, JSON.stringify(voice))
  assert.equal(run(a, b, output).status, 1)
})
