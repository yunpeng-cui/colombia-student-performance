<script>
	import * as d3 from 'd3';
	import {
		universitySummary,
		regression,
		decimal,
		signed,
		integer,
		percent
	} from '#lib/cohort-math.js';
	import ChartSettings from './ChartSettings.svelte';
	let { students, universities, reference = students, onexplore = null } = $props();
	let query = $state(''),
		minimum = $state(100),
		sort = $state('n'),
		chosen = $state([]),
		hovered = $state(null),
		page = $state(0);
	let all = $derived(universitySummary(students, universities, reference));
	let rows = $derived(
		all
			.filter((d) => d.n >= +minimum && d.name.toLowerCase().includes(query.toLowerCase()))
			.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort]))
	);
	let fit = $derived(regression(reference));
	let x = $derived(
		d3
			.scaleLinear()
			.domain(d3.extent([30, 80, ...rows.map((d) => d.s11 / 5)]))
			.nice()
			.range([68, 706])
	);
	let y = $derived(
		d3
			.scaleLinear()
			.domain(d3.extent([100, 200, ...rows.map((d) => d.pro)]))
			.nice()
			.range([345, 30])
	);
	const radius = d3.scaleSqrt().domain([0, 700]).range([3, 20]);
	let inspecting = $derived(
		rows.find((d) => d.id === hovered) ?? all.find((d) => chosen.includes(d.id)) ?? rows[0]
	);
	let compare = $derived(all.filter((d) => chosen.includes(d.id)));
	const pagesize = 8;
	let safePage = $derived(Math.min(page, Math.max(0, Math.ceil(rows.length / pagesize) - 1)));
	function pick(id) {
		chosen = chosen.includes(id) ? chosen.filter((v) => v !== id) : [...chosen.slice(-1), id];
	}
</script>

<section class="panel" aria-label="University comparison">
	<div class="panel-head">
		<div>
			<p class="eyebrow">Look closer / Universities</p>
			<h3>Same intake, different results</h3>
			<p>Search a university, inspect a bubble, or select two rows to compare.</p>
		</div>
		<ChartSettings />
	</div>
	<div class="toolbar">
		<label
			>Search university<input
				type="search"
				placeholder="Name or city…"
				bind:value={query}
				oninput={() => (page = 0)}
			/></label
		><label
			>Minimum students<select bind:value={minimum} onchange={() => (page = 0)}
				><option value={1}>1 (include small groups)</option><option value={30}>30</option><option
					value={50}>50</option
				><option value={100}>100</option><option value={200}>200</option></select
			></label
		><label
			>Sort universities<select bind:value={sort} onchange={() => (page = 0)}
				><option value="n">Student count</option><option value="pro">Exit score</option><option
					value="s11">Entry score</option
				><option value="residual">Above expected</option><option value="name">Name</option></select
			></label
		><span class="pill">{rows.length} universities</span>
	</div>
	{#if rows.length}
		<div class="bubble-legend">
			<span><i style:background="var(--up-2)"></i>More than 3 points above expected</span><span
				><i style:background="var(--same)"></i>Within ±3 points</span
			><span><i style:background="var(--down-2)"></i>More than 3 points below</span>
		</div>
		<div class="uni-graphic">
			<div class="uni-plot">
				<svg
					viewBox="0 0 760 414"
					role="img"
					aria-label="University entry and exit scores; dashed line is expected exit score"
				>
					{#each y.ticks(5) as t}<line class="grid" x1="68" x2="706" y1={y(t)} y2={y(t)} /><text
							x="55"
							y={y(t) + 4}
							text-anchor="end">{t}</text
						>{/each}
					{#each x.ticks(6) as t}<text x={x(t)} y="367" text-anchor="middle">{t}</text>{/each}
					<line
						class="expected"
						x1={x.range()[0]}
						x2={x.range()[1]}
						y1={y(fit.predict(x.domain()[0] * 5))}
						y2={y(fit.predict(x.domain()[1] * 5))}
					/>
					{#each [...rows].sort((a, b) => b.n - a.n) as d (d.id)}
						<circle
							cx={x(d.s11 / 5)}
							cy={y(d.pro)}
							r={radius(d.n)}
							fill={d.residual > 3
								? 'var(--up-2)'
								: d.residual < -3
									? 'var(--down-2)'
									: 'var(--same)'}
							opacity={hovered != null && hovered !== d.id ? 0.3 : 0.8}
							stroke={chosen.includes(d.id) ? 'var(--text)' : 'var(--surface)'}
							stroke-width={chosen.includes(d.id) ? 3 : 1.5}
							tabindex="0"
							role="button"
							aria-label="Inspect {d.name}"
							aria-pressed={chosen.includes(d.id)}
							onmouseenter={() => (hovered = d.id)}
							onmouseleave={() => (hovered = null)}
							onfocus={() => (hovered = d.id)}
							onblur={() => (hovered = null)}
							onclick={() => pick(d.id)}
							onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && pick(d.id)}
							><title
								>{d.name} · {d.n} students · entry {decimal(d.s11 / 5)} · exit {decimal(d.pro)} · residual
								{signed(d.residual)}</title
							></circle
						>
					{/each}
					<text x="380" y="400" text-anchor="middle"
						>Average SABER 11 · mean of five subjects (0–100)</text
					><text transform="translate(18 195) rotate(-90)" text-anchor="middle"
						>Average SABER PRO (0–300)</text
					>
				</svg>
			</div>
			<div class="university-inspector" aria-live="polite">
				{#if inspecting}<strong>{inspecting.name}</strong>
					<div>
						<span>{integer(inspecting.n)} students</span><span
							>Entry {decimal(inspecting.s11 / 5)}</span
						><span>Exit {decimal(inspecting.pro)}</span><span
							>Expected {decimal(inspecting.expected)}</span
						><b>{signed(inspecting.residual)} points vs expected</b>
					</div>{/if}
			</div>
		</div>
		<div class="data-table-wrap">
			<table class="data-table">
				<thead
					><tr
						><th>Compare</th><th>University</th><th class="num">Students</th><th class="num"
							>Entry / 100</th
						><th class="num">Exit / 300</th><th class="num">Vs expected</th></tr
					></thead
				><tbody
					>{#each rows.slice(safePage * pagesize, (safePage + 1) * pagesize) as d}<tr
							class:selected={chosen.includes(d.id)}
							><td
								><input
									type="checkbox"
									aria-label="Compare {d.name}"
									checked={chosen.includes(d.id)}
									onchange={() => pick(d.id)}
								/></td
							><td><button onclick={() => pick(d.id)}>{d.name}</button></td><td class="num"
								>{integer(d.n)}</td
							><td class="num">{decimal(d.s11 / 5)}</td><td class="num">{decimal(d.pro)}</td><td
								class="num">{signed(d.residual)}</td
							></tr
						>{/each}</tbody
				>
			</table>
		</div>
		<div class="pagination">
			<button disabled={safePage === 0} onclick={() => (page = safePage - 1)}
				>← Previous universities</button
			><span>{safePage + 1} / {Math.max(1, Math.ceil(rows.length / pagesize))}</span><button
				disabled={(safePage + 1) * pagesize >= rows.length}
				onclick={() => (page = safePage + 1)}>Next universities →</button
			>
		</div>
	{:else}<div class="empty-state">
			No universities match. Lower the minimum or clear the search.
		</div>{/if}
	{#if compare.length}<div class="comparisons">
			{#each compare as d}<div>
					<button
						class="remove"
						aria-label="Remove {d.name} from comparison"
						onclick={() => pick(d.id)}>×</button
					><span class="eyebrow">Selected university</span>
					<h4>{d.name}</h4>
					<p>
						<strong>{decimal(d.pro)}</strong> exit score
						<span>({signed(d.residual)} vs expected)</span>
					</p>
					<p>
						{percent(d.up)} moved to a higher quartile · {percent(d.q1)} entered in Q1.
					</p>
					{#if onexplore}<button onclick={() => onexplore(d.id)}
							>Explore these {integer(d.n)} students →</button
						>{/if}
				</div>{/each}
		</div>{/if}
	<p class="chart-note">
		Bubble size indicates student count. Dashed line: a student-level linear fit across all 12,411
		students, applied to each university's average intake. The residual is descriptive, not a causal
		measure of teaching quality. Search and filters do not refit the baseline. University names
		sometimes contain a city; the data has no coordinates or verified campus locations.
	</p>
</section>

<style>
	.uni-plot {
		overflow-x: auto;
	}
	.bubble-legend {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 16px;
		font-size: 0.68rem;
		color: var(--text-2);
		margin: 18px 0;
	}
	.bubble-legend span {
		display: flex;
		align-items: center;
		gap: 5px;
	}
	.bubble-legend i {
		width: 8px;
		height: 8px;
		border-radius: 50%;
	}
	@media (max-width: 600px) {
		.uni-plot svg {
			min-width: 580px;
		}
	}
	.eyebrow {
		margin: 0 0 7px;
	}
	.uni-graphic svg {
		width: 100%;
		display: block;
		max-height: 420px;
	}
	svg text {
		font-size: 11px;
		fill: var(--text-2);
	}
	.grid {
		stroke: var(--border);
		stroke-width: 0.7;
	}
	.expected {
		stroke: var(--text-3);
		stroke-width: 1;
		stroke-dasharray: 5 5;
	}
	circle {
		cursor: pointer;
		transition:
			opacity 0.15s,
			cx 0.4s,
			cy 0.4s;
	}
	.university-inspector {
		padding: 15px 18px;
		border-radius: 12px;
		background: var(--surface-2);
		font-size: 0.78rem;
		margin-bottom: 20px;
		min-height: 80px;
	}
	.university-inspector div {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 18px;
		margin-top: 10px;
		color: var(--text-2);
	}
	.university-inspector b {
		color: var(--accent);
	}
	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		font-size: 0.72rem;
		margin: 16px 0 22px;
	}
	.pagination button {
		font-size: 0.7rem;
	}
	.comparisons {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
		gap: 14px;
		margin: 20px 0;
	}
	.comparisons > div {
		padding: 20px;
		background: var(--surface-2);
		border-radius: 12px;
		position: relative;
	}
	.comparisons h4 {
		font-size: 0.85rem;
		margin: 10px 0;
		line-height: 1.5;
	}
	.comparisons p {
		font-size: 0.78rem;
		color: var(--text-2);
	}
	.comparisons strong {
		font-size: 1.7rem;
		font-weight: 500;
		color: var(--accent);
	}
	.comparisons button {
		font-size: 0.75rem;
	}
	.comparisons .remove {
		position: absolute;
		right: 10px;
		top: 8px;
		border: 0;
		background: none;
		font-size: 1.1rem;
		padding: 2px 6px;
	}
	.data-table td:nth-child(2) {
		min-width: 170px;
		max-width: 330px;
		font-size: 0.73rem;
	}
	.data-table th {
		font-size: 0.65rem;
	}
</style>
