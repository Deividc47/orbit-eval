import { fileURLToPath } from 'node:url'
import { run } from '../src/cli.mjs'

const args = process.argv.slice(2)
if (args.length && args.length !== 3) {
  console.error('Uso: npm run check -- A.json B.json voz.json')
  process.exitCode = 2
} else {
  const [a, b, voice] = args.length
    ? args
    : ['examples/orbit-demo.json', 'candidate/quotes.json', 'examples/voz.json'].map((file) =>
        fileURLToPath(new URL('../' + file, import.meta.url)),
      )
  const quotesCode = run(['compare', a, b])
  const voiceCode = run(['voz', voice])
  process.exitCode = Math.max(quotesCode, voiceCode)
  console.log(
    [
      'Control conjunto aprobado.',
      'Control conjunto bloqueado.',
      'Entrada inválida. Control sin aprobar.',
    ][process.exitCode],
  )
}
