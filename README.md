# Before the First Lecture · SABER 11 to SABER PRO

CS1710 final project (Yunpeng Cui, Zhuoying Li). Interactive visualizations of how 12,411
Colombian engineering students move between the high school exit exam (SABER 11) and the
university exit exam (SABER PRO). The story asks how much of the graduation-score gap
between housing strata was already present at university entrance. Comparisons are
descriptive associations, not causal estimates.

## Links

* **Website:** TODO (add the public URL)
* **Video:** TODO (add the screencast URL)
* **Process book:** TODO (add the link or file name)

## Run it

You need **Node 22** and npm (`.nvmrc` pins the version; Node 16 is too old for this stack).
Python is not needed to run the site.

```sh
nvm use              # optional: switch to Node 22
npm install          # install the web dependencies
npm run dev          # then open http://localhost:5173
```

Other commands:

```sh
npm run build        # production build
npm run preview      # serve the build locally
npm test             # 18 data and analysis checks: OLS, grouped dots, quartile paths, map joins
```

## Libraries

| Library | Version | Used for |
|---|---|---|
| [SvelteKit](https://svelte.dev/docs/kit) | 3.0 | routing, prerendered static pages |
| [Svelte](https://svelte.dev) | 5.57 | components; renders most SVG marks |
| [Vite](https://vite.dev) | 8.3 | dev server and build |
| [D3](https://d3js.org) | 7.9 | data loading, scales, geometry, map zoom |
| `@sveltejs/adapter-vercel` | 7.0 | hosting on Vercel |
| pandas, openpyxl (via [uv](https://docs.astral.sh/uv/)) | 2.2+, 3.1+ | optional: rebuild the data files from the raw workbook |

This is the same stack as the course labs. No chart or UI library is used beyond D3: the
charts in `src/` are written for this project. Tests use Node's own test runner.

## Data

**[DATA.md](DATA.md) describes every field** of the raw file and of the files the site loads.

* The site runs from the committed files in `static/data/`. Nothing has to be rebuilt.
* The raw workbook is `data/data_academic_performance.xlsx`
  (source: [Mendeley Data](https://data.mendeley.com/datasets/83tcx8psxv/1), CC BY 4.0).
  It is included in the submission ZIP but git ignored, so after a fresh clone download it to that path.
* Python is only needed to regenerate the exports. With [uv](https://docs.astral.sh/uv/) installed:

```sh
uv sync              # Python dependencies (pandas, openpyxl)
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

Archived design drafts (`static/drafts/*.png`) can be regenerated with
`uv run --with matplotlib scripts/draft_figures.py`.

## Pages

| Route | What |
|---|---|
| `/` or `/#story` | The active seven-chapter scroll story, with numbered chapter navigation and a sticky graphic. |
| `/#story2` | Compatibility hash that opens the same unified story; no separate original-story tab. |
| `/#explore` | University-city map and original source-record table, with shared search and filters. |
| `/prototype-1` | Earlier quartile-mobility prototype: linked transition heatmap, quartile belt and movement summary. |
| `/prototype-2` | Earlier two-group comparison prototype: two quartile belts linked through a difference heatmap. |

### The story

The main page renders `src/lib/components/UnifiedStory.svelte`. Visitors can scroll or
use its seven numbered chapter buttons:

1. **Student paths:** cohort-quartile transition matrix and ribbons, linked by hover and
   click selection, with school type, stratum, gender and program filters.
2. **Exit scores:** graduation-score distributions and housing-stratum means.
3. **Entrance scores:** the same grouped marks move to the entrance-score axis.
4. **Similar entrants:** entrance-adjusted exit scores and the observed versus adjusted
   stratum 6 vs 1 gap (29.2 to 1.6 points for the full cohort).
5. **Bead strings:** three scroll steps, with matching manual controls and narrative, compare entry, exit and exit scores split by
   entrance quartile. Hover or pin a stratum to link its beads across rows.
6. **School sectors:** observed versus adjusted exit means by stratum, with public/private
   high-school comparisons and a school-type selector.
7. **Early support:** an incoming-class strip plot with university/program filters,
   entrance-quartile highlighting, student details and a link that carries the selected university and program group into Explore. The quartile highlight remains a highlight, not a filter.

Interpretation and interaction details:

* Quartiles are computed separately for each exam within the full cohort. Tied scores
  stay together, so groups are close to, rather than exactly, 25%. Filters preserve the
  original quartile assignments. Quartile movement describes relative rank, not learning gain.
* Chapter 1 filters change only the path cohort, its matrix, ribbons and movement summary.
  Later stratum scenes use the full cohort. Visible scope labels distinguish filters from highlighted paths, whose labels and matching student counts persist across the score chapters. Hover previews a path; click pins it; Escape
  or the clear control removes the selection. A pinned path also highlights matching
  grouped dots in the later score scenes without changing their full-cohort averages.
* Chapters 2 to 4 use 1,241 aggregate dots covering all 12,411 students. Each dot represents
  a small group with the same quartile path and stratum and sits at its average scores.
  Clicking opens one real example student's details. In the incoming-class view, each
  dot represents one student.
* `src/lib/adjustment.js` fits OLS with continuous entrance score and categorical stratum
  indicators. Adjusted means compare groups at a common entrance score. School-sector
  comparisons use separate sector models. These comparisons do not establish causation.
* Most entrance axes display the five-subject mean (`s11 / 5`, out of 100); the exit global
  score is out of 300. Bead positions standardize each exam separately; their entrance
  point labels and gaps use the five-subject mean (/100), while exit values use /300. Raw entrance and exit scores are not directly
  comparable as a score difference.
* Fourteen unknown-stratum records remain in cohort totals but are excluded from stratum
  averages and models. Beads with fewer than 50 students are hollow and excluded from
  the displayed max to min gap; school-sector means with fewer than 50 students are hidden.
* “How to read this” offers chapter-specific guidance. Clickable student and group marks
  open `MarkDetails.svelte`; student details can load the original source row.
* The story and Explore share **Color-accessible mode** and **Less motion** settings, with preferences
  saved locally. Color-accessible mode adds alternative palettes and redundant shapes to grouped
  dots and sector comparisons. Light/dark themes and system reduced-motion CSS are supported.

### Explore

`src/lib/components/Explorer.svelte` owns a shared filtered record array for **Map** and
**Records**. Search is accent-insensitive and covers the original record fields. Filters
include city, university, exact source academic program, gender, housing stratum,
high-school sector, entrance/exit quartiles and score ranges, internet and source income
categories. Explore filters are separate from chapter 1's story filters. Active conditions appear as individually removable chips, including the compact program group when carried from the story. Return to the story restores the reading position and selection.

* Map circles represent cities named in the source university labels. Each of the 134
  university labels joins to one of 35 uniquely matched Colombian GeoNames populated
  places. Coordinates identify cities, not precise campuses or students' homes/schools.
  Same-city universities share a marker; select a city to inspect its universities and
  open the corresponding records.
* The map color metric switches between entrance mean, exit mean and average cohort-quartile
  change. Circle size indicates matching students; labels inside circles count universities.
  City means weight each student equally. Color anchors stay fixed across filters; circle
  sizes use a fixed full-cohort area scale, illustrated with numeric size examples. Tiny groups have a minimum visible marker size. Cities below 30 students have dashed outlines; small city and university groups are flagged. City and university lists can sort by student count or either exam mean.
* Map controls support drag to pan, zoom buttons, scroll wheel zoom over the map, city-list
  selection and keyboard activation of markers.
* Records includes all **12,411 rows and 45 original Excel fields**, plus an added source-row
  number. Column groups, sortable headings, pagination, full-record dialogs and filtered
  CSV export are available. Original category strings, candidate codes and scores are
  retained, including the empty `Unnamed: 9` field in the all-fields view.
* The readable overview labels entrance mean and entrance/exit cohort quartiles as derived.
  CSV export includes all filtered rows in the current sort order, with original fields
  and the source-row number; it is not limited to the visible page.
* Preparation and tests reconcile every original exit score and five-subject entrance
  total with the compact data. Browser lookups pair compact and source rows by position
  and check exit scores, so both exports must retain matching row order.
* Source data, coordinates and boundaries are bundled locally; the browser does not send
  student records to a map provider. Empty matches and loading failures have recovery controls.

## Source map

| Area | Main files |
|---|---|
| Root data load, hero, tabs, footer | `src/routes/+page.svelte` |
| Global styles, palettes and preference persistence | `src/routes/+layout.svelte`, `src/lib/preferences.svelte.js` |
| Active story, scroll stages, grouped score scenes and sector chart | `src/lib/components/UnifiedStory.svelte` |
| Transition matrix, path filtering, ribbon layout and selection | `src/lib/components/TransitionHeatmap.svelte`, `src/lib/path-cohort.js`, `src/lib/story-flow.js`, `src/lib/transitions.js` |
| Aggregate dots and adjusted comparisons | `src/lib/display-sample.js`, `src/lib/adjustment.js` |
| Bead strings and standardized summaries | `src/lib/components/StrataStrings.svelte`, `src/lib/strata.js` |
| Incoming-class chart reused by the active story | `src/lib/story2/components/IncomingClass.svelte` |
| Explore filters and source loading | `src/lib/components/Explorer.svelte` |
| Geographic chart and aggregation | `src/lib/components/UniversityMap.svelte`, `src/lib/map-data.js` |
| Table, point details and source-row lookup | `src/lib/components/SourceRecordTable.svelte`, `src/lib/components/MarkDetails.svelte`, `src/lib/student-records.js` |
| Data generation | `scripts/prepare_data.py`, `scripts/prepare_exploration.py` |
| Numerical and data-integrity checks | `tests/` |

D3 supplies data loading, calculations, scales and geometry; Svelte renders most active
SVG marks. The map also uses D3 zoom. Both main panels remain mounted when tabs switch.
The site is prerendered, but CSV loading and chart interactions run in the browser.

### Retained earlier implementations

`StoryJourney.svelte`, `ExplorerLegacy.svelte`, `story2/OriginalStory.svelte` and the frozen
`story2/OriginalStorySnapshot.svelte` preserve earlier designs. The subject-gap and university
performance charts remain in those earlier implementations; they are not currently visible
in the main story or Explore. The active story does reuse `story2/components/IncomingClass.svelte`
and its tooltip utilities. `/prototype-1` and `/prototype-2` remain directly accessible.
Archived source and PNG drafts should not be confused with the active component tree above.

## Geography and source export

Coordinates: [GeoNames cities15000](https://download.geonames.org/export/dump/cities15000.zip), CC BY. Country boundaries: [Natural Earth v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2), public domain. Per-city GeoNames IDs and links, matching method and source archive SHA-256 digests are retained in `static/data/university-places.json`. Neighboring-country boundaries are bundled in `static/data/colombia-context.geojson`.

To regenerate the map join and source record export from the workbook and downloaded geography sources:

```sh
uv run scripts/prepare_exploration.py --raw /path/to/data_academic_performance.xlsx --cities /path/to/cities15000.zip --countries /path/to/ne_50m_admin_0_countries.geojson
```

