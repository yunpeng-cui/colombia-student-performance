import * as d3 from 'd3';

export const decimal = d3.format('.1f');
export const signed = d3.format('+.1f');
export const integer = d3.format(',');
export const percent = d3.format('.1%');
export const movementColor = (from, to) =>
	to === from ? 'var(--same)' : `var(--${to > from ? 'up' : 'down'}-${Math.abs(to - from)})`;
export const studentId = (d) => `S${String(d.id + 1).padStart(5, '0')}`;
export const universityName = (universities, id) =>
	universities.find((u) => u.id === id)?.name ?? `University ${id}`;

export function regression(rows) {
	const mx = d3.mean(rows, (d) => d.s11) ?? 0,
		my = d3.mean(rows, (d) => d.pro) ?? 0;
	const xx = d3.sum(rows, (d) => (d.s11 - mx) ** 2),
		yy = d3.sum(rows, (d) => (d.pro - my) ** 2);
	const xy = d3.sum(rows, (d) => (d.s11 - mx) * (d.pro - my));
	const slope = xx ? xy / xx : 0;
	return {
		slope,
		intercept: my - slope * mx,
		r: xx && yy ? xy / Math.sqrt(xx * yy) : null,
		predict: (x) => my + slope * (x - mx)
	};
}

export function universitySummary(rows, universities, reference) {
	const fit = regression(reference);
	return Array.from(
		d3.group(rows, (d) => d.uni),
		([id, group]) => {
			const s11 = d3.mean(group, (d) => d.s11),
				pro = d3.mean(group, (d) => d.pro);
			const expected = fit.predict(s11);
			return {
				id,
				name: universityName(universities, id),
				n: group.length,
				s11,
				pro,
				expected,
				residual: pro - expected,
				up: d3.mean(group, (d) => +(d.qpro > d.q11)),
				q1: d3.mean(group, (d) => +(d.q11 === 1))
			};
		}
	);
}

export const SUBJECTS = [
	{ label: 'English', entry: 'eng11', exit: 'eng' },
	{ label: 'Math / quantitative reasoning', entry: 'mat11', exit: 'qr' },
	{ label: 'Critical reading', entry: 'cr11', exit: 'cr' },
	{ label: 'Citizenship', entry: 'cc11', exit: 'cc' },
	{ label: 'Written communication', entry: null, exit: 'wc' }
];

export function subjectGaps(rows, reference, low, high) {
	return SUBJECTS.map((subject) => {
		const measure = (key) => {
			if (!key) return null;
			const ref = reference.filter((d) => d.stratum != null && Number.isFinite(d[key]));
			const mean = d3.mean(ref, (d) => d[key]),
				sd = d3.deviation(ref, (d) => d[key]);
			const groups = [1, 2, 3, 4, 5, 6].map((stratum) => {
				const group = rows.filter((d) => d.stratum === stratum && Number.isFinite(d[key]));
				const value = d3.mean(group, (d) => d[key]);
				return {
					stratum,
					n: group.length,
					mean: value,
					z: group.length && sd ? (value - mean) / sd : null
				};
			});
			const a = groups[low - 1],
				b = groups[high - 1];
			return {
				groups,
				gap: a.z == null || b.z == null ? null : b.z - a.z,
				nLow: a.n,
				nHigh: b.n
			};
		};
		return {
			...subject,
			before: measure(subject.entry),
			after: measure(subject.exit)
		};
	});
}
