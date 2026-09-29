# Dependency Security — Summary (2026-09-29)

## What changed
- `npm audit fix` (in-range updates only, lockfile): patched transitive packages such as
  protobufjs, fast-xml-parser, handlebars, websocket-driver, node-forge, jws, lodash, express, grpc-js.
- `jspdf` ^3.0.4 → ^4.2.1 (critical: path traversal / PDF injection) and `jspdf-autotable`
  ^5.0.2 → ^5.0.8 (supports jspdf 4). Only used by `src/lib/invoice-generator.ts`
  (consultation invoice PDF); it uses basic text/line/table calls that are unchanged in v4.

## Result (`npm audit`)
| | Before | After |
|---|---|---|
| Critical | 5 | **0** |
| High | 21 | 8 |
| Total | 100 | 68 |

## Remaining (not fixed here)
- 8 high: all in Genkit's server-side telemetry chain (`@genkit-ai/*`, `@opentelemetry/*`) and
  `undici`. npm can't update them within the declared ranges (`genkit: "*"`); fixing needs a
  deliberate Genkit upgrade with AI-flow testing. Low exposure: server-only telemetry code.
- 60 moderate: mostly the same chains and dev tooling.

## Verification
- Node smoke test: jsPDF 4 + autoTable (the invoice's calls) produced a valid PDF
- typecheck · lint (0 errors) · unit 47/47 · rules 46/46 · build · E2E 52/52
