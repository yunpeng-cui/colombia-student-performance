<script>
	import ChartSettings from './ChartSettings.svelte';
	import FilterBar from '#lib/components/FilterBar.svelte';
	import MoveSummary from '#lib/components/MoveSummary.svelte';
	import TransitionHeatmap from '#lib/components/TransitionHeatmap.svelte';
	import QuartileBelt from '#lib/components/QuartileBelt.svelte';
	import { transitionCells, moveSummary, sameSelection, fmtInt } from '#lib/transitions.js';

	/**
	 * Quartile mobility: summary chips + linked transition heatmap + quartile belt, with filters.
	 * Same views as /prototype-1, packaged so the story page can embed them.
	 * The parent may pass an initial pinned selection (e.g. the story points at Q1 -> Q4).
	 * @type {{ students: any[], initialPinned?: import('#lib/transitions.js').Selection | null, showFilters?: boolean }}
	 */
	let { students, initialPinned = null, showFilters = true } = $props();

	// ---------- FILTER state (removes students, every view recomputes) ----------
	const ALL = 'all';
	const emptyFilters = () => ({
		school: ALL,
		stratum: ALL,
		gender: ALL,
		program: ALL
	});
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

	/** @typedef {import('#lib/transitions.js').Selection} Selection */

	// ---------- SELECTION state (links views: highlights, removes nothing) ----------
	/** @type {Selection | null} */
	// svelte-ignore state_referenced_locally
	let pinned = $state(initialPinned);
	/** @type {Selection | null} */
	let hovered = $state(null);
	let active = $derived(hovered ?? pinned);
	let activeDir = $derived(active?.kind === 'dir' ? active.dir : null);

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
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (pinned = null)} />

<div class="mobility">
	<div class="chart-key">
		<span>Q1 = bottom 25% · Q4 = top 25%. Darker color = more quartiles crossed.</span
		><ChartSettings />
	</div>
	{#if showFilters}
		<div class="controls">
			<FilterBar bind:filters groups={filterGroups} onreset={resetAll} />
			<span class="n">n = {fmtInt(filtered.length)}</span>
		</div>
	{/if}

	<div class="summary">
		<MoveSummary
			{summary}
			{activeDir}
			onselect={(dir) => select({ kind: 'dir', dir })}
			onhover={(dir) => hover(dir ? { kind: 'dir', dir } : null)}
		/>
		<span class="hint">Hover to preview, click to pin, Esc to clear</span>
	</div>

	<div class="views">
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
	</div>

	<p class="note">
		Quartiles are within this cohort, and the cut points stay fixed when you filter. Cells show the
		share of each SABER 11 row.
	</p>
</div>

<style>
	.chart-key {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 16px;
		font-size: 0.74rem;
		color: var(--text-2);
	}
	.mobility {
		display: grid;
		gap: 16px;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 10px;
	}
	.summary {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.hint,
	.n {
		font-size: 0.8rem;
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
	.note {
		margin: 0;
		font-size: 0.75rem;
		color: var(--text-3);
	}
</style>
