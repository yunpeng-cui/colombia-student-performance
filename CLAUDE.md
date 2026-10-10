# CLAUDE.md

Guidance for Claude when working in this repo.

## Project

CS1710 final project. Coordinated D3 views of SABER 11 to SABER PRO performance for
12,411 Colombian engineering students. Audience: university engineering program directors.

## Commands

```sh
npm install && uv sync
npm run data      # rebuild static/data/students.csv from data/*.xlsx
npm run dev       # http://localhost:5173
npm run build
```

## Stack and conventions (match the course labs)

* SvelteKit 3 / Svelte 5 / Vite 8, JS only. No svelte.config.js: options go to `sveltekit()` in `vite.config.js`.
* Runes mode forced: `$state`, `$derived`, `$effect`, `$props`. No `export let`, `$:`, or slots.
* Use the `#lib` alias (Node subpath import), not `$lib`.
* D3 for scales, data loading, and math. Svelte renders the marks with `{#each}`.
* Colors live as CSS variables in `src/routes/+layout.svelte` (`--up`, `--down`, `--same`, surfaces, text). Light and dark both defined.
* Adapter: `@sveltejs/adapter-vercel`; `src/routes/+layout.js` sets `prerender = true`.

## Data

* `data/` and `process_book/` are git ignored. Only the derived `static/data/students.csv` is committed.
* Quartiles (`q11`, `qpro`) are cohort quartiles computed in `scripts/prepare_data.py`. Do not use the raw `QUARTILE` column (national reference, skewed).
* Filtering a subset must NOT recompute quartile cut points.

## Coordination pattern

* Page owns shared state. `filters` = FILTERING (remove rows, recompute everything).
  `pinned` / `hovered` selection = LINKING (highlight matches, remove nothing). `active = hovered ?? pinned`.
* Selection shape is defined in `src/lib/transitions.js` (`cell`, `from`, `to`, `dir`), and `matches()` decides highlight.

## Git

Small commits after each working feature. Remind the user to commit; do not push without asking.
