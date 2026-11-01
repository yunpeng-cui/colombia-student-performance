<script>
	import * as d3 from 'd3';
	import { decimal, integer, percent, universityName } from '#lib/cohort-math.js';
	import ChartSettings from '#lib/components/ChartSettings.svelte';
	import InsightTooltip from './InsightTooltip.svelte';
	import { tooltipPosition } from './insight-interactions.js';
	import './insight-charts.css';
	let { students, universities } = $props();
	let university = $state(1),
		program = $state('All programs'),
		hovered = $state(null),
		position = $state({ x: 12, y: 12 });
	let indexed = $derived(students.map((d, i) => ({ ...d, id: i })));
	let programs = $derived([...new Set(students.map((d) => d.program))].sort());
	let rows = $derived(
		indexed.filter(
			(d) => d.uni === +university && (program === 'All programs' || d.program === program)
		)
	);
	let q1 = $derived(rows.filter((d) => d.q11 === 1));
	let active = $derived(rows.find((d) => d.id === hovered));
	let cuts = $derived(
		[2, 3, 4].map((q) =>
			d3.min(
				students.filter((d) => d.q11 === q),
				(d) => d.s11 / 5
			)
		)
	);
	let x = $derived(
		d3
			.scaleLinear()
			.domain(d3.extent(students, (d) => d.s11 / 5))
			.nice()
			.range([38, 622])
	);
	const jitter = (d) => 48 + ((((d.id * 2654435761) >>> 0) % 1000) / 1000) * 90;
	function inspect(event, d) {
		hovered = d.id;
		position = tooltipPosition(event);
	}
</script>

<figure class="insight-card" aria-label="Story2 incoming class">
	<header>
		<div>
			<h3>Your incoming class</h3>
			<p class="question">
				Pick a university and program: who arrives in the bottom quarter, and how did similar
				students finish?
			</p>
		</div>
		<ChartSettings />
	</header>
	<div class="controls">
		<label
			>University<select bind:value={university}
				>{#each [...universities].sort((a, b) => a.name.localeCompare(b.name)) as u}<option
						value={u.id}>{u.name}</option
					>{/each}</select
			></label
		><label
			>Program<select bind:value={program}
				><option>All programs</option>{#each programs as p}<option>{p}</option>{/each}</select
			></label
		>
	</div>
	<div class="legend">
		<span><i style:background="var(--accent)"></i>Entered in Q1</span><span
			><i style:background="var(--same)"></i>Entered in Q2–Q4</span
		><span>One dot = one student</span>
	</div>
	<div class="plot">
		<svg viewBox="0 0 660 195" role="group" aria-label="Incoming students by high-school score">
			{#each cuts as cut, i}<line
					class="grid"
					x1={x(cut)}
					x2={x(cut)}
					y1="30"
					y2="145"
					stroke-dasharray="4 4"
				/><text x={x(cut) + 5} y="23">Q{i + 2} starts</text>{/each}
			{#each rows as d (d.id)}<circle
					cx={x(d.s11 / 5)}
					cy={jitter(d)}
					r="3.2"
					fill={d.q11 === 1 ? 'var(--accent)' : 'var(--same)'}
					opacity={hovered != null && hovered !== d.id ? 0.2 : 0.7}
					tabindex="0"
					role="button"
					aria-label="Inspect incoming student {d.id + 1}"
					onmouseenter={(e) => inspect(e, d)}
					onmousemove={(e) => (position = tooltipPosition(e))}
					onmouseleave={() => (hovered = null)}
					onfocus={(e) => inspect(e, d)}
					onblur={() => (hovered = null)}
					onclick={(e) => inspect(e, d)}
					onkeydown={(e) => {
						if (e.key === 'Escape') hovered = null;
					}}
				/>{/each}
			{#if !rows.length}<text x="330" y="95" text-anchor="middle"
					>No students in this university / program combination</text
				>{/if}
			{#each x.ticks(6) as t}<text x={x(t)} y="164" text-anchor="middle">{t}</text>{/each}<text
				x="330"
				y="188"
				text-anchor="middle"
				>SABER 11 · mean of five subjects (vertical position separates dots)</text
			>
		</svg>
	</div>
	<div class="detail" aria-live="polite">
		<strong>{universityName(universities, +university)}</strong>
		<p>
			{integer(rows.length)} students · {integer(q1.length)} entered in Q1 {rows.length
				? '(' + percent(q1.length / rows.length) + ')'
				: ''}
		</p>
		{#if q1.length}<p>
				Among these Q1 entrants: {percent(d3.mean(q1, (d) => +(d.qpro === 1)))} finished in Q1; {percent(
					d3.mean(q1, (d) => +(d.qpro >= 3))
				)} reached Q3 or Q4.
			</p>{:else}<p>No Q1 entrants in this selection.</p>{/if}
	</div>
	<p class="method">
		Hover a dot for both exam scores, quartiles, and program. Quartile boundaries always use the
		full cohort; filters select historical students and do not predict individual outcomes.
	</p>
</figure>
{#if active}<InsightTooltip {position}
		><strong>Student S{String(active.id + 1).padStart(5, '0')}</strong><span>{active.program}</span
		><span>SABER 11: {decimal(active.s11 / 5)} / 100 · Q{active.q11}</span><span
			>SABER PRO: {active.pro} / 300 · Q{active.qpro}</span
		></InsightTooltip
	>{/if}
