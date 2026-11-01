<script>
	import * as d3 from 'd3';
	import { subjectGaps, decimal, integer } from '#lib/cohort-math.js';
	import ChartSettings from '#lib/components/ChartSettings.svelte';
	import InsightTooltip from './InsightTooltip.svelte';
	import { tooltipPosition } from './insight-interactions.js';
	import './insight-charts.css';
	let { students } = $props();
	let low = $state(1),
		high = $state(6),
		selected = $state('English'),
		hovered = $state(null);
	let position = $state({ x: 12, y: 12 });
	let rows = $derived(subjectGaps(students, students, +low, +high));
	let current = $derived(rows.find((d) => d.label === selected) ?? rows[0]);
	let active = $derived(rows.find((d) => d.label === hovered));
	let extent = $derived(
		d3.extent([0, ...rows.flatMap((d) => [d.before?.gap, d.after.gap]).filter(Number.isFinite)])
	);
	let x = $derived(
		d3
			.scaleLinear()
			.domain([Math.min(0, extent[0] - 0.1), Math.max(2.3, extent[1] + 0.1)])
			.range([192, 548])
	);
	const precise = d3.format('.3f');
	const display = (value) => (value == null ? 'No counterpart' : decimal(value) + ' SD');
	function inspect(event, row) {
		selected = row.label;
		hovered = row.label;
		position = tooltipPosition(event);
	}
</script>

<figure class="insight-card" aria-label="Story2 subject gaps">
	<header>
		<div>
			<h3>English is where the gap stays widest</h3>
			<p class="question">
				Which subject carries the largest stratum gap, and does it shrink between the two exams?
			</p>
		</div>
		<ChartSettings />
	</header>
	<div class="controls">
		<label
			>Compare stratum<select bind:value={low}
				>{#each [1, 2, 3, 4, 5, 6] as s}<option value={s}>{s}</option>{/each}</select
			></label
		><label
			>With stratum<select bind:value={high}
				>{#each [1, 2, 3, 4, 5, 6] as s}<option value={s}>{s}</option>{/each}</select
			></label
		>
	</div>
	<div class="legend"><span>◇ SABER 11 (entry)</span><span>◆ SABER PRO (exit)</span></div>
	<div class="plot">
		<svg viewBox="0 0 580 330" role="group" aria-label="Subject gaps in standard deviations">
			<defs
				><marker
					id="story2-gap-arrow"
					viewBox="0 0 10 10"
					refX="8"
					refY="5"
					markerWidth="5"
					markerHeight="5"
					orient="auto"><path d="M0 0 L10 5 L0 10Z" fill="var(--text-2)" /></marker
				></defs
			>
			{#each rows as row, i}{@const y = 32 + i * 54}
				<g
					role="button"
					tabindex="0"
					aria-label="Inspect {row.label} gap"
					aria-pressed={selected === row.label}
					onmouseenter={(e) => inspect(e, row)}
					onmousemove={(e) => (position = tooltipPosition(e))}
					onmouseleave={() => (hovered = null)}
					onfocus={(e) => inspect(e, row)}
					onblur={() => (hovered = null)}
					onclick={() => (selected = row.label)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							selected = row.label;
						}
						if (e.key === 'Escape') hovered = null;
					}}
				>
					<rect
						x="0"
						y={y - 23}
						width="575"
						height="50"
						rx="6"
						fill={selected === row.label ? 'var(--surface-2)' : 'transparent'}
					/>
					<text x="180" y={y + 4} text-anchor="end" font-weight={selected === row.label ? 600 : 400}
						>{row.label === 'Math / quantitative reasoning'
							? 'Math → Quant. reasoning'
							: row.label}</text
					>
					<line class="grid" x1="192" x2="548" y1={y} y2={y} />
					{#if row.before?.gap != null && row.after.gap != null && Math.abs(row.before.gap - row.after.gap) > 0.08}<line
							x1={x(row.before.gap) + (row.after.gap < row.before.gap ? -8 : 8)}
							x2={x(row.after.gap) + (row.after.gap < row.before.gap ? 10 : -10)}
							y1={y}
							y2={y}
							stroke="var(--text-2)"
							stroke-width="1.5"
							marker-end="url(#story2-gap-arrow)"
						/>{/if}
					{#if row.before?.gap != null}<path
							d="M0,-6L6,0L0,6L-6,0Z"
							transform="translate({x(row.before.gap)} {y})"
							fill="var(--surface)"
							stroke="var(--accent)"
							stroke-width="2"
						/><text x={x(row.before.gap)} y={y - 12} text-anchor="middle"
							>{decimal(row.before.gap)}</text
						>{/if}
					{#if row.after.gap != null}<path
							d="M0,-6L6,0L0,6L-6,0Z"
							transform="translate({x(row.after.gap)} {y})"
							fill="var(--accent)"
						/><text x={x(row.after.gap)} y={y + 21} text-anchor="middle"
							>{decimal(row.after.gap)}</text
						>{/if}
				</g>
			{/each}
			{#each x.ticks(5) as t}<text x={x(t)} y="291" text-anchor="middle">{decimal(t)}</text>{/each}
			<text x="370" y="316" text-anchor="middle"
				>Stratum {high} − stratum {low} · standard deviations</text
			>
		</svg>
	</div>
	<div class="detail" aria-live="polite">
		<strong>{current.label}</strong>
		<p>Entry: {display(current.before?.gap)} → Exit: {display(current.after.gap)}</p>
		<div class="strata-values">
			{#each current.after.groups as g}<span
					><b>S{g.stratum}</b>
					{g.mean == null ? '—' : decimal(g.mean)}<small>n = {integer(g.n)}</small></span
				>{/each}
		</div>
	</div>
	<p class="method">
		Hover or select a row to inspect all six strata. Values below the chart are mean exit
		percentiles. Gaps use each subject’s cohort standard deviation among students with known
		stratum; 0 = no gap. Written communication has no entry counterpart.
	</p>
</figure>
{#if active}<InsightTooltip {position}
		><strong>{active.label}</strong><span>Stratum {high} minus stratum {low}</span><span
			>SABER 11: {active.before?.gap == null
				? 'No counterpart'
				: precise(active.before.gap) + ' SD'}</span
		><span
			>SABER PRO: {active.after.gap == null
				? 'Unavailable'
				: precise(active.after.gap) + ' SD'}</span
		><span>Exit sample: {integer(active.after.nLow)} / {integer(active.after.nHigh)} students</span
		></InsightTooltip
	>{/if}

<style>
	.strata-values {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 6px;
		font-size: 11px;
		margin-top: 10px;
	}
	.strata-values b,
	.strata-values small {
		display: block;
	}
	.strata-values b {
		color: var(--accent);
	}
	.strata-values small {
		font-size: 9px;
		color: var(--text-3);
	}
</style>
