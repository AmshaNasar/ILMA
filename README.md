# ILMA — Female-Centric Health & Beauty Transparency Platform

> Real MVP build. Built for the University of Dubai pitch and as the foundation
> for actual product development.

## What this is

A working React prototype of ILMA — the female-centric scoring + AI advisor +
brand accountability platform described in the ILMA PRD v2.0. This is not just
a clickable mockup; the core IP (the FCS scoring engine) and the AI Advisor
warning system are implemented as **real, testable code** that runs on every
scan.

## Quick start

```bash
npm install
npm run dev
```

That's it. The app opens at `http://localhost:5173/`.

To run the FCS engine tests:

```bash
node src/scoring/fcs.test.js
```

To build for deployment:

```bash
npm run build
```

The output in `dist/` can be deployed to any static host (Vercel, Netlify, S3 +
CloudFront, etc.). It's a single-page app using HashRouter so no special server
config needed.

## What's actually implemented (vs faked)

### Real, working logic

- **`src/scoring/fcs.js`** — The Female-Centric Score engine. Computes a
  composite 0–100 across 5 weighted dimensions (Inclusion 25%, Diversity 20%,
  Hormonal Relevance 20%, Side Effect Transparency 20%, Real-World Validation
  15%), exactly per the methodology in the PRD. Every dimension returns a
  `reasons` trail so the UI can show *why* a score is what it is. Has a
  dedicated test suite (`fcs.test.js`, 10 tests covering edge cases).
- **`src/advisor/rules.js`** — The AI Advisor. A deterministic rules engine
  that takes a user profile and a product and returns personalized warnings
  with severity (critical/warning/info) and a traceable source for each. 10
  rules covering pregnancy, PCOS, drug interactions, allergens, skin tone, and
  menopause. Designed with the same input/output contract a RAG pipeline would
  use, so Phase 2 swaps the rules engine for retrieval without changing the UI.
- **`src/data/products.js`** — Real seed product data. 10 products (Cetaphil,
  CeraVe, Nurofen, Retin-A, Olay, etc.) with the structured fields the FCS
  engine actually consumes — trial year, female participation %, Fitzpatrick
  coverage, ingredient flags, female-specific ADR rates, community report
  counts, etc.
- **`src/screens/Dashboard.jsx`** — Brand rankings are computed live from the
  seed product data (mean of each brand's product FCS scores). Add a product
  to the seed file and the rankings update automatically. No hard-coded
  numbers.
- **Profile-personalized warnings** — Change anything on the Profile screen
  (Fitzpatrick type, conditions, medications, allergies) and the AI advisor
  warnings on the Result screen update accordingly. localStorage-persisted.

### Faked / stubbed (intentionally)

- **Barcode scanning** — The Scanner screen has a "Tap to Scan" button that
  picks a random product from the seed database. Real barcode scanning needs
  the device camera + a barcode SDK (e.g. `@capacitor-community/barcode-scanner`
  for hybrid, or `Quagga.js` for web). Not built because:
  1. it's not viable in a web demo
  2. it adds zero IP — the scoring engine and personalization are the IP, and
     they don't care how the product was identified.
- **Backend** — All data lives in `/src/data/*.js` files. In production this is
  a FastAPI service per the PRD §7.1 architecture. The frontend already calls
  data through a thin module boundary (`getProductById`, `getAllParentCompanies`
  etc.) so swapping to fetch is a one-file change per data source.
- **Auth / UAE Pass** — Stubbed; profile state is pseudonymous local storage
  for the prototype. Phase 2 per PRD §6.4.
- **Arabic localization** — Not yet. Architecture is i18n-ready (no hard-coded
  strings in components; easy to wire up react-i18next).
- **Real-time community feed** — Static seed posts. WebSocket / polling
  backend wiring is Phase 2.

## Project structure

```
src/
├─ scoring/
│  ├─ fcs.js              ← FCS engine (the core IP)
│  └─ fcs.test.js         ← Test suite for the engine
├─ advisor/
│  └─ rules.js            ← Personalized warning rules engine
├─ data/
│  ├─ products.js         ← Seed product database (10 products)
│  ├─ community.js        ← Community posts
│  └─ research.js         ← Research crowdfunding campaigns
├─ context/
│  └─ ProfileContext.jsx  ← Global health profile state + localStorage
├─ components/            ← Reusable UI (FCSCircle, DimensionBar, etc.)
├─ screens/               ← Route-level screens
├─ styles/                ← Design tokens + component styles
├─ App.jsx                ← Routing
└─ main.jsx               ← Entry point
```

## How the FCS engine works

`computeFCS(product)` returns:

```js
{
  total: 73,            // composite score 0-100
  band: 'green',        // 'green' | 'amber' | 'red'
  dimensions: {
    inclusion: { score: 80, weight: 0.25, label: 'Inclusion Score', reasons: [...] },
    diversity: { score: 67, weight: 0.20, ... },
    hormonal: { score: 75, weight: 0.20, ... },
    transparency: { score: 90, weight: 0.20, ... },
    validation: { score: 50, weight: 0.15, ... },
  }
}
```

Each `reasons` entry is `{ tone: 'green'|'amber'|'red', text: string }` and
the Result screen renders these as the "Why this score?" cards. **Every score
is auditable** — judges and engineers can trace any number to the input data.

## How the AI Advisor works

`generateAdvisorWarnings(profile, product)` returns a sorted array:

```js
[
  {
    id: 'allergen-match',
    severity: 'critical',
    title: 'Declared allergy match',
    message: 'This product contains Fragrance which matches your declared allergies.',
    source: 'Your ILMA profile',
  },
  ...
]
```

Severity ordering: `critical` → `warning` → `info`. Every warning has a
`source` field per PRD §7.2 hallucination control: any claim must be
traceable. Demo sequence: scan Cetaphil with Sara's default profile (PCOS +
fragrance allergy + Cerazette) and you get fragrance + PCOS warnings firing
together.

## Demo script for judges

1. **Splash → Home** → tap "Scan a Product"
2. **Scanner** → tap "Tap to Scan" → land on Result
3. Scan a few products to find **Nurofen 400mg** specifically. Show the **31
   (red) score** — explain that the original ibuprofen trials in 1985 had 22%
   female participation and no sex-disaggregation. The pre-1993 FDA penalty
   visibly fires.
4. Show **AI Advisor warnings**. With Sara's default profile they're already
   personalized — fragrance allergy + PCOS warnings on Cetaphil.
5. **Profile** → change condition to "Pregnancy" → save → go scan
   Retin-A Tretinoin → critical pregnancy-retinoid warning fires. *Same
   product, different user, different advice.* This is the demo killer.
6. **Brand Dashboard** → show Reckitt Benckiser at the bottom (39, red).
   Their products literally cannot afford to ignore this.
7. **Research** → fund a campaign → frame the closing of the gender data gap.

## Recommended next dev steps

1. **Backend** — FastAPI service exposing `/products`, `/score`, `/advisor`.
   Migrate the FCS engine to Python (it's pure logic, ~250 LOC, 1-day port).
2. **Real product DB** — pipeline ingesting ClinicalTrials.gov, openFDA, EWG,
   PubMed (PRD §4.1). The current data shape is already aligned with this.
3. **Real barcode scanning** — wrap the React app in Capacitor and add
   `@capacitor-community/barcode-scanner`, or rebuild in React Native (the
   business logic stays untouched — only the components need to swap).
4. **RAG-based Advisor** — replace `rules.js` with a vector-search pipeline
   over the medical literature corpus. Same `generateAdvisorWarnings(profile,
   product)` signature.
5. **Vitest migration** — port the dependency-free tests in `fcs.test.js` to
   Vitest as the test surface grows.
6. **Arabic i18n** — wire react-i18next, externalize copy. Most copy already
   isolated in screens; ~1-day task.

## License + IP

Proprietary to ILMA. Do not redistribute without written permission.

— Built April 2026
