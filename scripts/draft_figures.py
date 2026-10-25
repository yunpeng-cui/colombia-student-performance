"""Design drafts for views we have NOT built yet (Prototype V1 process book).

These are static mockups drawn with real numbers, so the design can be judged on real data.
Output: static/drafts/*.png (shown as placeholders on the story page).
Run:    uv run --with matplotlib scripts/draft_figures.py
"""

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from matplotlib.patches import FancyBboxPatch

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "static" / "drafts"
d = pd.read_csv(ROOT / "static" / "data" / "students.csv")
unis = pd.read_csv(ROOT / "static" / "data" / "universities.csv")

INK, INK2, INK3, GRID = "#1b1b1a", "#52514e", "#807f7a", "#dcdbd5"
UP, DOWN, SAME = "#1a9e6e", "#e0731f", "#9a9993"
BLUE = "#2a78d6"
plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10, "axes.edgecolor": GRID,
                     "axes.labelcolor": INK2, "xtick.color": INK3, "ytick.color": INK3})


def stamp(fig, text="DRAFT · not built yet"):
    fig.text(0.99, 0.985, text, ha="right", va="top", fontsize=8, color=INK3,
             bbox=dict(boxstyle="round,pad=0.3", fc="white", ec=GRID))


def note(ax, xy, xytext, text):
    ax.annotate(text, xy=xy, xytext=xytext, fontsize=8.5, color=INK2, style="italic",
                arrowprops=dict(arrowstyle="-", color=INK3, lw=0.8))


# ---------------------------------------------------------------- A: module gap shift
def draft_a():
    s = d[d.stratum.notna()]
    pairs = [("English", "eng11", "eng"), ("Math → Quant. reasoning", "mat11", "qr"),
             ("Critical reading", "cr11", "cr"), ("Citizenship", "cc11", "cc"),
             ("Written communication", None, "wc")]

    def gap(col):
        z = (s[col] - s[col].mean()) / s[col].std()
        return z[s.stratum == 6].mean() - z[s.stratum == 1].mean()

    fig, ax = plt.subplots(figsize=(8, 4.2), dpi=160)
    for i, (label, a, b) in enumerate(pairs):
        y = len(pairs) - 1 - i
        ga, gb = (gap(a) if a else None), gap(b)
        ax.axhline(y, color=GRID, lw=0.8, zorder=0)
        if ga is not None:
            ax.annotate("", xy=(gb, y), xytext=(ga, y),
                        arrowprops=dict(arrowstyle="-|>", color=INK2, lw=1.4, shrinkA=7, shrinkB=7))
            ax.scatter(ga, y, marker="D", s=70, facecolor="white", edgecolor=BLUE, lw=1.8, zorder=3)
            ax.text(ga, y + 0.22, f"{ga:.1f}", ha="center", fontsize=8, color=INK3)
        ax.scatter(gb, y, marker="D", s=70, color=BLUE, zorder=3)
        ax.text(gb, y + 0.22, f"{gb:.1f}", ha="center", fontsize=8, color=INK)
        ax.text(-0.08, y, label, ha="right", va="center", fontsize=9.5,
                color=INK if i == 0 else INK2, fontweight="bold" if i == 0 else "normal")
    ax.set_xlim(0, 2.3)
    ax.set_ylim(-0.6, len(pairs) - 0.4)
    ax.set_yticks([])
    ax.set_xlabel("Stratum 6 minus stratum 1, in standard deviations (0 = no gap)")
    for side in ["top", "right", "left"]:
        ax.spines[side].set_visible(False)
    ax.scatter([], [], marker="D", facecolor="white", edgecolor=BLUE, label="SABER 11 (entry)")
    ax.scatter([], [], marker="D", color=BLUE, label="SABER PRO (exit)")
    ax.legend(loc="lower right", frameon=False, fontsize=8.5)
    note(ax, (1.63, 4), (1.05, 3.45), "English: widest gap at both exams")
    fig.suptitle("Draft A · English is where the gap stays widest", x=0.02, ha="left",
                 fontsize=12, fontweight="bold", color=INK)
    fig.text(0.02, 0.905, "Each row is one subject. The arrow runs from the gap at entry to the gap at exit. "
             "Planned: hover a row\nto see the six strata as beads.", fontsize=8.5, color=INK3)
    fig.subplots_adjust(left=0.25, right=0.97, top=0.84, bottom=0.14)
    stamp(fig)
    fig.savefig(OUT / "draft-a-module-shift.png")
    plt.close(fig)


# ---------------------------------------------------------------- B: value added scatter
def draft_b():
    g = d.groupby("uni").agg(n=("pro", "size"), s11=("s11", "mean"), pro=("pro", "mean")).reset_index()
    g = g.merge(unis[["id", "name"]], left_on="uni", right_on="id")
    g = g[g.n >= 100].copy()
    # expected SABER PRO from the student level fit, applied to each university's intake
    b, a = np.polyfit(d.s11, d.pro, 1)
    g["exp"] = a + b * g.s11
    g["va"] = g.pro - g.exp
    g["s11avg"] = g.s11 / 5

    fig, ax = plt.subplots(figsize=(8, 4.8), dpi=160)
    xs = np.linspace(g.s11.min() - 5, g.s11.max() + 5, 50)
    ax.plot(xs / 5, a + b * xs, color=INK3, lw=1, ls="--", zorder=1)
    col = np.where(g.va > 3, UP, np.where(g.va < -3, DOWN, SAME))
    ax.scatter(g.s11avg, g.pro, s=g.n / 3, c=col, alpha=0.8, edgecolor="white", lw=1, zorder=2)
    short = lambda n: (n.split("-")[0].title().replace("Universidad", "U.")
                       .replace("Corporacion Universitaria", "Corp. U.").replace('"', " "))
    labelled = pd.concat([g.nlargest(2, "va"), g.nsmallest(2, "va")]).sort_values("pro")
    offsets = [(1.2, -3.5), (1.6, 2.5), (-6.5, 4.0), (-7.0, 6.5)]  # hand placed to avoid overlaps
    for (_, r), (dx, dy) in zip(labelled.iterrows(), offsets):
        ax.annotate(f"{short(r['name'])} ({r.va:+.0f})", xy=(r.s11avg, r.pro), xytext=(r.s11avg + dx, r.pro + dy),
                    fontsize=7.5, color=INK2, va="center",
                    arrowprops=dict(arrowstyle="-", color=INK3, lw=0.6))
    ax.set_xlabel("Average SABER 11 of incoming students (mean of 5 subjects)")
    ax.set_ylabel("Average SABER PRO")
    for side in ["top", "right"]:
        ax.spines[side].set_visible(False)
    ax.grid(color=GRID, lw=0.5, alpha=0.6)
    ax.text(0.98, 0.04, "Above the dashed line = better than intake predicts", transform=ax.transAxes,
            ha="right", fontsize=8, color=INK3)
    fig.suptitle("Draft B · Same intake, different results", x=0.02, ha="left",
                 fontsize=12, fontweight="bold", color=INK)
    fig.text(0.02, 0.905, f"{len(g)} universities with at least 100 students. Bubble size = students. "
             "Planned: search box, click a bubble to load its belt.", fontsize=8.5, color=INK3)
    fig.subplots_adjust(left=0.1, right=0.97, top=0.85, bottom=0.12)
    stamp(fig)
    fig.savefig(OUT / "draft-b-value-added.png")
    plt.close(fig)
    return g


# ---------------------------------------------------------------- C: your incoming class
def draft_c():
    uni_id = 1  # Universidad Industrial de Santander, a large public university, as the example
    name = unis.loc[unis.id == uni_id, "name"].item().split("-")[0].title()
    c = d[d.uni == uni_id]
    cohort_q1 = d[d.q11 == 1]
    share_q1_stay = (cohort_q1.qpro == 1).mean()
    share_q1_up = (cohort_q1.qpro >= 3).mean()

    fig = plt.figure(figsize=(8, 4.8), dpi=160)
    # mock controls
    for i, (lab, val) in enumerate([("University", name + "  ▾"), ("Program", "All  ▾")]):
        x0 = 0.03 + i * 0.47
        fig.text(x0, 0.86, lab, fontsize=8, color=INK3)
        fig.patches.append(FancyBboxPatch((x0, 0.79), 0.42 if i == 0 else 0.2, 0.055,
                                          boxstyle="round,pad=0.004", transform=fig.transFigure,
                                          fc="white", ec=GRID))
        fig.text(x0 + 0.01, 0.805, val, fontsize=9, color=INK)

    ax = fig.add_axes([0.06, 0.2, 0.6, 0.5])
    rng = np.random.default_rng(1)
    qc = {1: INK, 2: "#c4c3be", 3: "#c4c3be", 4: "#c4c3be"}  # only the bottom quarter is the focus
    jitter = rng.uniform(-0.35, 0.35, len(c))
    ax.scatter(c.s11 / 5, jitter, s=10, c=c.q11.map(qc), alpha=0.85, lw=0)
    cuts = d.groupby("q11").s11.min().sort_index() / 5
    for q in [2, 3, 4]:
        ax.axvline(cuts[q], color=GRID, lw=1)
    for q in [1, 2, 3, 4]:
        lo = cuts[q] if q > 1 else (c.s11.min() / 5)
        hi = cuts[q + 1] if q < 4 else (c.s11.max() / 5)
        n = (c.q11 == q).sum()
        ax.text((lo + hi) / 2, 0.52, f"Q{q}\n{n}", ha="center", fontsize=8.5,
                color=INK if q == 1 else INK3, fontweight="bold" if q == 1 else "normal")
    ax.set_yticks([])
    ax.set_ylim(-0.5, 0.75)
    ax.set_xlabel("SABER 11 at entry (mean of 5 subjects), one dot per student")
    ax.text(0.0, 1.04, "Students in each cohort quartile", transform=ax.transAxes, fontsize=8, color=INK3)
    for side in ["top", "right", "left"]:
        ax.spines[side].set_visible(False)

    side = fig.add_axes([0.71, 0.2, 0.27, 0.5])
    side.axis("off")
    nq1 = (c.q11 == 1).sum()
    side.text(0, 0.95, f"{nq1} students", fontsize=16, fontweight="bold", color=INK, va="top")
    side.text(0, 0.72, "arrive in the bottom quarter.", fontsize=9, color=INK2, va="top")
    side.text(0, 0.52, f"Across the cohort, {share_q1_stay:.0%} of\nstudents like them stayed in\nthe bottom quarter. Only\n{share_q1_up:.0%} reached the top half.", fontsize=9, color=INK2, va="top")
    side.text(0, 0.06, "Planned: links to the belt with\nthis class pinned.", fontsize=8,
              color=INK3, style="italic")
    fig.suptitle("Draft C · Your incoming class", x=0.02, ha="left", fontsize=12,
                 fontweight="bold", color=INK, y=0.98)
    stamp(fig)
    fig.savefig(OUT / "draft-c-incoming-class.png")
    plt.close(fig)
    return name, len(c), nq1, share_q1_stay, share_q1_up


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    draft_a()
    g = draft_b()
    print(g.sort_values("va")[["name", "n", "s11avg", "pro", "va"]].round(1).iloc[[0, 1, -2, -1]].to_string())
    print(draft_c())
    print("wrote", sorted(p.name for p in OUT.glob("*.png")))
