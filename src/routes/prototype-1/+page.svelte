<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import MoveSummary from '#lib/components/MoveSummary.svelte';
	import TransitionHeatmap from '#lib/components/TransitionHeatmap.svelte';
	import QuartileBelt from '#lib/components/QuartileBelt.svelte';
	import {
		transitionCells,
		moveSummary,
		matches,
		sameSelection,
		direction,
		fmtPct,
		fmtInt
	} from '#lib/transitions.js';

	/** @typedef {import('#lib/transitions.js').Selection} Selection */

	/** @type {{ s11:number, pro:number, q11:number, qpro:number, gender:string, school:string, stratum:number|null, program:string }[]} */
	let students = $state([]);
	let loading = $state(true);

	onMount(async () => {
		students = /** @type {any} */ (await d3.csv('/data/students.csv', d3.autoType));
		loading = false;
	});

	// ---------- FILTER state (removes students, every view recomputes) ----------
	const ALL = 'all';
	const emptyFilters = () => ({ school: ALL, stratum: ALL, gender: ALL, program: ALL });
	let filters = $state(emptyFilters());

	const filterGroups = [
		{
			key: 'school',
			label: 'High school sector',
			options: [
				{ value: ALL, label: 'All' },
				{ value: 'Public', label: 'Public' },
				{ value: 'Private', label: 'Private' }
			]
		},
		{
			key: 'stratum',
			label: 'Housing stratum',
			options: [
				{ value: ALL, label: 'All' },
				{ value: '1-2', label: 'Low (1 to 2)' },
				{ value: '3-4', label: 'Middle (3 to 4)' },
				{ value: '5-6', label: 'High (5 to 6)' }
			]
		},
		{
			key: 'gender',
			label: 'Gender',
			options: [
				{ value: ALL, label: 'All' },
				{ value: 'F', label: 'Female' },
				{ value: 'M', label: 'Male' }
			]
		},
		{
			key: 'program',
			label: 'Program',
			options: [
				{ value: ALL, label: 'All engineering' },
				...['Industrial', 'Civil', 'Mechanical', 'Chemical', 'Electronic', 'Other'].map((p) => ({
					value: p,
					label: p
				}))
			]
		}
	];

	let filtered = $derived(
		students.filter((d) => {
			if (filters.school !== ALL && d.school !== filters.school) return false;
			if (filters.gender !== ALL && d.gender !== filters.gender) return false;
			if (filters.program !== ALL && d.program !== filters.program) return false;
			if (filters.stratum !== ALL) {
				const [lo, hi] = filters.stratum.split('-').map(Number);
				if (d.stratum == null || d.stratum < lo || d.stratum > hi) return false;
			}
			return true;
		})
	);

	let matrix = $derived(transitionCells(filtered));
	let summary = $derived(moveSummary(filtered));

	// ---------- SELECTION state (links views: highlights, removes nothing) ----------
	/** clicked selection, stays until cleared @type {Selection | null} */
	let pinned = $state(null);
	/** hovered selection, temporary preview @type {Selection | null} */
	let hovered = $state(null);
	/** what every view highlights: hover previews win over the pinned selection */
	let active = $derived(hovered ?? pinned);

	/** @param {Selection} s */
	function select(s) {
		pinned = sameSelection(pinned, s) ? null : s; // click again to clear
	}
	/** @param {Selection | null} s */
	function hover(s) {
		hovered = s;
	}
	function resetAll() {
		filters = emptyFilters();
		pinned = null;
	}

	let percentMode = $state(/** @type {'row' | 'all'} */ ('row'));

	// ---------- one sentence that reads the active selection out loud ----------
	let readout = $derived.by(() => {
		const rows = filtered;
		const T = rows.length;
		if (!T) return 'No students match these filters.';
		const sel = active;
		if (!sel) {
			const [up, , down] = summary;
			return `Across ${fmtInt(T)} students, ${fmtPct(up.share)} moved up at least one quartile and ${fmtPct(down.share)} moved down. Hover or click any cell, ribbon, bar, or tile to explore.`;
		}
		const picked = rows.filter((d) => matches(d.q11, d.qpro, sel));
		const n = picked.length;
		const split = (/** @type {typeof rows} */ arr) => {
			const c = { up: 0, same: 0, down: 0 };
			for (const d of arr) c[direction(d.q11, d.qpro)]++;
			return c;
		};
		if (sel.kind === 'cell') {
			const rowN = matrix.fromTotals.get(sel.from) ?? 0;
			const verb = sel.to > sel.from ? 'climbed to' : sel.to < sel.from ? 'fell to' : 'stayed in';
			return `Of ${fmtInt(rowN)} students in SABER 11 Q${sel.from}, ${fmtInt(n)} (${fmtPct(rowN ? n / rowN : 0)}) ${verb} SABER PRO Q${sel.to}. That is ${fmtPct(n / T)} of everyone in view.`;
		}
		if (sel.kind === 'from') {
			const c = split(picked);
			const note = sel.q === 4 ? ' (Q4 can only stay or fall)' : sel.q === 1 ? ' (Q1 can only stay or rise)' : '';
			return `Of ${fmtInt(n)} students who started in SABER 11 Q${sel.q}: ${fmtPct(c.up / n)} moved up, ${fmtPct(c.same / n)} stayed, ${fmtPct(c.down / n)} moved down${note}.`;
		}
		if (sel.kind === 'to') {
			const c = split(picked);
			return `Of ${fmtInt(n)} students who ended in SABER PRO Q${sel.q}: ${fmtPct(c.up / n)} came up from a lower quartile, ${fmtPct(c.same / n)} were already there, ${fmtPct(c.down / n)} came down from a higher one.`;
		}
		// direction
		const top = matrix.cells
			.filter((c) => c.dir === sel.dir)
			.sort((a, b) => b.n - a.n)[0];
		const word = sel.dir === 'up' ? 'moved up' : sel.dir === 'down' ? 'moved down' : 'stayed in the same quartile';
		const jumps = sel.dir === 'same' ? 0 : picked.filter((d) => Math.abs(d.qpro - d.q11) >= 2).length;
		return `${fmtInt(n)} students (${fmtPct(n / T)}) ${word}.` +
			(top ? ` Largest group: Q${top.from} → Q${top.to} (${fmtInt(top.n)}).` : '') +
			(sel.dir !== 'same' ? ` ${fmtPct(n ? jumps / n : 0)} of them moved two or more quartiles.` : '');
	});

	let activeDir = $derived(active?.kind === 'dir' ? active.dir : null);
	let anyFilter = $derived(Object.values(filters).some((v) => v !== ALL));
</script>

<svelte:head>
	<title>Prototype 1 · Quartile mobility</title>
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (pinned = null)} />

<main>
	<header>
		<a class="back" href="/">← All prototypes</a>
		<p class="eyebrow">Prototype 1 · Question 3.1.3</p>
		<h1>Who moves up a quartile between SABER 11 and SABER PRO, and who moves down?</h1>
		<p class="lede">
			Each student is placed in a quartile of this cohort on both exams. The heatmap gives exact
			shares; the belt shows the same moves as flows. Both views share one selection and one set of
			filters.
		</p>
	</header>

	<section class="controls">
		<FilterBar bind:filters groups={filterGroups} onreset={resetAll} />
	</section>

	{#if loading}
		<p class="loading">Loading 12,411 students…</p>
	{:else}
		<section>
			<MoveSummary
				{summary}
				total={filtered.length}
				{activeDir}
				onselect={(dir) => select({ kind: 'dir', dir })}
				onhover={(dir) => hover(dir ? { kind: 'dir', dir } : null)}
			/>
		</section>

		<p class="readout" aria-live="polite">
			{readout}
			{#if pinned}
				<button type="button" class="clear" onclick={() => (pinned = null)}>Clear selection (Esc)</button>
			{/if}
		</p>

		<section class="views">
			<figure class="panel">
				<figcaption>
					<span>Transition matrix</span>
					<span class="toggle" role="group" aria-label="Percent base">
						<button type="button" class:on={percentMode === 'row'} onclick={() => (percentMode = 'row')}>% of row</button>
						<button type="button" class:on={percentMode === 'all'} onclick={() => (percentMode = 'all')}>% of all</button>
					</span>
				</figcaption>
				<TransitionHeatmap
					cells={matrix.cells}
					fromTotals={matrix.fromTotals}
					toTotals={matrix.toTotals}
					total={matrix.total}
					mode={percentMode}
					{active}
					{pinned}
					onhover={hover}
					onselect={select}
				/>
			</figure>

			<figure class="panel">
				<figcaption>
					<span>Quartile belt</span>
					<span class="legend">
						<span><i class="sw up"></i>▲ moved up</span>
						<span><i class="sw same"></i>= stayed</span>
						<span><i class="sw down"></i>▼ moved down</span>
					</span>
				</figcaption>
				<QuartileBelt
					cells={matrix.cells}
					fromTotals={matrix.fromTotals}
					toTotals={matrix.toTotals}
					total={matrix.total}
					{active}
					onhover={hover}
					onselect={select}
				/>
			</figure>
		</section>

		<footer>
			<p>
				<strong>How quartiles are defined.</strong> SABER 11 uses the sum of its five modules;
				SABER PRO uses the global score. Cut points come from all 12,411 students and stay fixed
				when you filter, so a filtered group can have more or fewer than 25% in a quartile. A
				student who starts in Q4 cannot move up, and one who starts in Q1 cannot move down.
			</p>
			{#if anyFilter}
				<p>Filters active: quartile sizes on the bars reflect the filtered group only.</p>
			{/if}
			<p class="source">
				Data: Delahoz-Dominguez, Zuluaga &amp; Fontalvo-Herrera (2020), Data in Brief 30, 105537.
			</p>
		</footer>
	{/if}
</main>

<style>
	main {
		max-width: 1180px;
		margin: 0 auto;
		padding: 24px 16px 48px;
		display: grid;
		gap: 18px;
	}
	.back {
		font-size: 0.85rem;
		text-decoration: none;
	}
	.eyebrow {
		margin: 12px 0 0;
		font-size: 0.8rem;
		color: var(--text-3);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}
	h1 {
		margin: 4px 0 6px;
		font-size: clamp(1.3rem, 2.4vw, 1.75rem);
		line-height: 1.25;
	}
	.lede {
		margin: 0;
		color: var(--text-2);
		max-width: 75ch;
	}
	.controls {
		padding: 12px 0;
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
	}
	.readout {
		margin: 0;
		padding: 10px 14px;
		background: var(--surface-2);
		border-radius: 8px;
		min-height: 3.2em;
		font-size: 0.95rem;
	}
	.clear {
		margin-left: 8px;
		font: inherit;
		font-size: 0.8rem;
		color: var(--focus);
		background: none;
		border: none;
		cursor: pointer;
		text-decoration: underline;
		padding: 0;
	}
	.views {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px;
	}
	@media (max-width: 900px) {
		.views {
			grid-template-columns: 1fr;
		}
	}
	.panel {
		margin: 0;
		border: 1px solid var(--border);
		border-radius: 10px;
		padding: 12px 14px 8px;
		min-width: 0;
	}
	figcaption {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 8px;
		font-weight: 600;
		font-size: 0.95rem;
		margin-bottom: 6px;
	}
	.toggle {
		display: inline-flex;
		border: 1px solid var(--border);
		border-radius: 6px;
		overflow: hidden;
	}
	.toggle button {
		font: inherit;
		font-size: 0.78rem;
		font-weight: 400;
		border: none;
		background: var(--surface);
		color: var(--text-2);
		padding: 4px 9px;
		cursor: pointer;
	}
	.toggle button.on {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
	}
	.legend {
		display: inline-flex;
		gap: 12px;
		font-weight: 400;
		font-size: 0.78rem;
		color: var(--text-2);
	}
	.sw {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 2px;
		margin-right: 4px;
		vertical-align: -1px;
	}
	.sw.up {
		background: var(--up);
	}
	.sw.down {
		background: var(--down);
	}
	.sw.same {
		background: var(--same);
	}
	footer {
		font-size: 0.82rem;
		color: var(--text-2);
		max-width: 80ch;
	}
	footer p {
		margin: 0 0 6px;
	}
	.source {
		color: var(--text-3);
	}
	.loading {
		color: var(--text-3);
	}
</style>
