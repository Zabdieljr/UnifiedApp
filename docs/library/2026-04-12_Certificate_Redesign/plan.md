# Plan: Share Certificate Redesign — 2026-04-12

## Goal

Redesign the digital share certificate to visually match the physical "Título de Acción Participativa" document. Add all required legal fields, representative signatures, and PDF export.

## New Fields

### `HubSettings` (global, all investors)
| Field | Purpose | Example |
|-------|---------|---------|
| `companyName` | Issuing entity name | "Premium Select Naturals S.A.S." |
| `companyNIT` | Company NIT | "901995475-2" |
| `companyTagline` | Legal entity description | "Sociedad por Acciones Simplificada de BIC" |
| `certificateBodyText` | The body paragraph on the certificate | Long descriptive text |
| `representativeName` | Legal representative name | "Eduardo Alexander Jaimes Arévalo" |
| `representativeTitle` | Rep title | "Representante Legal" |
| `representativeCC` | Rep CC number | "7316522" |
| `secretaryName` | Company secretary name | "María Margarita Becerra" |
| `secretaryCC` | Secretary CC number | "52884689" |

### `InvestorProfile` (per-investor)
| Field | Purpose |
|-------|---------|
| `buyerNIT` | Titular/buyer NIT number |
| `notarizedDocumentURL` | URL to the scanned/notarized PDF for download |

## Components

### `ShareCertificate` (investors/page.tsx)
- Replace dark amber shell → cream parchment (`#f5e6c0` background, `#7a5a1a` border)
- Match physical layout: emblem → title → CONSECUTIVO → company/NIT → value box → body text → titular box → two signature columns
- Add tulip SVG emblem (matching physical certificate icon)
- PDF export: `handlePrint()` opens a new window with the certificate HTML + inline styles and calls `window.print()`
- Notarized document: conditional link button when `profile.notarizedDocumentURL` is set
- Front face: uses `ref` so the DOM node can be serialized for print
- Back face: parchment style with terms (same look as front)

### `CertificateSettingsTab` (admin/investors/page.tsx)
- 7th admin tab ("Certificate")
- Form: company name, NIT, tagline, body text, rep name/title/CC, secretary name/CC
- Save via `saveCertificateSettingsAction`
- Also: extend Certificate Details card (Accounting tab) with `buyerNIT` + `notarizedDocumentURL` fields per investor

## Server Actions

### `saveCertificateSettingsAction(settings)` — new
Saves company/rep hub-level certificate settings to `settings/investors_hub` (merged).

### `getHubSettingsAction` — updated  
Returns all new HubSettings fields.

### `updateInvestorMetaAction` — updated  
Accepts `buyerNIT` and `notarizedDocumentURL` in the `meta` partial.

## File Changelist

| File | Change |
|------|--------|
| `src/app/actions/investor-actions.ts` | Add HubSettings + InvestorProfile fields; add `saveCertificateSettingsAction` |
| `src/app/(dashboard)/investors/page.tsx` | Redesign certificate + PDF export |
| `src/app/(dashboard)/admin/investors/page.tsx` | Extend cert meta form + add CertificateSettingsTab |
