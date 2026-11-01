import * as d3 from 'd3';

export const MAP_METRICS = {
	pro: {
		label: 'University exit score',
		unit: 'SABER PRO · 0–300',
		domain: [100, 200],
		format: d3.format('.1f')
	},
	entry: {
		label: 'High school entry score',
		unit: 'SABER 11 subject mean · 0–100',
		domain: [40, 80],
		format: d3.format('.1f')
	},
	change: {
		label: 'Average quartile change',
		unit: 'Exit quartile minus entry quartile',
		domain: [-1, 1],
		format: d3.format('+.2f')
	}
};

export function aggregatePlaces(students, places) {
	const universities = new Map(places.universities.map((u) => [u.id, u]));
	const summaries = Array.from(
		d3.group(students, (d) => d.uni),
		([id, rows]) => {
			const place = universities.get(id);
			return {
				id,
				name: place?.name ?? String(id),
				city: place?.city ?? null,
				n: rows.length,
				pro: d3.mean(rows, (d) => d.pro),
				entry: d3.mean(rows, (d) => d.s11 / 5),
				change: d3.mean(rows, (d) => d.qpro - d.q11)
			};
		}
	);
	const byCity = d3.group(summaries, (u) => u.city);
	return {
		universities: summaries,
		cities: places.cities
			.map((city) => {
				const members = byCity.get(city.key) ?? [],
					n = d3.sum(members, (u) => u.n);
				const weighted = (metric) => (n ? d3.sum(members, (u) => u[metric] * u.n) / n : null);
				return {
					...city,
					n,
					universities: members,
					pro: weighted('pro'),
					entry: weighted('entry'),
					change: weighted('change')
				};
			})
			.filter((city) => city.n > 0),
		unmapped: summaries.filter((u) => !places.cities.some((c) => c.key === u.city))
	};
}

export function mapColor(value, metric, colorblind = false) {
	if (value == null) return '#a3aaa9';
	const config = MAP_METRICS[metric];
	if (metric === 'change')
		return d3
			.scaleLinear()
			.domain([-1, 0, 1])
			.range([colorblind ? '#ca6b28' : '#c8773a', '#e6e5df', colorblind ? '#126b9a' : '#257c61'])
			.clamp(true)(value);
	return d3.scaleLinear().domain(config.domain).range(['#bad6df', '#164f69']).clamp(true)(value);
}
