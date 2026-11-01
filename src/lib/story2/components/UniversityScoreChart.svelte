<script>
	import * as d3 from 'd3';
	import { universitySummary, regression, decimal, signed, integer } from '#lib/cohort-math.js';
	import ChartSettings from '#lib/components/ChartSettings.svelte';
	import InsightTooltip from './InsightTooltip.svelte';
	import { tooltipPosition } from './insight-interactions.js';
	import './insight-charts.css';
	let { students, universities } = $props();
	let query = $state(''),
		minimum = $state(100),
		hovered = $state(null),
		pinned = $state(null);
	let position = $state({ x: 12, y: 12 });
	let all = $derived(universitySummary(students, universities, students));
	let eligible = $derived(all.filter((d) => d.n >= +minimum));
	let rows = $derived(eligible.filter((d) => d.name.toLowerCase().includes(query.toLowerCase())));
	let fit = $derived(regression(students));
	let x = $derived(
		d3
			.scaleLinear()
			.domain([
				d3.min(eligible, (d) => d.s11 / 5) - 2 || 48,
				d3.max(eligible, (d) => d.s11 / 5) + 2 || 80
			])
			.nice()
			.range([58, 550])
	);
	let y = $derived(
		d3
			.scaleLinear()
			.domain([
				d3.min(eligible, (d) => d.pro) - 5 || 130,
				d3.max(eligible, (d) => d.pro) + 5 || 200
			])
			.nice()
			.range([290, 20])
	);
	const radius = d3.scaleSqrt().domain([0, 700]).range([0, 11]);
	let active = $derived(rows.find((d) => d.id === hovered));
	let current = $derived(active ?? rows.find((d) => d.id === pinned));
	const precise = d3.format('.2f');
	const preciseSigned = d3.format('+.2f');
	const color = (d) =>
		d.residual > 3 ? 'var(--up-2)' : d.residual < -3 ? 'var(--down-2)' : 'var(--same)';
	function inspect(event, d) {
		hovered = d.id;
		position = tooltipPosition(event);
	}
	function pick(d) {
		pinned = pinned === d.id ? null : d.id;
	}
</script>

<figure class="insight-card" aria-label="Story2 university scores">
	<header>
		<div>
			<h3>Same intake, different results</h3>
			<p class="question">Which universities do better than their intake predicts?</p>
		</div>
		<ChartSettings />
	</header>
	<div class="controls">
		<label
			>Search university<input
				type="search"
				placeholder="University name…"
				bind:value={query}
			/></label
		><label class="minimum"
			>Minimum students<select bind:value={minimum}
				><option value={100}>100</option><option value={50}>50</option><option value={200}
					>200</option
				></select
			></label
		>
	</div>
	<div class="legend">
		<span><i style:background="var(--up-2)"></i>Above +3</span><span
			><i style:background="var(--same)"></i>Within ±3</span
		><span><i style:background="var(--down-2)"></i>Below −3 points</span>
	</div>
	<div class="plot">
		<svg viewBox="0 0 580 350" role="group" aria-label="University entry and exit scatterplot">
			{#each y.ticks(5) as t}<line class="grid" x1="58" x2="550" y1={y(t)} y2={y(t)} /><text
					x="48"
					y={y(t) + 4}
					text-anchor="end">{t}</text
				>{/each}
			{#each x.ticks(5) as t}<line class="grid" x1={x(t)} x2={x(t)} y1="20" y2="290" /><text
					x={x(t)}
					y="310"
					text-anchor="middle">{t}</text
				>{/each}
			<line
				x1="58"
				x2="550"
				y1={y(fit.predict(x.domain()[0] * 5))}
				y2={y(fit.predict(x.domain()[1] * 5))}
				stroke="var(--text-3)"
				stroke-dasharray="4 4"
			/>
			{#each [...rows].sort((a, b) => b.n - a.n) as d (d.id)}<circle
					cx={x(d.s11 / 5)}
					cy={y(d.pro)}
					r={radius(d.n)}
					fill={color(d)}
					stroke={pinned === d.id ? 'var(--text)' : 'var(--surface)'}
					stroke-width={pinned === d.id ? 2.5 : 1.2}
					opacity={current && current.id !== d.id ? 0.32 : 0.9}
					tabindex="0"
					role="button"
					aria-label="Inspect {d.name} scores"
					aria-pressed={pinned === d.id}
					onmouseenter={(e) => inspect(e, d)}
					onmousemove={(e) => (position = tooltipPosition(e))}
					onmouseleave={() => (hovered = null)}
					onfocus={(e) => inspect(e, d)}
					onblur={() => (hovered = null)}
					onclick={() => pick(d)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							pick(d);
						}
						if (e.key === 'Escape') {
							hovered = null;
							pinned = null;
						}
					}}
				/>{/each}
			{#if !rows.length}<text x="310" y="150" text-anchor="middle">No matching universities</text
				>{/if}
			<text x="305" y="338" text-anchor="middle">Average SABER 11 · mean of five subjects</text
			><text transform="translate(14 155) rotate(-90)" text-anchor="middle">Average SABER PRO</text>
		</svg>
	</div>
	<div class="detail" aria-live="polite">
		{#if current}<strong>{current.name}</strong>
			<p>
				{integer(current.n)} students · Entry {decimal(current.s11 / 5)} · Exit {decimal(
					current.pro
				)}
			</p>
			<p>
				Expected {decimal(current.expected)} · <b>{signed(current.residual)} points vs expected</b>
			</p>
			{#if pinned === current.id}<button onclick={() => (pinned = null)}
					>Clear pinned university</button
				>{:else}<p>Click this bubble to keep its details.</p>{/if}{:else}<strong
				>{rows.length} universities</strong
			>
			<p>
				Hover a bubble to see exact scores and student counts. Click to pin a university’s details,
				or search by name.
			</p>{/if}
	</div>
	<p class="method">
		Bubble area represents student count. The dashed line uses the original student-level linear fit
		across all 12,411 students; searching does not change it. Points above the line exceed the
		intake prediction. This is a descriptive comparison, not a causal measure of teaching quality.
	</p>
</figure>
{#if active}<InsightTooltip {position}
		><strong>{active.name}</strong><span>{integer(active.n)} students</span><span
			>SABER 11 mean: {precise(active.s11 / 5)} / 100</span
		><span>SABER PRO mean: {precise(active.pro)} / 300</span><span
			>Expected: {precise(active.expected)}</span
		><span>Difference: {preciseSigned(active.residual)} points</span></InsightTooltip
	>{/if}

<style>
	.minimum {
		flex: 0 0 115px !important;
	}
	circle {
		transition: opacity 0.15s;
	}
</style>
