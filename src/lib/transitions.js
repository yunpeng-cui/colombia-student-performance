import * as d3 from 'd3';

/** Consistent reading order, top to bottom: Q1 (bottom 25%) through Q4 (top 25%). */
export const QUARTILES = [1, 2, 3, 4];

export const QUARTILE_LABEL = {
	4: 'Q4 · top 25%',
	3: 'Q3',
	2: 'Q2',
	1: 'Q1 · bottom 25%'
};

/** @typedef {'up' | 'same' | 'down'} Direction */

/** @param {number} from @param {number} to @returns {Direction} */
export function direction(from, to) {
	return to > from ? 'up' : to < from ? 'down' : 'same';
}

export const DIR_LABEL = { up: 'Moved up', same: 'Stayed', down: 'Moved down' };
export const DIR_ICON = { up: '▲', same: '=', down: '▼' };

/**
 * Selection shared by every view. One of:
 *   { kind: 'cell', from, to }  one SABER 11 quartile -> one SABER PRO quartile
 *   { kind: 'from', q }         everyone who started in SABER 11 quartile q
 *   { kind: 'to', q }           everyone who ended in SABER PRO quartile q
 *   { kind: 'dir', dir }        everyone who moved up / stayed / moved down
 * @typedef {{kind:'cell',from:number,to:number} | {kind:'from',q:number} | {kind:'to',q:number} | {kind:'dir',dir:Direction}} Selection
 */

/** Does the flow from -> to belong to the selection? (null selection = everything matches)
 * @param {number} from @param {number} to @param {Selection | null} sel */
export function matches(from, to, sel) {
	if (!sel) return true;
	switch (sel.kind) {
		case 'cell':
			return sel.from === from && sel.to === to;
		case 'from':
			return sel.q === from;
		case 'to':
			return sel.q === to;
		case 'dir':
			return direction(from, to) === sel.dir;
	}
}

/** @param {Selection | null} a @param {Selection | null} b */
export function sameSelection(a, b) {
	return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Count students for every (SABER 11 quartile, SABER PRO quartile) pair.
 * @param {{q11:number, qpro:number}[]} rows
 */
export function transitionCells(rows) {
	const counts = d3.rollup(
		rows,
		(v) => v.length,
		(d) => d.q11,
		(d) => d.qpro
	);
	const fromTotals = d3.rollup(
		rows,
		(v) => v.length,
		(d) => d.q11
	);
	const toTotals = d3.rollup(
		rows,
		(v) => v.length,
		(d) => d.qpro
	);
	const total = rows.length;

	const cells = [];
	for (const from of QUARTILES) {
		for (const to of [1, 2, 3, 4]) {
			const n = counts.get(from)?.get(to) ?? 0;
			const rowN = fromTotals.get(from) ?? 0;
			cells.push({
				from,
				to,
				n,
				dir: direction(from, to),
				shareOfRow: rowN ? n / rowN : 0,
				shareOfAll: total ? n / total : 0
			});
		}
	}
	return { cells, fromTotals, toTotals, total };
}

/** Summary of how many students moved up / stayed / moved down.
 * @param {{q11:number, qpro:number}[]} rows */
export function moveSummary(rows) {
	const total = rows.length;
	/** @type {Record<Direction, number>} */
	const n = { up: 0, same: 0, down: 0 };
	for (const r of rows) n[direction(r.q11, r.qpro)]++;
	return /** @type {const} */ (['up', 'same', 'down']).map((dir) => ({
		dir,
		n: n[dir],
		share: total ? n[dir] / total : 0
	}));
}

export const fmtPct = d3.format('.0%');
export const fmtInt = d3.format(',');
