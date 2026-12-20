import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const notes = [
  ['clara', 'Una de las bases sirve.'],
  ['revisada', 'Son dos aires, pero una de las bases sirve. Ya la revisé.'],
  ['duda', 'Creo que una de las bases sirve.'],
  ['contradiccion', 'Una base sirve. No sirve.'],
  // Final erróneo documentado en alcance-voz/docs/pruebas.md con voz sintética.
  ['transcripcion', 'Son dos aires, pero una de las bases sirve. Y en la revise.'],
]

async function capture(root) {
  // Esta operación ejecuta código de la copia local indicada.
  const { review } = await import(pathToFileURL(resolve(root, 'public/review.mjs')))
  const rows = notes.map(([id, text]) => {
    const { before, after, delta, warning } = review(text)
    if (
      ![before, after, delta].every(Number.isSafeInteger) ||
      (warning !== null && !(typeof warning === 'string' && warning.trim()))
    ) {
      throw new Error('Respuesta de Voz inválida.')
    }
    const needsReview = warning !== null
    return {
      id,
      decision: needsReview ? 'review' : 'quote',
      amount: needsReview ? null : after / 100,
      before,
      after,
      delta,
      warning: needsReview,
    }
  })
  return { format: 'alcance-voz-v1', quote: 'COT-1048', rows }
}

if (process.argv.length !== 3) {
  console.error('Uso: node scripts/capture-voz.mjs <copia-de-confianza-de-alcance-voz>')
  process.exitCode = 2
} else {
  try {
    console.log(JSON.stringify(await capture(process.argv[2]), null, 2))
  } catch {
    console.error('No se pudo capturar una respuesta válida de Alcance Voz.')
    process.exitCode = 2
  }
}
