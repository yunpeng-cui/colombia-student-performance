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

This writes `static/data/students.csv` (committed, about 930 KB), which the site loads at
`/data/students.csv`, plus `static/data/universities.csv` (id to name lookup).

| Column | Meaning |
|---|---|
| `s11`, `pro` | SABER 11 total (sum of 5 subjects), SABER PRO global score |
| `q11`, `qpro` | cohort quartiles, 1 to 4 |
| `gender`, `school`, `stratum`, `program` | F/M, Public/Private, housing stratum 1 to 6, top 5 programs + Other |
| `income`, `edu_mom`, `edu_dad` | ordinal: income band 1 to 7, parental education 1 to 6 (empty = unknown) |
| `uni` | university id (see `universities.csv`) |
| `mat11` `cr11` `cc11` `bio11` `eng11` | SABER 11 subjects (0 to 100) |
| `qr` `cr` `cc` `eng` `wc` `fep` | SABER PRO modules (national percentiles; `fep` on 0 to 300) |

Design drafts for views not built yet: `uv run --with matplotlib scripts/draft_figures.py`
writes `static/drafts/*.png`.

## Develop

```sh
npm run dev          # http://localhost:5173
npm run build        # production build
npm run preview      # serve the build
```

## Pages

| Route | What |
|---|---|
| `/` | The story: setting, quartile mobility, strata bead strings, drafts, call to action |
| `/prototype-1` | Quartile mobility: linked transition heatmap + quartile belt (Q3.1.3) |
| `/prototype-2` | Compare two groups: two belts linked through a difference heatmap |

## Folders not in git

`data/` (raw dataset) and `process_book/` (milestone PDFs) stay local.
