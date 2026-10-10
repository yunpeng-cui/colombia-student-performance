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
		sameSelection,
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
			label: 'Sector',
			options: [
				{ value: ALL, label: 'All' },
				{ value: 'Public', label: 'Public' },
				{ value: 'Private', label: 'Private' }
			]
		},
		{
			key: 'stratum',
			label: 'Stratum',
			options: [
				{ value: ALL, label: 'All' },
				{ value: '1-2', label: '1 & 2' },
				{ value: '3-4', label: '3 & 4' },
				{ value: '5-6', label: '5 & 6' }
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
				{ value: ALL, label: 'All' },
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



	let activeDir = $derived(active?.kind === 'dir' ? active.dir : null);
</script>

<svelte:head>
	<title>Prototype 1 · Quartile mobility</title>
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (pinned = null)} />

<main>
	<header>
		<a class="back" href="/" aria-label="All prototypes">←</a>
		<h1>Quartile moves: SABER 11 → SABER PRO</h1>
	</header>

	<section class="controls">
		<FilterBar bind:filters groups={filterGroups} onreset={resetAll} />
		<span class="n">n = {fmtInt(filtered.length)}</span>
	</section>

	{#if loading}
		<p class="loading">Loading…</p>
	{:else}
		<MoveSummary
			{summary}
			{activeDir}
			onselect={(dir) => select({ kind: 'dir', dir })}
			onhover={(dir) => hover(dir ? { kind: 'dir', dir } : null)}
		/>

		<section class="views">
			<TransitionHeatmap
				cells={matrix.cells}
				fromTotals={matrix.fromTotals}
				toTotals={matrix.toTotals}
				total={matrix.total}
				{active}
				{pinned}
				onhover={hover}
				onselect={select}
			/>
			<QuartileBelt
				cells={matrix.cells}
				fromTotals={matrix.fromTotals}
				toTotals={matrix.toTotals}
				total={matrix.total}
				{active}
				onhover={hover}
				onselect={select}
			/>
		</section>

		<footer>
			Quartiles within cohort (cut points fixed under filters). Cells: % of SABER 11 row.
			Data: Delahoz-Dominguez et al. (2020).
		</footer>
	{/if}
</main>

<style>
	main {
		max-width: 1080px;
		margin: 0 auto;
		padding: 20px 16px 40px;
		display: grid;
		gap: 16px;
	}
	header {
		display: flex;
		align-items: baseline;
		gap: 12px;
	}
	.back {
		text-decoration: none;
		font-size: 1.1rem;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.2rem, 2.2vw, 1.5rem);
		line-height: 1.25;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 10px;
	}
	.n {
		font-size: 0.85rem;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.views {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 40px;
		align-items: start;
	}
	@media (max-width: 860px) {
		.views {
			grid-template-columns: 1fr;
		}
	}
	footer {
		font-size: 0.75rem;
		color: var(--text-3);
	}
	.loading {
		color: var(--text-3);
	}
</style>
