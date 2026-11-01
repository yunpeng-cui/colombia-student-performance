import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvParse, autoType } from 'd3';
import { regression, universitySummary, subjectGaps, movementColor } from '../src/lib/cohort-math.js';
import { QUARTILES, transitionCells } from '../src/lib/transitions.js';

const students = csvParse(
	readFileSync(new URL('../static/data/students.csv', import.meta.url), 'utf8'),
	autoType
);
const universities = csvParse(
	readFileSync(new URL('../static/data/universities.csv', import.meta.url), 'utf8'),
	autoType
);
const close = (actual, expected) =>
	assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

// Benchmarks independently calculated from the committed CSV with pandas / numpy.
test('full-cohort correlation and OLS agree with independent numerical benchmarks', () => {
	const fit = regression(students);
	close(fit.r, 0.7783523531074774);
	close(fit.slope, 0.3731161276372428);
	close(fit.intercept, 46.46394600164317);
	assert.equal(regression([]).r, null);
});

test('filtering universities preserves the full-cohort regression baseline', () => {
	const subset = students.filter((d) => d.uni === 0);
	const [university] = universitySummary(subset, universities, students);
	assert.equal(university.n, 696);
	close(university.pro, 191.08477011494253);
	close(university.residual, 2.989480232377872);
	assert.equal(universitySummary([], universities, students).length, 0);
});

test('subject gaps use separate cohort SDs and preserve unavailable groups', () => {
	const english = subjectGaps(students, students, 1, 6)[0];
	close(english.before.gap, 2.0245079897457208);
	close(english.after.gap, 1.629495350358611);
	const missing = subjectGaps(
		students.filter((d) => d.stratum === 1),
		students,
		1,
		6
	)[0];
	assert.equal(missing.after.gap, null);
	assert.equal(missing.after.nHigh, 0);
	assert.equal(subjectGaps(students, students, 1, 6).at(-1).before, null);
});

test('quartile paths retain counts and show ordered, magnitude-specific colors', () => {
	assert.deepEqual(QUARTILES, [1, 2, 3, 4]);
	const { cells, total } = transitionCells(students);
	assert.equal(total, 12411);
	assert.equal(
		cells.reduce((n, c) => n + c.n, 0),
		total
	);
	assert.equal(cells.find((c) => c.from === 1 && c.to === 4).n, 13);
	assert.equal(movementColor(1, 4), 'var(--up-3)');
	assert.equal(movementColor(4, 1), 'var(--down-3)');
	assert.notEqual(movementColor(1, 2), movementColor(1, 4));
});
