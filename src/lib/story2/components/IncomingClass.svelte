<script>
	import * as d3 from 'd3';
 import {preferences} from '#lib/preferences.svelte.js';
	import { decimal, integer, percent, universityName } from '#lib/cohort-math.js';
	import InsightTooltip from './InsightTooltip.svelte';
	import { tooltipPosition } from './insight-interactions.js';
	import './insight-charts.css';
	let { students, universities, oninspect=()=>{}, onexplore=null } = $props();
 let quartile=$state(1);
	let university = $state(1),
		program = $state('All programs'),
		hovered = $state(null),
		position = $state({ x: 12, y: 12 });
	let indexed = $derived(students.map((d, i) => ({ ...d, id: d.id??i })));
	let programs = $derived([...new Set(students.map((d) => d.program))].sort());
	let rows = $derived(
		indexed.filter(
			(d) => d.uni === +university && (program === 'All programs' || d.program === program)
		)
	);
	let cohort = $derived(rows.filter((d) => d.q11 === +quartile));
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

<figure class="insight-card" aria-label="Incoming class" title="Each dot is one student. Height only spreads the dots apart.">
	<header>
		<div>
			<h3>Incoming class</h3>
		</div>
		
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
        <label>Entrance quartile<select bind:value={quartile} aria-label="Highlight entrance quartile"><option value={1}>Q1 · bottom quarter</option><option value={2}>Q2</option><option value={3}>Q3</option><option value={4}>Q4 · top quarter</option></select></label>
	</div>
	<div class="legend">
		<span><i style:background="var(--chart-accent)"></i>Q{quartile}</span><span
			><i style:background="var(--chart-muted)"></i>Other entrance quartiles</span
		><span title="Each dot here is one student">{rows.length.toLocaleString()} students</span>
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
					r={preferences.colorblind?(d.q11===+quartile?3.8:2.8):3.2}
					fill={d.q11 === +quartile ? 'var(--chart-accent)' : 'var(--chart-muted)'}
					opacity={hovered != null && hovered !== d.id ? 0.2 : preferences.colorblind ? 0.95 : 0.7}
					tabindex="0"
					role="button"
					aria-label="Inspect incoming student {d.id + 1}"
					onmouseenter={(e) => inspect(e, d)}
					onmousemove={(e) => (position = tooltipPosition(e))}
					onmouseleave={() => (hovered = null)}
					onfocus={(e) => inspect(e, d)}
					onblur={() => (hovered = null)}
					onclick={(e) => {inspect(e,d);oninspect(d);}}
					onkeydown={(e) => {
						if (e.key === 'Escape') hovered = null;
                        if(e.key==='Enter'||e.key===' '){e.preventDefault();oninspect(d);}
					}}
				/>{/each}
			{#if !rows.length}<text x="330" y="95" text-anchor="middle"
					>No students in this university / program combination</text
				>{/if}
			{#each x.ticks(6) as t}<text x={x(t)} y="164" text-anchor="middle">{t}</text>{/each}<text
				x="330"
				y="188"
				text-anchor="middle"
				>Entry · SABER 11 /100</text
			>
		</svg>
	</div>
	<div class="detail" aria-live="polite">
 <p>{integer(cohort.length)} / {integer(rows.length)} in Q{quartile}{rows.length?' · '+percent(cohort.length/rows.length):''}</p>
 {#if cohort.length}<p title="Where these students finish compared with their starting quarter">{percent(d3.mean(cohort,d=>+(d.qpro===+quartile)))} stay · {percent(d3.mean(cohort,d=>+(+quartile===4?d.qpro<+quartile:d.qpro>+quartile)))} move {+quartile===4?'down':'up'}</p>{:else}<p>No matching Q{quartile} entrants.</p>{/if}
	</div>
 {#if onexplore}<div class="explore-selection"><button class="primary" onclick={()=>onexplore({university:+university,programGroup:program==='All programs'?'all':program})}>Explore this university →</button><p>Carries this university and program into the map and records. The quartile highlight does not filter students.</p></div>{/if}
</figure>
{#if active}<InsightTooltip {position}
		><strong>Student S{String(active.id + 1).padStart(5, '0')}</strong><span>{active.program}</span
		><span>SABER 11: {decimal(active.s11 / 5)} / 100 · Q{active.q11}</span><span
			>SABER PRO: {active.pro} / 300 · Q{active.qpro}</span
		></InsightTooltip
	>{/if}

<style>
 .explore-selection{margin-top:12px}.explore-selection button{font-size:.76rem}.explore-selection p{font-size:.7rem;line-height:1.5;color:var(--text-2);margin:7px 0 0}
</style>
