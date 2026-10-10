# From SABER 11 to SABER PRO

CS1710 final project (Yunpeng Cui, Zhuoying Li). Interactive visualizations of how 12,411
Colombian engineering students move between the high school exit exam (SABER 11) and the
university exit exam (SABER PRO).

## Stack

* **SvelteKit 3 / Svelte 5 / Vite 8 / D3 v7** for the site (same stack as the course labs)
* **uv + pandas** for data prep
* **Vercel** for hosting (`@sveltejs/adapter-vercel`, every page prerendered)

## Setup

```sh
npm install          # web dependencies
uv sync              # python dependencies (pandas, openpyxl)
```

## Data

The raw file is **not committed**. Put it at `data/data_academic_performance.xlsx`
(source: [Mendeley Data](https://data.mendeley.com/datasets/83tcx8psxv/1)), then run:

```sh
npm run data         # = uv run scripts/prepare_data.py
```

This writes `static/data/students.csv` (committed, about 400 KB), which the site loads at
`/data/students.csv`. Columns: `s11` (SABER 11 total), `pro` (SABER PRO global score),
`q11` / `qpro` (cohort quartiles, 1 to 4), `gender`, `school`, `stratum`, `program`.

## Develop

```sh
npm run dev          # http://localhost:5173
npm run build        # production build
npm run preview      # serve the build
```

## Pages

| Route | What |
|---|---|
| `/` | Index of prototypes |
| `/prototype-1` | Quartile mobility: linked transition heatmap + quartile belt (Q3.1.3) |
| `/prototype-2` | Compare two groups: two belts linked through a difference heatmap |

## Folders not in git

`data/` (raw dataset) and `process_book/` (milestone PDFs) stay local.
