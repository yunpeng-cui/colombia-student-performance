<script>
	import * as d3 from 'd3';
	import { STRATA, MIN_N, beadRows, fmtZ, fmtPts } from '#lib/strata.js';
	import { fmtInt } from '#lib/transitions.js';
	import InfoTip from '#lib/components/InfoTip.svelte';
	import { preferences } from '#lib/preferences.svelte.js';

	/**
	 * Strata bead strings (our novel view). One bead per housing stratum, placed at that stratum's
	 * average score in cohort standard deviations. The string between the lowest and highest bead is
	 * the socioeconomic gap. Three steps:
	 *   0  SABER 11 only (the gap at entry)
	 *   1  add SABER PRO (the gap at exit)
	 *   2  split each SABER PRO bead into four, one per starting SABER 11 quartile
	 * Hover a bead or a legend swatch to light up that stratum in every row (LINKING).
	 * With autoplay the steps loop 1, 2, 3, 1, ... until the reader pauses or picks a step.
	 * @type {{ students: any[], step?: number, autoplay?: boolean, interval?: number, onstepchange?: (i: number) => void }}
	 */
	let {
		students,
		step = $bindable(0),
		autoplay = false,
		interval = 1750,
		onstepchange = () => {}
	} = $props();
	let playing = $state(autoplay && !preferences.reducedMotion);
	$effect(() => {
		if (!autoplay || !playing) return;
		const timer = setInterval(() => (step = (step + 1) % 3), interval);
		return () => clearInterval(timer);
	});
	const displayPoints = (value, kind) => d3.format('.1f')(kind === 's11' ? value / 5 : value);

	let rows = $derived(beadRows(students));
	let byKey = $derived(new Map(rows.map((r) => [r.key, r])));

	// ---------- layout ----------
	const width = 760;
	const margin = { top: 56, right: 92, bottom: 44, left: 150 };
	const rowH = 62;
	const height = margin.top + 5 * rowH + margin.bottom;

	const x = d3
		.scaleLinear()
		.domain([-1.4, 1.4])
		.range([margin.left, width - margin.right]);
	const r = d3.scaleSqrt().domain([0, 4100]).range([0, 17]);
	const ticks = [-1, -0.5, 0, 0.5, 1];

	/**
	 * Where each row sits at each step. null = hidden.
	 * Hidden rows park on the row they grow out of, so beads appear to split or slide.
	 * @type {Record<string, (number|null)[]>}
	 */
	const SLOT = {
		entry: [0, 0, null],
		exit: [null, 1, 0],
		q4: [null, null, 4],
		q3: [null, null, 3],
		q2: [null, null, 2],
		q1: [null, null, 1]
	};
	const PARENT = {
		entry: null,
		exit: 'entry',
		q4: 'exit',
		q3: 'exit',
		q2: 'exit',
		q1: 'exit'
	};

	const yOf = (/** @type {number} */ slot) => margin.top + slot * rowH + rowH / 2;

	/** Position of a row at the current step (follows its parent while hidden). @param {string} key @returns {{ y:number, visible:boolean, ref: string }} */
	function place(key) {
		const slot = SLOT[key][step];
		if (slot != null) return { y: yOf(slot), visible: true, ref: key };
		// hidden: sit on the parent if it is visible, otherwise stay on own last slot
		const parent = PARENT[/** @type {keyof typeof PARENT} */ (key)];
		if (parent && SLOT[parent][step] != null)
			return {
				y: yOf(/** @type {number} */ (SLOT[parent][step])),
				visible: false,
				ref: parent
			};
		const own = SLOT[key].find((s) => s != null) ?? 0;
		return { y: yOf(own), visible: false, ref: key };
	}

	// the reference row in step 2 (all students on SABER PRO) is shown faint
	const faint = (/** @type {string} */ key) => step === 2 && key === 'exit';

	// ---------- linking ----------
	/** @type {number | null} */
	let hovered = $state(null);
	/** @type {number | null} */
	let pinned = $state(null);
	let activeStratum = $derived(hovered ?? pinned);

	/** @type {{ b: any, row: any, px: number, py: number } | null} */
	let tip = $state(null);
	/** @type {SVGSVGElement | undefined} */
	let svgEl = $state();

	/** @param {any} b @param {any} row @param {number} bx @param {number} by */
	function enterBead(b, row, bx, by) {
		hovered = b.stratum;
		const box = svgEl?.getBoundingClientRect();
		const k = box ? box.width / width : 1;
		tip = { b, row, px: bx * k, py: by * k };
	}
	function leave() {
		hovered = null;
		tip = null;
	}

	const CAPTION = [
		'Where each stratum starts',
		'Where each stratum finishes',
		'Same start, compared'
	];
</script>

<div class="strings">
	<div class="steps" role="tablist" aria-label="Steps">
		{#each CAPTION as c, i (i)}
			<button
				type="button"
				role="tab"
				aria-selected={step === i}
				aria-label={`${i + 1} ${c}`}
				class:on={step === i}
				onclick={() => { step = i; playing = false; onstepchange(i); }}
			>
				<span class="num">{i + 1}</span><span class="full-caption">{c}</span><span class="short-caption">{['Entrance','Exit','By start'][i]}</span>
			</button>
		{/each}
		{#if autoplay}
			<button
				type="button"
				class="play"
				aria-label={playing ? 'Pause the steps' : 'Play the steps'}
				aria-pressed={playing}
				onclick={() => (playing = !playing)}>{playing ? '❚❚' : '▶'}</button
			>
		{/if}
	</div>

	<div class="legend" aria-label="Stratum legend">
		<span class="lab">Housing stratum</span>
		{#each STRATA as s (s)}
			<button
				type="button"
				class="sw"
				class:dim={activeStratum != null && activeStratum !== s}
				aria-pressed={pinned === s}
				onmouseenter={() => (hovered = s)}
				onmouseleave={() => (hovered = null)}
				onclick={() => (pinned = pinned === s ? null : s)}
			>
				<span class="dot" style:background="var(--s{s})"></span>{s}{s === 1
					? ' lowest'
					: s === 6
						? ' highest'
						: ''}
			</button>
		{/each}
		<span class="lab hollow-key"><span class="dot hollow"></span>n &lt; {MIN_N}</span>
		<InfoTip label="About the scale" align="right">Position = standard deviations (SD) from each exam’s own cohort average. Point gaps use /100 at entrance and /300 at graduation, so raw gaps are not comparable across exams.</InfoTip>
	</div>
	{#if pinned!=null}<div class="pin-note" aria-live="polite"><span>Stratum {pinned} · {fmtInt(students.filter(d=>d.stratum===pinned).length)} students</span><button onclick={()=>{pinned=null;leave();}}>Clear ×</button></div>{/if}

	<div class="wrap">
		<svg
			bind:this={svgEl}
			viewBox="0 0 {width} {height}"
			role="img"
			aria-label="Average score by housing stratum, in standard deviations from the cohort average"
		>
			<!-- axis -->
			<g class="axis">
				{#each ticks as t (t)}
					<line
						x1={x(t)}
						x2={x(t)}
						y1={margin.top - 8}
						y2={height - margin.bottom + 4}
						class:zero={t === 0}
					/>
					<text x={x(t)} y={height - margin.bottom + 20} text-anchor="middle"
						>{t > 0 ? '+' : ''}{t}</text
					>
				{/each}
				<text class="title" x={x(0)} y={height - 6} text-anchor="middle"
					>Average score · SD from cohort average</text
				>
				<text class="side" x={x(-1.4)} y={margin.top - 18}>◂ below average</text>
				<text class="side" x={x(1.4)} y={margin.top - 18} text-anchor="end">above average ▸</text>
			</g>

			{#each rows as row (row.key)}
				{@const p = place(row.key)}
				{@const pr = row.key === p.ref ? row : byKey.get(p.ref)}
				<g
					class="row"
					class:hidden={!p.visible}
					class:faint={faint(row.key)}
					style:transform="translate(0px, {p.y}px)"
				>
					<!-- row label -->
					<text class="rlabel" x={12} y={-2}>{faint(row.key) ? 'All students' : row.label}</text>
					<text class="rsub" x={12} y={13}>{faint(row.key) ? 'SABER PRO, any start' : row.sub}</text
					>

					<!-- string: the gap between the lowest and highest trusted bead -->
					{#if row.lo && row.hi}
						<line class="string" x1={x(row.lo.z)} x2={x(row.hi.z)} y1={0} y2={0} />
						<text class="gap" x={width - margin.right + 12} y={-2}>{fmtZ(row.gapZ)} SD</text>
						<text class="gap-sub" x={width - margin.right + 12} y={13}
							>{displayPoints(row.gapPts,row.kind)} /{row.kind==='s11'?100:300}</text
						>
					{/if}
				</g>

				<!-- beads (outside the row group so each can slide on its own) -->
				{#each row.beads.filter((b) => Number.isFinite(b.z)) as b (b.stratum)}
					{@const parentBead = pr?.beads.find((d) => d.stratum === b.stratum)}
					{@const bx = p.visible ? x(b.z) : x(parentBead?.z ?? b.z)}
					{@const on = activeStratum == null || activeStratum === b.stratum}
					<g
						class="bead"
						class:hidden={!p.visible}
						class:faint={faint(row.key)}
						class:dim={!on}
						style:transform="translate({bx}px, {p.y}px)"
						role="button"
						tabindex={p.visible ? 0 : -1}
						aria-label="{row.label}, stratum {b.stratum}: {fmtInt(b.n)} students, average {fmtPts(
							b.mean / (row.kind === 's11' ? 5 : 1)
						)} out of {row.kind === 's11' ? 100 : 300}"
						onmouseenter={() => enterBead(b, row, bx, p.y)}
						onmouseleave={leave}
						onfocus={() => enterBead(b, row, bx, p.y)}
						onblur={leave}
						onclick={() => (pinned = pinned === b.stratum ? null : b.stratum)}
						onkeydown={(e) =>
							(e.key === 'Enter' || e.key === ' ') &&
							(pinned = pinned === b.stratum ? null : b.stratum)}
					>
						<circle
							r={Math.max(3, r(b.n))}
							class:hollow={!b.trusted}
							style:--c="var(--s{b.stratum})"
						/>
						{#if r(b.n) >= 9}
							<text class="blabel" y={4} text-anchor="middle">{b.stratum}</text>
						{/if}
					</g>
				{/each}
			{/each}
		</svg>

		{#if tip}
			<div class="tip" style:left="{tip.px}px" style:top="{tip.py}px">
				<strong>Stratum {tip.b.stratum} · {tip.row.label}</strong>
				<span>{fmtInt(tip.b.n)} students{tip.b.trusted ? '' : ' (too few to trust)'}</span>
				<span
					>Average {tip.row.kind === 's11' ? 'SABER 11 mean' : 'SABER PRO'}: {displayPoints(tip.b.mean,tip.row.kind)} /{tip.row.kind==='s11'?100:300} ({tip
						.b.z > 0
						? '+'
						: ''}{fmtZ(tip.b.z)} SD)</span
				>
			</div>
		{/if}
	</div>
</div>

<style>
	.short-caption{display:none}.pin-note{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:.7rem;color:var(--text-2);border-left:3px solid var(--accent);padding:6px 9px;background:var(--surface-2)}.pin-note button{font-size:.7rem;white-space:nowrap;padding:3px 6px}

	.scale-note{font-size:.72rem;line-height:1.5;color:var(--text-2);margin:0}
	.strings {
		display: grid;
		gap: 12px;
	}
	.steps {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.steps button {
		font: inherit;
		font-size: 0.88rem;
		color: var(--text-2);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 999px;
		padding: 5px 12px 5px 6px;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		cursor: pointer;
	}
	.steps button.play {
		padding: 5px 0;
		width: 34px;
		justify-content: center;
		font-size: 0.7rem;
		color: var(--accent);
		border-color: var(--accent);
	}
	.steps button.on {
		color: var(--text);
		border-color: var(--text);
	}
	.num {
		display: inline-grid;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: var(--surface-2);
		font-size: 0.78rem;
		font-weight: 600;
	}
	.on .num {
		background: var(--text);
		color: var(--surface);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		font-size: 0.8rem;
		color: var(--text-2);
	}
	.lab {
		color: var(--text-3);
	}
	.sw {
		font: inherit;
		color: inherit;
		background: none;
		border: 1px solid transparent;
		border-radius: 6px;
		padding: 2px 6px;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		cursor: pointer;
		transition: opacity 120ms;
	}
	.sw[aria-pressed='true'] {
		border-color: var(--border);
	}
	.sw.dim {
		opacity: 0.35;
	}
	.dot {
		width: 11px;
		height: 11px;
		border-radius: 50%;
		display: inline-block;
	}
	.dot.hollow {
		border: 1.5px solid var(--text-3);
		margin-right: 5px;
		vertical-align: -1px;
	}
	.hollow-key {
		margin-left: 6px;
	}
	.wrap {
		position: relative;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		font-family: var(--font);
		overflow: visible;
	}
	.axis line {
		stroke: var(--border);
		stroke-width: 1;
		stroke-dasharray: 2 4;
	}
	.axis line.zero {
		stroke: var(--text-3);
		stroke-dasharray: none;
	}
	.axis text {
		font-size: 11px;
		fill: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.axis .title {
		font-size: 12px;
		fill: var(--text-2);
	}
	.row,
	.bead {
		transition:
			transform 700ms cubic-bezier(0.3, 0.7, 0.2, 1),
			opacity 400ms;
	}
	.row.hidden,
	.bead.hidden {
		opacity: 0;
		pointer-events: none;
	}
	.row.faint,
	.bead.faint {
		opacity: 0.35;
	}
	.bead.dim {
		opacity: 0.15;
	}
	/* hidden wins over faint and dim */
	.row.hidden,
	.bead.hidden,
	.bead.hidden.dim {
		opacity: 0;
	}
	.rlabel {
		font-size: 13px;
		font-weight: 600;
		fill: var(--text);
	}
	.rsub {
		font-size: 11px;
		fill: var(--text-3);
	}
	.string {
		stroke: var(--text-2);
		stroke-width: 2;
		stroke-linecap: round;
	}
	.gap {
		font-size: 14px;
		font-weight: 600;
		fill: var(--text);
		font-variant-numeric: tabular-nums;
	}
	.gap-sub {
		font-size: 11px;
		fill: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
	.bead {
		cursor: pointer;
		outline: none;
	}
	.bead circle {
		fill: var(--c);
		stroke: var(--surface);
		stroke-width: 2;
	}
	.bead circle.hollow {
		fill: var(--surface);
		stroke: var(--c);
		stroke-width: 2;
	}
	.bead:hover circle,
	.bead:focus-visible circle {
		stroke: var(--text);
	}
	.blabel {
		font-size: 11px;
		font-weight: 600;
		fill: var(--text);
		stroke: var(--surface);
		stroke-width: 3;
		paint-order: stroke;
		pointer-events: none;
	}
	.tip {
		position: absolute;
		transform: translate(-50%, calc(-100% - 22px));
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 7px 9px;
		font-size: 0.78rem;
		display: grid;
		gap: 1px;
		pointer-events: none;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.12);
		white-space: nowrap;
		z-index: 2;
	}
	@media (prefers-reduced-motion: reduce) {
		.row,
		.bead {
			transition: none;
		}
	}
	@media(max-width:800px){.strings{gap:8px}.steps{order:0;flex-wrap:nowrap}.steps button{flex:1;min-width:0;justify-content:center;font-size:.7rem;gap:5px;padding:5px}.steps button.play{flex:0 0 30px}.num{width:18px;height:18px;font-size:.66rem}.full-caption{display:none}.short-caption{display:inline}.legend{order:1;font-size:.68rem;gap:3px 5px}.sw{padding:2px 4px;gap:3px}.wrap{order:3}.pin-note{order:2}.scale-note{order:4;font-size:.68rem}}
</style>
