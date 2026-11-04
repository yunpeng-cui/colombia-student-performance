# Design and color-vision review

Reviewed November 4, 2026. The implemented changes are in the local website.

## 1. Color must have a second cue

**Observation:** Under full-severity protanopia and deuteranopia simulation, the earlier six-hue stratum palette made some groups look similar, particularly strata 2 and 4. Six different hues alone were insufficient.

**Principle:** Lab 6 recommends redundant encoding of the same variable, and checking rendered results rather than judging colors from code. Lecture 8 emphasizes contrast, grouping, and perceptual hierarchy.

**Fix:** The Clear colors option uses six ordered samples of Cividis for housing strata, with distinct circle, square, triangle, diamond, cross, and star markers. Direct row labels remain visible. Light and dark themes use separate ranges to keep marks visible. Public/private comparisons retain blue circles versus orange squares. The incoming-class highlight uses both color and marker size, plus labeled quartile boundaries. Map values use an ordered luminance ramp and numeric labels.

**Verification:** Reviewed full rendered screenshots with both simulations in both themes. The order of stratum luminance remains increasing under both simulations. Minimum opaque stratum-mark/background contrast is 3.14:1 in light mode and 3.19:1 in dark mode across normal, protanopia, and deuteranopia checks. These are simulation-based checks, not a guarantee that every viewer perceives every hue separately; identities remain encoded by position, labels, and shape.

## 2. Expose useful controls without adding prose

**Observation:** A settings menu hid the two global display choices and required an extra click.

**Principle:** Lecture 5 discusses discoverability. Lecture 4 recommends removing nonessential ink and choosing clear encodings for the reader's task.

**Fix:** Two visible checkboxes, Clear colors and Less motion, replace the menu. There is no box or descriptive paragraph. Both controls use the existing shared preferences and persist across the story and explorer. At 390px the header uses two rows so navigation, both checkboxes, and the theme control remain visible without horizontal overflow.

## 3. Preserve the comparisons and the story

**Observation:** A color change must not change statistics or imply a new ranking.

**Principle:** Lecture 4 prioritizes position on a common scale, proportional data ink, and graphical integrity. Labs 4 and 5 distinguish shared filtering, linking, and narrative reconfiguration.

**Fix:** Exit-score comparisons retain the same /300 axis, entry-adjusted models, sample-size thresholds, and numbers. Housing strata stay in numerical row order; color is a redundant ordered cue. Ribbon selection highlights students rather than removing them. Master filters still change the map, summary counts, and records together. Methods and individual records remain available on demand.

## Evidence

- [Light theme, protanopia](review/cvd/light-protanopia.png) / [before](review/cvd/before-light-protanopia.png)
- [Light theme, deuteranopia](review/cvd/light-deuteranopia.png) / [before](review/cvd/before-light-deuteranopia.png)
- [Dark theme, protanopia](review/cvd/dark-protanopia.png) / [before](review/cvd/before-dark-protanopia.png)
- [Dark theme, deuteranopia](review/cvd/dark-deuteranopia.png) / [before](review/cvd/before-dark-deuteranopia.png)
- [Numerical contrast and luminance results](review/cvd/contrast-check.json)
- 11 existing data/analysis checks pass; production build passes.

## Materials and method

Course references: `04-Effective.pdf`, `05-Interaction.pdf`, `06-DataStories.pdf`, `07-Storyboards.pdf`, `08-Perception.pdf`, and Labs 4–6 in the supplied CS1710 course folder. Their principles informed the checks above; classroom exercises were treated as reference material rather than instructions to change unrelated files.

Palette: [Nuñez, Anderton & Renslow (2018), Cividis](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0199239). Housing-stratum colors use D3's Cividis interpolation at 0.05–0.60 in light mode and 0.40–0.95 in dark mode.

Simulation: Machado, Oliveira & Fernandes (2009), using the severity-100 matrices [published in Colorspacious](https://github.com/njsmith/colorspacious/blob/master/colorspacious/cvd.py). Screenshots were decoded from sRGB to linear RGB, transformed by each matrix, clipped to the display gamut, and encoded back to sRGB. This is a numerical simulation of the captured rendering, not an artistic recoloring or a medical test.
