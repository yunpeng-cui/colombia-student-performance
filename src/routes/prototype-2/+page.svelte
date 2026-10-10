<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import MoveSummary from '#lib/components/MoveSummary.svelte';
	import QuartileBelt from '#lib/components/QuartileBelt.svelte';
	import DiffHeatmap from '#lib/components/DiffHeatmap.svelte';
	import { transitionCells, moveSummary, sameSelection, fmtInt } from '#lib/transitions.js';

	/** @typedef {import('#lib/transitions.js').Selection} Selection */
	/** @typedef {{ q11:number, qpro:number, gender:string, school:string, stratum:number|null, program:string }} Student */

	/** @type {Student[]} */
	let students = $state([]);
	let loading = $state(true);
	onMount(async () => {
		students = /** @type {any} */ (await d3.csv('/data/students.csv', d3.autoType));
		loading = false;
	});

	// ---------- COMPARISON: which two groups sit side by side ----------
	/** @type {Record<string, { label: string, a: [string, (d: Student) => boolean], b: [string, (d: Student) => boolean] }>} */
	const COMPARE = {
		school: { label: 'Sector', a: ['Public', (d) => d.school === 'Public'], b: ['Private', (d) => d.school === 'Private'] },
		gender: { label: 'Gender', a: ['Female', (d) => d.gender === 'F'], b: ['Male', (d) => d.gender === 'M'] },
		stratum: {
			label: 'Stratum',
			a: ['Stratum 1, 2', (d) => d.stratum != null && d.stratum <= 2],
			b: ['Stratum 4, 5, 6', (d) => d.stratum != null && d.stratum >= 4]
		},
		program: { label: 'Program', a: ['Industrial', (d) => d.program === 'Industrial'], b: ['Civil', (d) => d.program === 'Civil'] }
	};
	let compareBy = $state('school');
	let cmp = $derived(COMPARE[compareBy]);

	let rowsA = $derived(students.filter(cmp.a[1]));
	let rowsB = $derived(students.filter(cmp.b[1]));
	let matA = $derived(transitionCells(rowsA));
	let matB = $derived(transitionCells(rowsB));
	let sumA = $derived(moveSummary(rowsA));
	let sumB = $derived(moveSummary(rowsB));

	// ---------- SELECTION: one selection drives both belts and the gap heatmap ----------
	/** @type {Selection | null} */
	let pinned = $state(null);
	/** @type {Selection | null} */
	let hovered = $state(null);
	let active = $derived(hovered ?? pinned);
	let activeDir = $derived(active?.kind === 'dir' ? active.dir : null);

	/** @param {Selection} s */
	const select = (s) => (pinned = sameSelection(pinned, s) ? null : s);
	/** @param {Selection | null} s */
	const hover = (s) => (hovered = s);
	/** @param {'up'|'same'|'down'} dir */
	const pickDir = (dir) => select({ kind: 'dir', dir });
	/** @param {'up'|'same'|'down' | null} dir */
	const hoverDir = (dir) => hover(dir ? { kind: 'dir', dir } : null);
</script>

<svelte:head>
	<title>Prototype 2 · Compare two groups</title>
</svelte:head>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (pinned = null)} />

<main>
	<header>
		<a class="back" href="/" aria-label="All prototypes">←</a>
		<h1>Quartile moves, compared</h1>
		<div class="seg" role="group" aria-label="Compare by">
			{#each Object.entries(COMPARE) as [key, c] (key)}
				<button type="button" class:on={compareBy === key} onclick={() => ((compareBy = key), (pinned = null))}>
					{c.label}
				</button>
			{/each}
		</div>
	</header>

	{#if loading}
		<p class="loading">Loading…</p>
	{:else}
		<section class="views">
			<div class="col">
				<div class="head">
					<span class="name"><i class="sw a"></i>{cmp.a[0]}</span>
					<span class="n">n = {fmtInt(rowsA.length)}</span>
				</div>
				<MoveSummary summary={sumA} {activeDir} compact onselect={pickDir} onhover={hoverDir} />
				<QuartileBelt
					cells={matA.cells}
					fromTotals={matA.fromTotals}
					toTotals={matA.toTotals}
					total={matA.total}
					{active}
					onhover={hover}
					onselect={select}
				/>
			</div>

			<div class="col mid">
				<div class="head">
					<span class="name">Gap (pts)</span>
				</div>
				<div class="key">
					<span><i class="sw a"></i>{cmp.a[0]} higher</span>
					<span><i class="sw b"></i>{cmp.b[0]} higher</span>
				</div>
				<DiffHeatmap
					cellsA={matA.cells}
					cellsB={matB.cells}
					labelA={cmp.a[0]}
					labelB={cmp.b[0]}
					{active}
					{pinned}
					onhover={hover}
					onselect={select}
				/>
			</div>

			<div class="col">
				<div class="head">
					<span class="name"><i class="sw b"></i>{cmp.b[0]}</span>
					<span class="n">n = {fmtInt(rowsB.length)}</span>
				</div>
				<MoveSummary summary={sumB} {activeDir} compact onselect={pickDir} onhover={hoverDir} />
				<QuartileBelt
					cells={matB.cells}
					fromTotals={matB.fromTotals}
					toTotals={matB.toTotals}
					total={matB.total}
					{active}
					onhover={hover}
					onselect={select}
				/>
			</div>
		</section>

		<footer>
			Gap: share of each SABER 11 row, {cmp.a[0]} minus {cmp.b[0]}. Belts scaled to each group. Quartiles
			within cohort. Data: Delahoz-Dominguez et al. (2020).
		</footer>
	{/if}
</main>

<style>
	main {
		max-width: 1240px;
		margin: 0 auto;
		padding: 20px 16px 40px;
		display: grid;
		gap: 16px;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 16px;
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
	.seg {
		display: inline-flex;
		border: 1px solid var(--border);
		border-radius: 8px;
		overflow: hidden;
	}
	.seg button {
		font: inherit;
		font-size: 0.85rem;
		border: none;
		background: var(--surface);
		color: var(--text-2);
		padding: 6px 12px;
		min-height: 32px;
		cursor: pointer;
	}
	.seg button + button {
		border-left: 1px solid var(--border);
	}
	.seg button.on {
		background: var(--surface-2);
		color: var(--text);
		font-weight: 600;
	}
	.views {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 0.8fr) minmax(0, 1fr);
		gap: 28px;
		align-items: start;
	}
	@media (max-width: 960px) {
		.views {
			grid-template-columns: 1fr;
		}
		.mid {
			order: 3;
		}
	}
	.col {
		display: grid;
		gap: 6px;
		min-width: 0;
	}
	.head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.name {
		font-weight: 600;
	}
	.n {
		font-size: 0.8rem;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.key {
		display: flex;
		gap: 14px;
		font-size: 0.8rem;
		color: var(--text-2);
		min-height: 1.9rem;
		align-items: center;
	}
	.sw {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 2px;
		margin-right: 6px;
	}
	.sw.a {
		background: var(--group-a);
	}
	.sw.b {
		background: var(--group-b);
	}
	footer {
		font-size: 0.75rem;
		color: var(--text-3);
	}
	.loading {
		color: var(--text-3);
	}
</style>
