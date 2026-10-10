"""Build the compact dataset the web app loads.

Reads  data/data_academic_performance.xlsx  (raw, git ignored)
Writes static/data/students.csv             (derived, committed, served at /data/students.csv)

Quartiles are computed WITHIN this cohort of 12,411 engineering students, for both exams:
  q11  : quartile of the SABER 11 total (sum of MAT, CR, CC, BIO, ENG)
  qpro : quartile of the SABER PRO global score (G_SC)
We do not use the dataset's QUARTILE column because it is a national reference
(about half of this cohort sits in its Q4), so it is not comparable with a cohort
quartile of SABER 11.
"""

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "data_academic_performance.xlsx"
OUT = ROOT / "static" / "data" / "students.csv"

S11_MODULES = ["MAT_S11", "CR_S11", "CC_S11", "BIO_S11", "ENG_S11"]
MAIN_PROGRAMS = {
    "INDUSTRIAL ENGINEERING": "Industrial",
    "CIVIL ENGINEERING": "Civil",
    "MECHANICAL ENGINEERING": "Mechanical",
    "CHEMICAL ENGINEERING": "Chemical",
    "ELECTRONIC ENGINEERING": "Electronic",
}


def quartile(s: pd.Series) -> pd.Series:
    # qcut on raw scores: students with the same score always share a quartile,
    # so group sizes are close to (not exactly) 25%.
    return pd.qcut(s, 4, labels=[1, 2, 3, 4]).astype(int)


def main() -> None:
    df = pd.read_excel(RAW)

    out = pd.DataFrame()
    out["s11"] = df[S11_MODULES].sum(axis=1)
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

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(OUT, index=False)

    # Quick report so the numbers can be checked against the app
    print(f"wrote {OUT.relative_to(ROOT)}  rows={len(out)}  bytes={OUT.stat().st_size:,}")
    print("quartile sizes S11:", out.q11.value_counts().sort_index().to_dict())
    print("quartile sizes PRO:", out.qpro.value_counts().sort_index().to_dict())
    d = out.qpro - out.q11
    print(f"moved up {(d > 0).mean():.1%} | same {(d == 0).mean():.1%} | moved down {(d < 0).mean():.1%}")
    print(pd.crosstab(out.q11, out.qpro, normalize="index").round(3))


if __name__ == "__main__":
    main()
