"""Build the compact datasets the web app loads.

Reads  data/data_academic_performance.xlsx   (raw, git ignored)
Writes static/data/students.csv              (one row per student, served at /data/students.csv)
       static/data/universities.csv          (id -> name lookup, served at /data/universities.csv)

Cleaning steps
  * Quartiles are computed WITHIN this cohort of 12,411 engineering students, for both exams:
      q11  : quartile of the SABER 11 total (sum of MAT, CR, CC, BIO, ENG)
      qpro : quartile of the SABER PRO global score (G_SC)
    We do not use the dataset's QUARTILE column because it is a national reference
    (about half of this cohort sits in its Q4), so it is not comparable with a cohort
    quartile of SABER 11.
  * Codes of 0 / "Not sure" in stratum, income and parental education become empty (unknown).
  * Text categories with a natural order (income bands, parental education) become ordinal ints.
  * The 21 programs collapse to the 5 largest plus "Other" (the rest have < 300 students each).
  * University names move to a lookup table so each student row stays small.
"""

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "data_academic_performance.xlsx"
OUT = ROOT / "static" / "data" / "students.csv"
OUT_UNI = ROOT / "static" / "data" / "universities.csv"

S11_MODULES = {"MAT_S11": "mat11", "CR_S11": "cr11", "CC_S11": "cc11", "BIO_S11": "bio11", "ENG_S11": "eng11"}
# SABER PRO modules are national percentiles (1 to 100); FEP is on a 0 to 300 scale
PRO_MODULES = {"QR_PRO": "qr", "CR_PRO": "cr", "CC_PRO": "cc", "ENG_PRO": "eng", "WC_PRO": "wc", "FEP_PRO": "fep"}

MAIN_PROGRAMS = {
    "INDUSTRIAL ENGINEERING": "Industrial",
    "CIVIL ENGINEERING": "Civil",
    "MECHANICAL ENGINEERING": "Mechanical",
    "CHEMICAL ENGINEERING": "Chemical",
    "ELECTRONIC ENGINEERING": "Electronic",
}

# Household income in legal monthly minimum wages (LMMW), lowest band = 1
INCOME = {
    "less than 1 LMMW": 1,
    "Between 1 and less than 2 LMMW": 2,
    "Between 2 and less than 3 LMMW": 3,
    "Between 3 and less than 5 LMMW": 4,
    "Between 5 and less than 7 LMMW": 5,
    "Between 7 and less than 10 LMMW": 6,
    "10 or more LMMW": 7,
}

# Parental education, 6 ordered levels
EDU = {
    "Ninguno": 1,
    "Incomplete primary": 1,
    "Complete primary": 2,
    "Incomplete Secundary": 2,
    "Complete Secundary": 3,
    "Incomplete technical or technological": 4,
    "Complete technique or technology": 4,
    "Incomplete Professional Education": 4,
    "Complete professional education": 5,
    "Postgraduate education": 6,
}


def quartile(s: pd.Series) -> pd.Series:
    # qcut on raw scores: students with the same score always share a quartile,
    # so group sizes are close to (not exactly) 25%.
    return pd.qcut(s, 4, labels=[1, 2, 3, 4]).astype(int)


def ordinal(s: pd.Series, mapping: dict) -> pd.Series:
    return s.astype(str).str.strip().map(mapping).astype("Int64")


def main() -> None:
    df = pd.read_excel(RAW)

    out = pd.DataFrame()
    out["s11"] = df[list(S11_MODULES)].sum(axis=1)
    out["pro"] = df["G_SC"]
    out["q11"] = quartile(out["s11"])
    out["qpro"] = quartile(out["pro"])
    out["gender"] = df["GENDER"]
    out["school"] = df["SCHOOL_NAT"].str.title()  # Public / Private
    # "Stratum 3" -> 3 ; the 14 rows coded 0 become empty (unknown)
    out["stratum"] = (
        df["STRATUM"].astype(str).str.extract(r"(\d)")[0].astype(float).replace(0, pd.NA).astype("Int64")
    )
    out["program"] = df["ACADEMIC_PROGRAM"].map(MAIN_PROGRAMS).fillna("Other")
    out["income"] = ordinal(df["REVENUE"], INCOME)
    out["edu_mom"] = ordinal(df["EDU_MOTHER"], EDU)
    out["edu_dad"] = ordinal(df["EDU_FATHER"], EDU)

    unis = df["UNIVERSITY"].str.strip()
    lookup = (
        unis.value_counts().rename_axis("name").reset_index(name="n").reset_index(names="id")
    )  # id 0 = largest university
    out["uni"] = unis.map(dict(zip(lookup["name"], lookup["id"])))

    for raw, col in {**S11_MODULES, **PRO_MODULES}.items():
        out[col] = df[raw]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(OUT, index=False)
    lookup[["id", "name", "n"]].to_csv(OUT_UNI, index=False)

    # Quick report so the numbers can be checked against the app
    print(f"wrote {OUT.relative_to(ROOT)}  rows={len(out)}  bytes={OUT.stat().st_size:,}")
    print(f"wrote {OUT_UNI.relative_to(ROOT)}  rows={len(lookup)}")
    print("missing:", out[["stratum", "income", "edu_mom", "edu_dad"]].isna().sum().to_dict())
    print("quartile sizes S11:", out.q11.value_counts().sort_index().to_dict())
    print("quartile sizes PRO:", out.qpro.value_counts().sort_index().to_dict())
    d = out.qpro - out.q11
    print(f"moved up {(d > 0).mean():.1%} | same {(d == 0).mean():.1%} | moved down {(d < 0).mean():.1%}")
    print(pd.crosstab(out.q11, out.qpro, normalize="index").round(3))
    print("SABER PRO mean by stratum:", out.groupby("stratum")["pro"].mean().round(1).to_dict())


if __name__ == "__main__":
    main()
