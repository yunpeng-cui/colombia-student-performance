# From SABER 11 to SABER PRO

CS1710 final project (Yunpeng Cui, Zhuoying Li). Interactive visualizations of how 12,411
Colombian engineering students move between the high school exit exam (SABER 11) and the
university exit exam (SABER PRO).

## Stack

* **SvelteKit 3 / Svelte 5 / Vite 8 / D3 v7** for the site (same stack as the course labs)
* **uv + pandas** for data prep
* **Vercel** for hosting (`@sveltejs/adapter-vercel`, every page prerendered)

## Setup

Use Node 22 (`nvm use` reads `.nvmrc`). The system's Node 16 is too old for Vite 8.

```sh
nvm use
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
npm test             # numerical checks for correlation, residuals, gaps, and quartile paths
```

## Pages

| Route | What |
|---|---|
| `/#story` | Animated scroll story: setting, quartile mobility, housing strata, shared starting points, action. Followed by interactive flow, subject-gap, and university views. |
| `/#story2` | Original narrative and chart forms, with scroll entrances, a sticky strata comparison driven by the original three text steps, and colorblind-friendly settings. |
| `/#explore` | University city map with zoom, pan, linked detail cards and filters; the full original source-record table with sorting, column groups and CSV export. |
| `/prototype-1` | Quartile mobility: linked transition heatmap + quartile belt (Q3.1.3) |
| `/prototype-2` | Compare two groups: two belts linked through a difference heatmap |

### Interaction and interpretation

* `The story` retains the newer animated story. `story2` preserves the original wording, chart forms, quartile order and chart types. Its chapter entrances animate on scroll. The original strata chart stays beside its original three explanations and changes stage as each explanation reaches the viewport; Back/Next buttons remain available.
* `story2` and Explore share chart settings: blue/orange colorblind mode, reduced animation, and the system reduced-motion preference. The subject-gap, university-score, and incoming-class figures are live SVG charts with hover/focus details and filters, replacing the visible PNG placeholders and Draft labels. Original design images remain archived unchanged. The frozen pre-animation story is retained in `src/lib/story2/OriginalStorySnapshot.svelte`.
* Explore now has two views: **University map** and **Source records**. The old chart-based explorer source is retained in `src/lib/components/ExplorerLegacy.svelte`, but it is no longer the active exploration interface.
* Map circles represent cities named in the source university labels. Each of the 134 university labels joins to one of 35 uniquely matched Colombian GeoNames populated places. They are city coordinates, not precise campus locations or students' home/school locations. Same-city universities share a circle; select a city to reveal its university list and open a university's source records.
* Change the map's color metric between entry mean, exit mean, and average cohort-quartile change. Circle size indicates matching students; labels inside circles count universities. Map means weight each student equally, rather than weighting each university equally. Small groups remain visible and are identified in their details.
* The map supports drag to pan, zoom buttons, Ctrl/Command + wheel zoom, city search/list selection, and keyboard activation of markers. The Filter panel applies city, university, exact source academic program, gender, housing stratum, high school sector, entry/exit ranges, internet and source income categories to both map and table.
* The source table has all **12,411 rows and 45 original Excel fields**, plus a display row number. Readable column groups, sortable headers, pagination, full-record dialogs and filtered CSV export are available. Original category strings, candidate codes and scores are retained. The overview's entry subject mean is explicitly marked as derived. The empty `Unnamed: 9` source column remains available in the all-fields view.
* The full raw workbook is unchanged. Every exported original exit score and five-subject entry total is checked against the original committed compact data, row by row. Existing quartile definitions and analytical calculations are unchanged.
* Source data and coordinates are bundled locally; the browser does not send student records to a map provider.

### Geography and source export

Coordinates: [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip), CC BY. Country boundaries: [Natural Earth v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2), public domain. Per-city GeoNames IDs and links, matching method and source archive SHA-256 digests are retained in `static/data/university-places.json`. Neighboring-country boundaries are bundled in `static/data/colombia-context.geojson`.

To regenerate the map join and source record export from the workbook and downloaded geography sources:

```sh
uv run scripts/prepare_exploration.py --raw /path/to/data_academic_performance.xlsx --cities /path/to/cities15000.zip --countries /path/to/ne_50m_admin_0_countries.geojson
```

## Folders not in git

`data/` (raw dataset) and `process_book/` (milestone PDFs) stay local.
