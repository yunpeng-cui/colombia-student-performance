<script>
	import * as d3 from 'd3';
	import { subjectGaps, decimal, signed, integer } from '#lib/cohort-math.js';
	import ChartSettings from './ChartSettings.svelte';
	let { students, reference = students } = $props();
	let low = $state(1),
		high = $state(6),
		subject = $state('English');
	let rows = $derived(subjectGaps(students, reference, +low, +high));
	let selected = $derived(rows.find((r) => r.label === subject) ?? rows[0]);
	let domain = $derived(
		d3.extent([0, ...rows.flatMap((r) => [r.before?.gap, r.after?.gap]).filter(Number.isFinite)])
	);
	let x = $derived(
		d3
			.scaleLinear()
			.domain([Math.min(-0.1, domain[0] - 0.15), Math.max(2.3, domain[1] + 0.2)])
			.range([245, 715])
	);
	const display = (v) => (v == null ? 'n.a.' : decimal(v));
</script>

<section class="panel" aria-label="Subject gap analysis">
	<div class="panel-head">
		<div>
			<p class="eyebrow">Look closer / Subjects</p>
			<h3>English is where the gap stays widest</h3>
			<p>How does the gap between two housing strata change across exams?</p>
		</div>
		<ChartSettings />
	</div>
	<div class="toolbar">
		<label
			>Compare stratum<select bind:value={low}
				>{#each [1, 2, 3, 4, 5, 6] as s}<option value={s}>{s}</option>{/each}</select
			></label
		><span class="vs">with</span><label
			>Stratum<select bind:value={high}
				>{#each [1, 2, 3, 4, 5, 6] as s}<option value={s}>{s}</option>{/each}</select
			></label
		><span class="pill">Stratum {high} minus stratum {low}</span>
	</div>
	<div class="legend">
		<span>◇ SABER 11 (entry)</span><span>◆ SABER PRO (exit)</span><span
			>Hover or select a subject for its six strata</span
		>
	</div>
	<div class="subject-chart">
		<svg
			viewBox="0 0 760 355"
			role="img"
			aria-label="Subject gaps between strata {high} and {low} in standard deviations"
		>
			{#each x.ticks(5) as t}<line class="grid" x1={x(t)} x2={x(t)} y1="22" y2="300" /><text
					class="tick"
					x={x(t)}
					y="321"
					text-anchor="middle">{decimal(t)}</text
				>{/each}
			{#each rows as row, i}{@const y = 45 + i * 55}
				<g
					role="button"
					tabindex="0"
					aria-label="Inspect {row.label}"
					aria-pressed={subject === row.label}
					class="subject"
					class:active={subject === row.label}
					onmouseenter={() => (subject = row.label)}
					onfocus={() => (subject = row.label)}
					onclick={() => (subject = row.label)}
					onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && (subject = row.label)}
				>
					<rect x="0" y={y - 25} width="756" height="53" rx="9" /><text
						class="label"
						x="12"
						y={y + 4}>{row.label}</text
					>
					{#if row.before?.gap != null && row.after.gap != null}<line
							class="connection"
							x1={x(row.before.gap)}
							x2={x(row.after.gap)}
							y1={y}
							y2={y}
						/>{/if}
					{#if row.before?.gap != null}<path
							class="diamond entry"
							d="M0,-6L6,0L0,6L-6,0Z"
							transform="translate({x(row.before.gap)} {y})"
						/><text class="value" x={x(row.before.gap)} y={y - 12} text-anchor="middle"
							>{display(row.before.gap)}</text
						>{/if}
					{#if row.after.gap != null}<path
							class="diamond exit"
							d="M0,-6L6,0L0,6L-6,0Z"
							transform="translate({x(row.after.gap)} {y})"
						/><text class="value" x={x(row.after.gap)} y={y + 22} text-anchor="middle"
							>{display(row.after.gap)}</text
						>{:else}<text class="tick" x="470" y={y + 4}>No matching students</text>{/if}
					<title
						>{row.label}: entry {display(row.before?.gap)} SD; exit {display(row.after.gap)} SD. Exit
						group sizes {row.after.nLow} and {row.after.nHigh}.</title
					>
				</g>
			{/each}
			<text class="tick" x="480" y="349" text-anchor="middle"
				>Gap in cohort standard deviations · 0 = no gap</text
			>
		</svg>
	</div>
	<div class="subject-detail" aria-live="polite">
		<div>
			<strong>{selected.label}</strong>
			<p>
				Entry gap <b>{display(selected.before?.gap)} SD</b> → exit gap
				<b>{display(selected.after.gap)} SD</b>
			</p>
		</div>
		<div class="stratum-bars">
			{#each selected.after.groups as g}
				<div class="stratum">
					<span class="stratum-label"
						><i style:background="var(--s{g.stratum})"></i>Stratum {g.stratum}</span
					><strong>{display(g.mean)}</strong><span>exit percentile</span><small
						>n = {integer(g.n)}</small
					>
				</div>
			{/each}
		</div>
		{#if selected.after.nLow < 50 || selected.after.nHigh < 50}<p class="small-sample">
				One comparison group has fewer than 50 students. Treat this gap as descriptive and unstable.
			</p>{/if}
	</div>
	<p class="chart-note">
		Subjects use different exam scales. Gaps are standardized separately using the full cohort with
		known stratum. SABER PRO subject values are national percentiles. Written communication has no
		entry counterpart; paired subjects are related, not identical tests.
	</p>
</section>

<style>
	.eyebrow {
		margin: 0 0 7px;
	}
	.vs {
		font-size: 0.8rem;
		color: var(--text-3);
		align-self: center;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 18px;
		color: var(--text-2);
		font-size: 0.7rem;
		margin: 22px 0 7px;
	}
	.subject-chart {
		overflow-x: auto;
	}
	svg {
		width: 100%;
		display: block;
	}
	.grid {
		stroke: var(--border);
		stroke-width: 0.7;
	}
	.tick {
		fill: var(--text-3);
		font-size: 11px;
	}
	.subject rect {
		fill: transparent;
		transition: fill 0.2s;
	}
	.subject.active rect {
		fill: color-mix(in oklab, var(--accent) 6%, var(--surface));
	}
	.subject {
		cursor: pointer;
		outline: none;
	}
	.label {
		font-size: 12px;
		fill: var(--text-2);
	}
	.active .label {
		fill: var(--text);
		font-weight: 600;
	}
	.connection {
		stroke: var(--text-3);
		stroke-width: 1.7;
	}
	.diamond {
		stroke: var(--accent);
		stroke-width: 2;
		transition: transform 0.5s;
	}
	.entry {
		fill: var(--surface);
	}
	.exit {
		fill: var(--accent);
	}
	.value {
		font-size: 10px;
		fill: var(--text-2);
	}
	.subject-detail {
		margin: 15px 0;
		padding: 18px;
		background: var(--surface-2);
		border-radius: 12px;
		font-size: 0.8rem;
	}
	.subject-detail p {
		margin: 6px 0 14px;
		color: var(--text-2);
	}
	.stratum-bars {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 8px;
	}
	.stratum {
		display: grid;
		gap: 5px;
		font-size: 0.66rem;
		color: var(--text-2);
	}
	.stratum strong {
		font-size: 1.05rem;
		font-weight: 500;
		color: var(--accent);
	}
	.stratum-label {
		display: flex;
		gap: 4px;
		align-items: center;
	}
	.stratum i {
		width: 7px;
		height: 7px;
		border-radius: 50%;
	}
	.stratum small {
		font-size: 0.63rem;
		color: var(--text-3);
	}
	.small-sample {
		font-size: 0.72rem !important;
		margin: 14px 0 0 !important;
	}
	@media (max-width: 600px) {
		.stratum-bars {
			grid-template-columns: repeat(3, 1fr);
			row-gap: 18px;
		}
		.legend {
			font-size: 0.63rem;
		}
		svg {
			min-width: 620px;
		}
		.subject-chart {
			margin: 0 -6px;
		}
		.panel-head p {
			font-size: 0.74rem;
		}
	}
</style>
