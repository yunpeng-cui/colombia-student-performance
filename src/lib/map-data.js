import * as d3 from 'd3';

export const MAP_METRICS = {
	pro: {
		label: 'Exit score',
		unit: 'SABER PRO · /300',
		domain: [130, 180],
		format: d3.format('.1f')
	},
	entry: {
		label: 'Entry score',
		unit: 'SABER 11 · /100',
		domain: [45, 70],
		format: d3.format('.1f')
	},
	change: {
		label: 'Quartile change',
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
				change: d3.mean(rows, (d) => d.qpro - d.q11),
				q11: d3.mean(rows, (d) => d.q11),
				qpro: d3.mean(rows, (d) => d.qpro)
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
					change: weighted('change'),
					q11: weighted('q11'),
					qpro: weighted('qpro')
				};
			})
			.filter((city) => city.n > 0),
		unmapped: summaries.filter((u) => !places.cities.some((c) => c.key === u.city))
	};
}

// Always pass the full cohort so a filtered city's marker keeps the same area scale.
export function mapRadiusScale(referenceStudents, places) {
 return d3.scaleSqrt().domain([0,d3.max(aggregatePlaces(referenceStudents,places).cities,c=>c.n)||1]).range([0,33]);
}

export function sortPlaces(places, metric='n') {
 return [...places].sort((a,b)=>d3.descending(a[metric],b[metric])||d3.descending(a.n,b.n)||String(a.name).localeCompare(String(b.name)));
}

// Fixed anchors keep colors comparable when master filters change the student subset.
export function mapColor(value,metric,colorblind=false){
 if(value==null||!Number.isFinite(value))return '#a3aaa9';
 const config=MAP_METRICS[metric];
 if(metric==='change')return d3.scaleLinear().domain([-1,0,1]).range(colorblind?['#b34600','#dddddd','#0072b2']:['#c77535','#dddddd','#298466']).clamp(true)(value);
 const t=Math.max(0,Math.min(1,(value-config.domain[0])/(config.domain[1]-config.domain[0])));
 return colorblind?d3.interpolateCividis(t):d3.interpolateViridis(t);
}
