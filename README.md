# Maths Mayhem 2.0

A mathematical computing workspace for VTU CSE Semester 1, course **1BMATS101: Calculus and Linear Algebra**.

## Run locally

**Requirements:** Node.js 22 or later and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

The production files are generated in `dist/`.

## GitHub Pages deployment

This repository is configured for the GitHub Pages project URL:

`https://homesun001.github.io/MathsMayhem/`

The Vite base path is set in `vite.config.ts`. The workflow in `.github/workflows/deploy.yml` installs dependencies, builds the site, and deploys the `dist/` folder whenever a commit is pushed to `main`.

In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.

## Project structure

- `index.html` — Vite entry HTML, kept at the repository root.
- `src/main.tsx` — React application entry point.
- `src/App.tsx` — main application and navigation.
- `src/components/` — reusable UI components and views.
- `src/engine/` — mathematical solver and scanning logic.
- `src/data/` — VTU course data.
- `design/` — design reference files.
