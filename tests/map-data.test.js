import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvParse, autoType } from 'd3';
import { aggregatePlaces, mapColor, MAP_METRICS, mapRadiusScale, sortPlaces } from '../src/lib/map-data.js';

const places = JSON.parse(
	readFileSync(new URL('../static/data/university-places.json', import.meta.url), 'utf8')
);
const students = csvParse(
	readFileSync(new URL('../static/data/students.csv', import.meta.url), 'utf8'),
	autoType
);

test('all university cities join to one recorded Colombian place without lost students', () => {
	assert.equal(places.universities.length, 134);
	assert.equal(places.cities.length, 35);
	assert.equal(new Set(places.cities.map((c) => c.geonameId)).size, 35);
	const grouped = aggregatePlaces(students, places);
	assert.equal(grouped.unmapped.length, 0);
	assert.equal(
		grouped.cities.reduce((n, c) => n + c.n, 0),
		12411
	);
	assert.equal(
		grouped.cities.reduce((n, c) => n + c.universities.length, 0),
		134
	);
	const bogota = grouped.cities.find((c) => c.key === 'BOGOTÁ D.C.');
	assert.equal(bogota.n, 5040);
	assert.equal(bogota.universities.length, 40);
	for (const c of places.cities) {
		assert.ok(c.longitude > -82 && c.longitude < -66);
		assert.ok(c.latitude > -5 && c.latitude < 13);
		assert.ok(c.source.includes(String(c.geonameId)));
	}
});

test('city means weight each student rather than each university equally', () => {
	const fixture = {
		cities: [{ key: 'A' }],
		universities: [
			{ id: 1, name: 'Large', city: 'A' },
			{ id: 2, name: 'Small', city: 'A' }
		]
	};
	const rows = [
		...Array.from({ length: 9 }, () => ({ uni: 1, s11: 250, pro: 100, q11: 1, qpro: 1 })),
		{ uni: 2, s11: 500, pro: 200, q11: 1, qpro: 4 }
	];
	const [city] = aggregatePlaces(rows, fixture).cities;
	assert.equal(city.pro, 110);
	assert.equal(city.entry, 55);
	assert.equal(city.change, 0.3);
	assert.equal(aggregatePlaces([], fixture).cities.length, 0);
});

test('city marker area uses a full-cohort reference and preserves count ratios', () => {
 const scale=mapRadiusScale(students,places);
 assert.equal(scale(0),0);
 assert.ok(Math.abs(scale(1000)**2/scale(100)**2-10)<1e-10);
 const subset=students.filter(d=>d.gender==='F');
 const filtered=aggregatePlaces(subset,places).cities.find(c=>c.key==='BOGOTÁ D.C.');
 const full=aggregatePlaces(students,places).cities.find(c=>c.key===filtered.key);
 assert.ok(filtered.n<full.n);
 assert.ok(scale(filtered.n)<scale(full.n));
 assert.equal(scale(5040),33);
});

test('map lists sort by the chosen mean without mutating the shared summaries', () => {
 const fixture=[{name:'Large',n:100,entry:50,pro:150},{name:'High entry',n:10,entry:80,pro:160},{name:'High exit',n:20,entry:60,pro:200}];
 assert.deepEqual(sortPlaces(fixture).map(d=>d.name),['Large','High exit','High entry']);
 assert.equal(sortPlaces(fixture,'entry')[0].name,'High entry');
 assert.equal(sortPlaces(fixture,'pro')[0].name,'High exit');
 assert.equal(fixture[0].name,'Large');
});

test('every exported original record reconciles with its compact score row', () => {
	const raw = csvParse(
		readFileSync(new URL('../static/data/source-records.csv', import.meta.url), 'utf8')
	);
	assert.equal(raw.length, 12411);
	assert.equal(raw.columns.length, 46); // 45 original fields plus RECORD_ROW.
	assert.ok(raw.columns.includes('Unnamed: 9'));
	for (let i = 0; i < raw.length; i++) {
		assert.equal(+raw[i].RECORD_ROW, i + 1);
		assert.equal(+raw[i].G_SC, students[i].pro);
		assert.equal(
			['MAT_S11', 'CR_S11', 'CC_S11', 'BIO_S11', 'ENG_S11'].reduce((n, k) => n + +raw[i][k], 0),
			students[i].s11
		);
		assert.equal(raw[i]['Unnamed: 9'], '');
	}
});


test('city score colors span the visible cohort range and keep fixed anchors', () => {
 for (const clear of [false, true]) {
  for (const metric of ['pro', 'entry']) {
   const [lo, hi] = MAP_METRICS[metric].domain;
   const values = aggregatePlaces(students, places).cities.map(c => c[metric]);
   assert.notEqual(mapColor(Math.min(...values), metric, clear), mapColor(Math.max(...values), metric, clear));
   assert.equal(mapColor(lo - 100, metric, clear), mapColor(lo, metric, clear));
   assert.equal(mapColor(hi + 100, metric, clear), mapColor(hi, metric, clear));
  }
 }
 assert.notEqual(mapColor(160, 'pro', false), mapColor(160, 'pro', true));
});
