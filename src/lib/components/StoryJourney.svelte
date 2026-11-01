<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';
	import { regression, movementColor, percent, decimal } from '#lib/cohort-math.js';
	import { preferences } from '#lib/preferences.svelte.js';
	import ChartSettings from './ChartSettings.svelte';
	let { students, onexplore = () => {} } = $props();
	let stage = $state(0),
		root;
	const chapters = ['Setting', 'Rising insight', 'The aha moment', 'Same start', 'Action'];
	const captions = [
		'Two exams. The same students.',
		'Different paths through four quartiles.',
		'The gap is visible at graduation.',
		'Compare students who started together.',
		'Support can start on the first day.'
	];
	const width = 680,
		height = 490;
	const sx = d3.scaleLinear().domain([20, 100]).range([76, 636]);
	const px = d3.scaleLinear().domain([60, 260]).range([76, 636]);
	const sy = d3.scaleLinear().domain([60, 260]).range([414, 48]);
	let fit = $derived(regression(students));
	let sample = $derived(students.filter((_, i) => i % 16 === 0));
	let q1 = $derived(students.filter((d) => d.q11 === 1));
	let q4 = $derived(students.filter((d) => d.q11 === 4));
	let strata = $derived(
		[1, 2, 3, 4, 5, 6].map((s) => ({
			s,
			pro: d3.mean(
				students.filter((d) => d.stratum === s),
				(d) => d.pro
			)
		}))
	);
	let qgroups = $derived(
		[1, 2, 3, 4].map((q) => ({
			q,
			lo: d3.mean(
				students.filter((d) => d.q11 === q && d.stratum === 1),
				(d) => d.pro
			),
			hi: d3.mean(
				students.filter((d) => d.q11 === q && d.stratum === 6),
				(d) => d.pro
			)
		}))
	);
	let q1share = $derived(q1.length ? q1.filter((d) => d.qpro === 4).length / q1.length : 0);
	let q4stay = $derived(q4.length ? q4.filter((d) => d.qpro === 4).length / q4.length : 0);
	const jitter = (id, salt = 1) => ((id * 37 * salt) % 997) / 997 - 0.5;
	function pos(d) {
		if (stage === 1)
			return [
				157 + (d.qpro - 1) * 131 + jitter(d.id) * 92,
				106 + (d.q11 - 1) * 88 + jitter(d.id, 3) * 55
			];
		if (stage === 2) return [px(d.pro), 82 + ((d.stratum ?? 3) - 1) * 58 + jitter(d.id, 3) * 26];
		if (stage === 3) return [px(d.pro), 106 + (d.q11 - 1) * 88 + jitter(d.id, 3) * 45];
		return [sx(d.s11 / 5), sy(d.pro)];
	}
	function color(d) {
		return stage === 1
			? movementColor(d.q11, d.qpro)
			: stage === 2 || stage === 3
				? `var(--s${d.stratum ?? 3})`
				: stage === 4
					? d.q11 === 1
						? 'var(--accent)'
						: 'var(--same)'
					: 'var(--accent)';
	}
	function activate(i) {
		stage = i;
		root
			.querySelector(`[data-chapter="${i}"]`)
			?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}
	onMount(() => {
		const blocks = [...root.querySelectorAll('[data-chapter]')];
		let frame = 0;
		const update = () => {
			frame = 0;
			const target = window.innerHeight * 0.53;
			let nearest = 0,
				dist = Infinity;
			blocks.forEach((b, i) => {
				const r = b.getBoundingClientRect();
				const dd = Math.abs(r.top + r.height / 2 - target);
				if (dd < dist) {
					dist = dd;
					nearest = i;
				}
			});
			stage = nearest;
		};
		const scroll = () => {
			if (!frame) frame = requestAnimationFrame(update);
		};
		window.addEventListener('scroll', scroll, { passive: true });
		window.addEventListener('resize', scroll);
		update();
		return () => {
			window.removeEventListener('scroll', scroll);
			window.removeEventListener('resize', scroll);
			cancelAnimationFrame(frame);
		};
	});
</script>

<div class="journey" bind:this={root}>
	<div class="narrative">
		<article data-chapter="0" class:current={stage === 0} id="setting">
			<p class="eyebrow">01 / Setting</p>
			<h2>How much is already there on day one?</h2>
			<p>
				SABER 11 marks the end of high school. SABER PRO comes near the end of university. We
				followed the same <strong>12,411 engineering students</strong> through both.
			</p>
			<p>
				Each dot is one student. The rising cloud says something striking: students who arrive with
				higher scores usually leave with higher scores, too.
			</p>
			<div class="pull">
				<span>r = {fit.r?.toFixed(2)}</span><small>A strong association across the two exams.</small
				>
			</div>
			<p class="scroll-cue">Scroll to follow their paths ↓</p>
		</article>
		<article data-chapter="1" class:current={stage === 1} id="rising">
			<p class="eyebrow">02 / Rising insight</p>
			<h2>Most students stay close to where they started.</h2>
			<p>
				Now arrange those same dots into quartiles. <strong
					>Q1 is the bottom quarter; Q4 is the top.</strong
				> Rows show where students started; columns show where they finished.
			</p>
			<p>
				The diagonal is crowded. Just <strong>{percent(q1share)}</strong> of Q1 students reach Q4,
				while <strong>{percent(q4stay)}</strong> of Q4 students stay there.
			</p>
			<p class="aside">
				Colors follow the move: {preferences.colorblind ? 'blue' : 'green'} for a higher quartile, orange
				for a lower one. Darker means a larger jump.
			</p>
		</article>
		<article data-chapter="2" class:current={stage === 2} id="aha">
			<p class="eyebrow">03 / The aha moment</p>
			<h2>The graduation gap has an earlier history.</h2>
			<p>
				Colombia groups housing into six strata. Stratum 1 represents the lowest socioeconomic
				areas; stratum 6 the highest.
			</p>
			<p>
				At graduation, the higher strata tend to sit further right. It is tempting to read this as a
				university story. But these groups also entered with different scores.
			</p>
			<p class="aside">
				These are housing strata, not direct measurements of a student's household income.
			</p>
		</article>
		<article data-chapter="3" class:current={stage === 3} id="same-start">
			<p class="eyebrow">04 / Compare the same start</p>
			<h2>The gap narrows when the starting line is shared.</h2>
			<p>
				Regroup the dots by their <strong>starting quartile</strong>. Within each row, the six
				strata overlap much more.
			</p>
			<p>
				Starting performance explains a substantial part of the overall pattern. This comparison
				does not establish why the differences arose, or isolate a university's causal effect.
			</p>
			<p class="aside">
				The small lines join the average exit scores for strata 1 and 6 within each starting
				quartile.
			</p>
		</article>
		<article data-chapter="4" class:current={stage === 4} id="action">
			<p class="eyebrow">05 / Action</p>
			<h2>Act at admission, not at graduation.</h2>
			<p>
				The highlighted students arrived in Q1. Their starting scores were available years before
				their university exit exam.
			</p>
			<ol>
				<li>Use entry scores to offer support early.</li>
				<li>Look at subject gaps to target bridge courses.</li>
				<li>Compare universities with their intake in view.</li>
			</ol>
			<button class="primary" onclick={onexplore}>Explore a university or student →</button>
		</article>
	</div>
	<div class="stage-column">
		<div class="stage panel" data-stage={stage}>
			<div class="panel-head">
				<div>
					<p class="eyebrow">{chapters[stage]}</p>
					<h3>{captions[stage]}</h3>
				</div>
				<ChartSettings />
			</div>
			<svg viewBox="0 0 {width} {height}" role="img" aria-label={captions[stage]}>
				<g
					class="axes"
					class:visible={stage === 0 || stage === 4}
					aria-hidden={stage !== 0 && stage !== 4}
				>
					{#each [80, 120, 160, 200, 240] as t}<line x1="76" x2="636" y1={sy(t)} y2={sy(t)} /><text
							x="62"
							y={sy(t) + 4}
							text-anchor="end">{t}</text
						>{/each}
					{#each [20, 40, 60, 80, 100] as t}<text x={sx(t)} y="441" text-anchor="middle">{t}</text
						>{/each}
					<text x="356" y="476" text-anchor="middle"
						>SABER 11 · average of five subjects (0–100)</text
					>
					<text transform="translate(22,250) rotate(-90)" text-anchor="middle"
						>SABER PRO · global score (0–300)</text
					>
					<line
						class="trend"
						x1={sx(25)}
						y1={sy(fit.predict(125))}
						x2={sx(90)}
						y2={sy(fit.predict(450))}
					/>
				</g>
				<g class="axes" class:visible={stage === 1} aria-hidden={stage !== 1}>
					{#each [1, 2, 3, 4] as q}<text x={157 + (q - 1) * 131} y="50" text-anchor="middle"
							>Q{q}</text
						><text x="68" y={110 + (q - 1) * 88} text-anchor="end">Q{q}</text><line
							x1="102"
							x2="626"
							y1={150 + (q - 1) * 88}
							y2={150 + (q - 1) * 88}
						/>{/each}
					<text x="350" y="24" text-anchor="middle">FINISH · SABER PRO</text><text
						transform="translate(22,250) rotate(-90)"
						text-anchor="middle">START · SABER 11</text
					>
					<text x="350" y="473" text-anchor="middle">Q1 = bottom quarter · Q4 = top quarter</text>
				</g>
				<g
					class="axes"
					class:visible={stage === 2 || stage === 3}
					aria-hidden={stage !== 2 && stage !== 3}
				>
					{#each [80, 120, 160, 200, 240] as t}<text x={px(t)} y="440" text-anchor="middle"
							>{t}</text
						>{/each}
					<text x="350" y="476" text-anchor="middle">SABER PRO · global score (0–300)</text>
					{#if stage === 2}{#each strata as s}<text x="65" y={86 + (s.s - 1) * 58} text-anchor="end"
								>Str. {s.s}</text
							>{/each}{:else}{#each [1, 2, 3, 4] as q}<text
								x="65"
								y={110 + (q - 1) * 88}
								text-anchor="end">Q{q}</text
							>{/each}{/if}
				</g>
				<g class="students"
					>{#each sample as d (d.id)}{@const p = pos(d)}<circle
							class="student"
							style:transform="translate({p[0]}px,{p[1]}px)"
							r={stage === 4 && d.q11 === 1 ? 3.6 : 2.7}
							fill={color(d)}
							opacity={stage === 4 && d.q11 !== 1 ? 0.13 : 0.65}
							><title>{d.s11 / 5} at entry → {d.pro} at exit · Q{d.q11} → Q{d.qpro}</title></circle
						>{/each}</g
				>
				{#if stage === 2}{#each strata as s}{#if Number.isFinite(s.pro)}<line
								class="mean"
								x1={px(s.pro)}
								x2={px(s.pro)}
								y1={66 + (s.s - 1) * 58}
								y2={98 + (s.s - 1) * 58}
							/>{/if}{/each}{/if}
				{#if stage === 3}{#each qgroups as g}{#if Number.isFinite(g.lo) && Number.isFinite(g.hi)}<line
								class="mean"
								x1={px(g.lo)}
								x2={px(g.hi)}
								y1={106 + (g.q - 1) * 88}
								y2={106 + (g.q - 1) * 88}
							/><circle
								cx={px(g.lo)}
								cy={106 + (g.q - 1) * 88}
								r="5"
								fill="var(--s1)"
								stroke="var(--text)"
							/><circle
								cx={px(g.hi)}
								cy={106 + (g.q - 1) * 88}
								r="5"
								fill="var(--s6)"
								stroke="var(--text)"
							/>{/if}{/each}{/if}
			</svg>
			<div class="stage-footer">
				<span>{sample.length} students shown · statistics use all 12,411</span><span
					>{stage + 1} / 5</span
				>
			</div>
			<div class="chapter-dots" aria-label="Story chapters">
				{#each chapters as label, i}<button
						aria-label="Go to {label}"
						aria-current={stage === i ? 'step' : undefined}
						class:active={stage === i}
						onclick={() => activate(i)}><span></span></button
					>{/each}
			</div>
		</div>
	</div>
</div>

<style>
	.journey {
		display: grid;
		grid-template-columns: minmax(250px, 0.75fr) minmax(0, 1.4fr);
		gap: clamp(32px, 5vw, 88px);
		position: relative;
	}
	.narrative article {
		min-height: 86vh;
		display: flex;
		flex-direction: column;
		justify-content: center;
		opacity: 0.42;
		transition: opacity 0.5s;
		padding: 65px 0;
		scroll-margin-top: 100px;
	}
	.narrative article.current {
		opacity: 1;
	}
	.narrative h2 {
		font-family: Georgia, serif;
		font-weight: 400;
		font-size: clamp(1.8rem, 3.1vw, 2.8rem);
		line-height: 1.14;
		letter-spacing: -0.025em;
		margin: 14px 0 20px;
	}
	.narrative p,
	.narrative li {
		font-size: 0.98rem;
		line-height: 1.8;
		color: var(--text-2);
	}
	.narrative strong {
		color: var(--text);
	}
	.narrative .aside {
		font-size: 0.8rem;
		color: var(--text-3);
	}
	.pull {
		padding: 15px 0 15px 20px;
		border-left: 2px solid var(--accent);
		display: grid;
		gap: 6px;
	}
	.pull span {
		font-family: Georgia, serif;
		font-size: 1.7rem;
		color: var(--accent);
	}
	small {
		font-size: 0.78rem;
		color: var(--text-2);
	}
	.scroll-cue {
		font-size: 0.75rem !important;
		color: var(--accent) !important;
	}
	.stage-column {
		min-width: 0;
	}
	.stage {
		position: sticky;
		top: 106px;
		margin-top: 80px;
		background: var(--surface);
		box-shadow: 0 20px 65px #23495b07;
	}
	.stage .eyebrow {
		margin: 0 0 6px;
	}
	.stage h3 {
		font-size: 0.97rem;
		min-height: 36px;
		font-weight: 500;
	}
	.stage svg {
		width: 100%;
		display: block;
		overflow: visible;
	}
	.stage-footer {
		display: flex;
		justify-content: space-between;
		gap: 14px;
		font-size: 0.65rem;
		color: var(--text-3);
	}
	.axes {
		opacity: 0;
		transition: opacity 0.65s;
	}
	.axes.visible {
		opacity: 1;
	}
	.axes text {
		font-size: 11px;
		fill: var(--text-2);
	}
	.axes line {
		stroke: var(--border);
		stroke-width: 0.8;
	}
	.axes .trend {
		stroke: var(--accent);
		stroke-dasharray: 5 5;
		opacity: 0.6;
	}
	.student {
		transition:
			transform 1.1s cubic-bezier(0.22, 0.68, 0.23, 1),
			fill 0.8s,
			opacity 0.7s,
			r 0.7s;
	}
	.mean {
		stroke: var(--text);
		stroke-width: 2;
	}
	.chapter-dots {
		display: flex;
		justify-content: center;
		gap: 4px;
		margin: 12px 0 -10px;
	}
	.chapter-dots button {
		padding: 8px;
		border: 0;
		background: transparent;
	}
	.chapter-dots span {
		display: block;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--border);
	}
	.chapter-dots .active span {
		background: var(--accent);
		width: 20px;
		border-radius: 9px;
	}
	.narrative ol {
		padding-left: 20px;
		margin: 0 0 20px;
	}
	.narrative button {
		align-self: start;
	}
	@media (max-width: 800px) {
		.journey {
			display: flex;
			flex-direction: column;
			gap: 0;
		}
		.stage-column {
			display: contents;
		}
		.stage {
			order: -1;
			top: 83px;
			z-index: 3;
			margin: 0;
			position: sticky;
			padding: 14px;
			box-shadow: 0 12px 35px #12243312;
		}
		.stage svg {
			max-height: 38vh;
		}
		.stage h3 {
			min-height: 0;
			font-size: 0.85rem;
		}
		.stage .panel-head {
			margin-bottom: 0;
		}
		.stage-footer {
			font-size: 0.58rem;
		}
		.narrative article {
			min-height: 65vh;
			padding: 50px 8px;
			opacity: 0.45;
		}
		.narrative h2 {
			font-size: 2rem;
		}
		.narrative article.current {
			opacity: 1;
		}
		.narrative p {
			font-size: 0.93rem;
		}
		.chapter-dots {
			margin: 0;
		}
		.stage .eyebrow {
			font-size: 0.57rem;
		}
	}
</style>
