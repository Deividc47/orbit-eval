import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const path = (file) => fileURLToPath(new URL('../' + file, import.meta.url))
const a = path('examples/a.json')
const b = path('examples/b.json')
const bad = path('examples/regressions.json')
const run = (...args) =>
  spawnSync(process.execPath, [path('bin/orbit-eval.mjs'), ...args], { encoding: 'utf8', cwd: tmpdir() })

test('permite trabajar desde otra carpeta y muestra ayuda', () => {
  const help = run('--help')
  assert.equal(help.status, 0)
  assert.match(help.stdout, /compare/)
  assert.equal(run().status, 2)
  const ok = run('compare', a, b, '--json')
  assert.equal(ok.status, 0)
  const data = JSON.parse(ok.stdout)
  assert.equal(data.ready, true)
  assert.equal(data.version, '0.1.0')
  assert.equal(data.runs.a.costUsd, null)
  assert.equal(data.runs.b.version, 'sim-b')
  assert.equal(ok.stderr, '')
})

test('la comparación humana y JSON identifican el cargo extra y bloquean', () => {
  const out = run('compare', a, bad)
  assert.equal(out.status, 1)
  assert.match(out.stdout, /BLOQUEADO/)
  assert.match(out.stdout, /included-06-es.*amount.*7200.*8400/)
  const json = run('compare', a, bad, '--json')
  assert.equal(json.status, 1)
  assert.equal(JSON.parse(json.stdout).regressions, 5)
  const voz = run('voz', path('examples/voz.json'), '--json')
  assert.equal(voz.status, 0)
  assert.equal(JSON.parse(voz.stdout).passed, 5)
})

test('entrada inválida sale con 2, evita filtrar secretos y limita el tamaño', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'orbit-eval-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'case.json')
  for (const input of [
    'PRIVATE',
    JSON.stringify({ headers: 'PRIVATE' }),
    ' '.repeat(1048576) + readFileSync(a, 'utf8'),
  ]) {
    writeFileSync(file, input)
    const result = run('compare', a, file, '--json')
    assert.equal(result.status, 2)
    assert.equal(result.stdout, '')
    assert.equal(JSON.parse(result.stderr).code, 2)
    assert.doesNotMatch(result.stderr, /PRIVATE/)
  }
  assert.equal(run('compare', a, 'not-found.json').status, 2)
  assert.equal(run('compare', a).status, 2)
  assert.equal(run('voz', a).status, 2)
})

test('los campos observados no inyectan instrucciones ni líneas en la salida', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'orbit-eval-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'case.json')
  const data = JSON.parse(readFileSync(a))
  data['clear-08-en'].source = 'OT-1\n::error::bad\u001b[32m'
  data['clear-08-en'].headers = { authorization: 'SECRET' }
  writeFileSync(file, JSON.stringify(data))
  const out = run('compare', a, file)
  assert.equal(out.status, 0)
  assert.doesNotMatch(out.stdout, /^::|\u001b|SECRET/m)
  assert.match(out.stdout, /clear-08-en/)
})
