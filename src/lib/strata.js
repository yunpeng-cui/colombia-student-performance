import * as d3 from 'd3';

/** Housing strata, 1 = lowest income area, 6 = highest. */
export const STRATA = [1, 2, 3, 4, 5, 6];

/** Groups smaller than this are drawn hollow and left out of the gap (too few to trust). */
export const MIN_N = 50;

/** Rows of the bead view. `kind` says which score the row uses. */
export const ROWS = [
	{ key: 'entry', label: 'SABER 11', sub: 'end of high school', kind: 's11' },
	{ key: 'exit', label: 'SABER PRO', sub: 'end of university', kind: 'pro' },
	{ key: 'q1', label: 'Started in Q1', sub: 'bottom 25%', kind: 'pro', q: 1 },
	{ key: 'q2', label: 'Started in Q2', sub: '', kind: 'pro', q: 2 },
	{ key: 'q3', label: 'Started in Q3', sub: '', kind: 'pro', q: 3 },
	{
		key: 'q4',
		label: 'Started in Q4',
		sub: 'top 25% on SABER 11',
		kind: 'pro',
		q: 4
	}
];

/**
 * Average score per stratum for each row, in cohort standard deviations (z) and in points.
 * @param {{ s11:number, pro:number, q11:number, stratum:number|null }[]} students
 */
export function beadRows(students) {
	const rows = students.filter((d) => d.stratum != null);
	const ref = {
		s11: {
			mean: d3.mean(students, (d) => d.s11) ?? 0,
			sd: d3.deviation(students, (d) => d.s11) ?? 1
		},
		pro: {
			mean: d3.mean(students, (d) => d.pro) ?? 0,
			sd: d3.deviation(students, (d) => d.pro) ?? 1
		}
	};

	return ROWS.map((row) => {
		const subset = row.q ? rows.filter((d) => d.q11 === row.q) : rows;
		const kind = /** @type {'s11'|'pro'} */ (row.kind);
		const beads = STRATA.map((s) => {
			const group = subset.filter((d) => d.stratum === s);
			const mean = d3.mean(group, (d) => d[kind]) ?? NaN;
			return {
				row: row.key,
				stratum: s,
				n: group.length,
				mean,
				z: (mean - ref[kind].mean) / ref[kind].sd,
				trusted: group.length >= MIN_N
			};
		});
		const trusted = beads.filter((b) => b.trusted);
		const lo = d3.least(trusted, (b) => b.z);
		const hi = d3.greatest(trusted, (b) => b.z);
		return {
			...row,
			beads,
			lo,
			hi,
			gapZ: lo && hi ? hi.z - lo.z : 0,
			gapPts: lo && hi ? hi.mean - lo.mean : 0
		};
	});
}

export const fmtZ = d3.format('.1f');
export const fmtPts = d3.format('.0f');
