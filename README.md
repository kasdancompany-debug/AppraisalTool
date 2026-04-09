# Inventory Appraisal Review

Internal dealership tool: upload an inventory spreadsheet (CSV / Excel), compare **list price** to a **modeled appraisal**, and review or export results. Processing runs in the **browser** by default—no database or external valuation API in v1.

## Requirements

- **Node.js** 18.17+ (matches [Vercel’s default Node](https://vercel.com/docs/functions/serverless-functions/runtimes/node-js#node.js-version))

## Install

```bash
npm install
```

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm start
```

## Push to GitHub

From the project folder (after [creating an empty repo](https://github.com/new) on GitHub—no README, no `.gitignore`):

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

Use your real repo URL (HTTPS or SSH).

## Deploy on Vercel

1. Push the repository to GitHub (see above).
2. In the [Vercel dashboard](https://vercel.com/new), sign in with GitHub and **Import** the repository.
3. **Framework Preset:** Next.js (auto-detected).
4. **Root Directory:** leave default (repository root).
5. **Build Command:** `npm run build` (default).
6. **Install Command:** `npm install` (default).
7. Under **Environment Variables**, add any keys you use locally (see [`.env.example`](.env.example)). For mock-only valuation, `VALUATION_PROVIDER=mock` is enough—or omit it; the app defaults to mock when unset.
8. Deploy.

### Notes

- **Parsing & Excel export** use client-side libraries (`xlsx`, `papaparse`, `exceljs`). They are loaded via **dynamic `import()`** from the main page to keep the initial bundle smaller and avoid pulling Node-only modules into the wrong graph. `next.config.mjs` sets Webpack **fallbacks** (`fs`, `path`, etc.) to `false` for the client bundle so `xlsx` builds cleanly on Vercel.
- **Large files:** Validation limits (e.g. max upload size) are enforced in the app. Very large workbooks may still be constrained by the user’s device memory in the browser.
- To move parsing or valuation to **server actions or API routes** later (e.g. for a hosted valuation API), add routes under `app/api/` and call them from the UI; keep the same `EnrichedInventoryRow` shape for minimal component changes.

## Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Development server       |
| `npm run build`| Production build         |
| `npm run start`| Run production server    |
| `npm run lint` | ESLint (Next.js config)  |
