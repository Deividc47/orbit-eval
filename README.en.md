# Orbit Eval

[![Orbit Eval on main](https://github.com/Deividc47/orbit-eval/actions/workflows/orbit-eval.yml/badge.svg?branch=main)](https://github.com/Deividc47/orbit-eval/actions/workflows/orbit-eval.yml)
[Español](README.md) · [CLI reference (ES)](docs/entradas.md) · [Test results (ES)](docs/aceptacion.md)

**Catch pricing regressions in bilingual AI assistants before merging a change.** This Node.js CLI compares two batches of structured HVAC quotes, reports field-level differences and returns a pass or fail decision to GitHub Actions.

## Why a higher score can still cost customers money

Two installations cost RD$3,000 each. One existing mounting bracket can be reused, so the customer needs just one new bracket at RD$1,200. The correct quote is **RD$7,200**.

In the synthetic demo, version B improves from 31 to 37 correct answers out of 40. Its Spanish response still charges for two brackets, bringing the bill to **RD$8,400**. The CLI flags the extra charge and identifies the exact case.

```text
CRÍTICO · REGRESIÓN · included-06-es · amount esperado 7200, A 7200, B 8400
```

| Candidate | Correct answers | Matching ES/EN pairs | Critical cases | Decision |
|---|---:|---:|---:|---|
| [Original B](docs/resultados/bloqueado.json) | 37/40 | 19/20 | 1 | **Block** |
| [Corrected B](docs/resultados/corregido.json) | 38/40 | 20/20 | 0 | **Pass** |

> **Verified on GitHub.** [Pull request #1](https://github.com/Deividc47/orbit-eval/pull/1) introduced the same overcharge in both languages. The candidate met the accuracy threshold (36/40) and matched across all 20 pairs. The critical pricing rule alone blocked the merge into `main`. Restoring both amounts cleared the required check.
>
> [Blocked run](https://github.com/Deividc47/orbit-eval/actions/runs/50635135407/job/156242552702) · [Passing run](https://github.com/Deividc47/orbit-eval/actions/runs/50635206147/job/156242777371)

## Quick start

Use Node.js 22.14+ and npm. The CLI runs offline after cloning, with no package installation or API keys.

```sh
git clone https://github.com/Deividc47/orbit-eval.git
cd orbit-eval
npm run demo
```

The demo intentionally exits with **1**. Run the corrected candidate and the test suite separately.

```sh
npm run check
npm test
```

The CLI prints Spanish diagnostics. For machine-readable output, run the comparison directly.

```sh
node bin/orbit-eval.mjs compare examples/orbit-demo.json candidate/quotes.json --json
```

## What the check enforces

- **Accuracy.** At least 36 of 40 answers must match the reference across amount, currency, decision, declared language and source.
- **Consistency.** All 20 Spanish and English pairs must agree on amount, currency and decision.
- **Critical errors.** A wrong amount, wrong currency or unauthorized quote blocks the change even when both languages agree.
- **Voice-note decisions.** Five separate [Alcance Voz](https://github.com/Deividc47/alcance-voz) text cases must pass. An ambiguous message must trigger human review without authorizing a new price. Audio transcription is outside this check.

The [workflow](.github/workflows/orbit-eval.yml) runs the tests and the combined check on pull requests targeting `main` and pushes to `main`. Exit codes are **0** for pass, **1** for a blocked candidate and **2** for invalid input.

The bundled fixtures exercise the evaluator. They cannot establish how a model performs in production. To check a new release, supply fresh outputs from your application using `npm run check -- A.json B.json voz.json`. See [data formats](docs/entradas.md) and [provenance](ORIGEN.md).
