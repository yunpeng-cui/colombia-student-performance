# Data description

## Raw file

* **File:** `data/data_academic_performance.xlsx` (2.8 MB, one sheet named `SABER11_SABERPRO`)
* **Size:** 12,411 rows, 45 columns
* **Unit:** one row per student. Each student is a Colombian engineering student matched across two national exams run by ICFES: SABER 11 (end of high school) and SABER PRO (end of university).
* **Source:** Delahoz-Dominguez, Zuluaga and Fontalvo-Herrera (2020). Dataset of academic performance evolution for engineering students. *Data in Brief*, 30, 105537.
* **Download:** [Mendeley Data](https://data.mendeley.com/datasets/83tcx8psxv/1), DOI 10.17632/83tcx8psxv.1, license CC BY 4.0
* **In git:** the workbook itself is git ignored. `static/data/source-records.csv` is a full CSV copy of it (same rows, same columns, same order), so the repo and the website still carry every raw field.

## Raw fields

| Field | Type | Meaning | Values |
|---|---|---|---|
| `COD_S11` | text | SABER 11 record code | unique per row |
| `GENDER` | category | student gender | F (5,043), M (7,368) |
| `EDU_FATHER`, `EDU_MOTHER` | category | highest education of each parent | 10 levels from "Ninguno" (none) to "Postgraduate education", plus "Not sure" and "0" |
| `OCC_FATHER`, `OCC_MOTHER` | category | occupation of each parent | 11 occupations (Independent, Operator, Executive, Home, Retired ...), plus "0" |
| `STRATUM` | category | housing stratum: Colombia's neighborhood tiers, 1 = lowest income | "Stratum 1" to "Stratum 6"; "0" in 14 rows |
| `SISBEN` | category | level in SISBEN, the government social aid classification | Level 1 to 3, another level, not classified, "0" |
| `PEOPLE_HOUSE` | category | people living in the household | words: "One" to "Twelve or more", "0" |
| `Unnamed: 9` | empty | blank column in the workbook | always empty |
| `INTERNET`, `TV`, `COMPUTER`, `WASHING_MCH`, `MIC_OVEN`, `CAR`, `DVD`, `FRESH`, `PHONE`, `MOBILE` | Yes / No | household has: internet, TV, computer, washing machine, microwave, car, DVD player, `FRESH` (not defined by the source; likely a refrigerator), landline, mobile phone | Yes, No |
| `REVENUE` | category | monthly household income, in legal monthly minimum wages (LMMW) | 7 bands from "less than 1 LMMW" to "10 or more LMMW", plus "0" |
| `JOB` | category | whether the student works | No; Yes, less than 20 hours per week; Yes, 20 hours or more per week; "0" |
| `SCHOOL_NAME` | text | high school name | 3,735 schools |
| `SCHOOL_NAT` | category | high school sector | PUBLIC (5,846), PRIVATE (6,565) |
| `SCHOOL_TYPE` | category | high school track | ACADEMIC, TECHNICAL, TECHNICAL/ACADEMIC, "Not apply" (5 rows) |
| `MAT_S11`, `CR_S11`, `CC_S11`, `BIO_S11`, `ENG_S11` | integer | SABER 11 subject scores: math, critical reading, citizen competencies, biology, English | 0 to 100 |
| `Cod_SPro` | text | SABER PRO record code | 12,395 distinct (16 codes appear twice) |
| `UNIVERSITY` | text | university name, then city (`NAME-CITY`) | 134 universities |
| `ACADEMIC_PROGRAM` | category | engineering program | 21 programs; Industrial (5,318) and Civil (3,320) are the largest |
| `QR_PRO`, `CR_PRO`, `CC_PRO`, `ENG_PRO`, `WC_PRO` | integer | SABER PRO modules: quantitative reasoning, critical reading, citizen competencies, English, written communication | 1 to 100 (`WC_PRO` starts at 0); we read them as national percentiles |
| `FEP_PRO` | integer | SABER PRO module: formulation of engineering projects | 1 to 300 |
| `G_SC` | integer | SABER PRO global score (scale 0 to 300) | 37 to 247, mean 162.7 |
| `PERCENTILE` | integer | percentile rank supplied with the SABER PRO result (not defined further by the source) | 1 to 100 |
| `2ND_DECILE` | integer | rank group, named "second decile" by the source (not defined further) | 1 to 5 |
| `QUARTILE` | integer | national reference quartile | 1 to 4, mean 3.2 |
| `SEL` | integer | socioeconomic level of the student | 1 to 4 |
| `SEL_IHE` | integer | socioeconomic level of the university | 1 to 4 |

### Things to know before using it

* **Missing values:** there are no blank cells (except `Unnamed: 9`). Unknown answers are coded as the text "0", and as "Not sure" for parental education.
* **Mixed language:** a few category labels are still in Spanish ("Ninguno", "Nueve", "Once").
* **Quartiles:** we do not use the source `QUARTILE`. It is a national reference, so about half of this cohort sits in its top group. The site computes its own quartiles inside the cohort (`q11`, `qpro` below).
* **Scores are not comparable across exams:** SABER 11 subjects are out of 100, the SABER PRO global score is out of 300.

## Derived files (what the website loads)

All of these live in `static/data/` and are committed. Row order always matches the raw workbook.

| File | Size | Built by | Content |
|---|---|---|---|
| `students.csv` | 12,411 rows, 23 columns | `scripts/prepare_data.py` | compact numeric file for the charts (columns below) |
| `universities.csv` | 134 rows | `scripts/prepare_data.py` | `id`, `name`, `n` (students); id 0 is the largest university |
| `source-records.csv` | 12,411 rows, 46 columns | `scripts/prepare_exploration.py` | all 45 raw fields, unchanged, plus `RECORD_ROW` (row number, from 1) |
| `university-places.json` | 134 universities, 35 cities | `scripts/prepare_exploration.py` | city of each university matched to GeoNames coordinates (city level, not campus) |
| `colombia-context.geojson` | 6 countries | `scripts/prepare_exploration.py` | Natural Earth boundaries for Colombia and its neighbors |

### `students.csv` columns

| Column | Meaning | From raw |
|---|---|---|
| `s11` | SABER 11 total: sum of the 5 subjects (0 to 500) | `MAT_S11` + `CR_S11` + `CC_S11` + `BIO_S11` + `ENG_S11` |
| `pro` | SABER PRO global score | `G_SC` |
| `q11`, `qpro` | cohort quartile of `s11` and of `pro`, 1 to 4 (ties stay together) | computed |
| `gender` | F / M | `GENDER` |
| `school` | Public / Private | `SCHOOL_NAT` |
| `stratum` | 1 to 6; empty for the 14 unknown rows | `STRATUM` |
| `program` | Industrial, Civil, Mechanical, Chemical, Electronic, Other (789) | `ACADEMIC_PROGRAM` |
| `income` | band 1 to 7; empty = unknown (279) | `REVENUE` |
| `edu_mom`, `edu_dad` | level 1 to 6; empty = unknown (567 and 798) | `EDU_MOTHER`, `EDU_FATHER` |
| `uni` | university id (see `universities.csv`) | `UNIVERSITY` |
| `mat11`, `cr11`, `cc11`, `bio11`, `eng11` | SABER 11 subjects | same names with `_S11` |
| `qr`, `cr`, `cc`, `eng`, `wc`, `fep` | SABER PRO modules | same names with `_PRO` |

To rebuild these files from the raw workbook, see the Data section of `README.md`.
