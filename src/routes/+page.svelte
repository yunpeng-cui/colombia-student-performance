<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import MobilityView from '#lib/components/MobilityView.svelte';
	import StrataStrings from '#lib/components/StrataStrings.svelte';
	import Placeholder from '#lib/components/Placeholder.svelte';
	import { beadRows, fmtZ, fmtPts } from '#lib/strata.js';
	import { fmtPct, fmtInt } from '#lib/transitions.js';

	/** @type {any[]} */
	let students = $state([]);
	let loading = $state(true);

	onMount(async () => {
		students = await d3.csv('/data/students.csv', d3.autoType);
		loading = false;
	});

	// ---------- numbers quoted in the text, computed from the same data the charts use ----------
	let stats = $derived.by(() => {
		if (!students.length) return null;
		const n = students.length;
		const share = (/** @type {any[]} */ rows, /** @type {(d:any)=>boolean} */ f) => rows.filter(f).length / rows.length;
		const q1 = students.filter((d) => d.q11 === 1);
		const q4 = students.filter((d) => d.q11 === 4);
		const s1 = students.filter((d) => d.stratum === 1);
		const s6 = students.filter((d) => d.stratum === 6);
		const rows = beadRows(students);
		const within = rows.filter((r) => r.key.startsWith('q'));
		return {
			n,
			unis: new Set(students.map((d) => d.uni)).size,
			r: pearson(students),
			q1toQ4: share(q1, (d) => d.qpro === 4),
			q4stay: share(q4, (d) => d.qpro === 4),
			s1inQ1: share(s1, (d) => d.q11 === 1),
			s6inQ1: share(s6, (d) => d.q11 === 1),
			s1inQ4: share(s1, (d) => d.q11 === 4),
			s6inQ4: share(s6, (d) => d.q11 === 4),
			entry: rows[0],
			exit: rows[1],
			withinMin: d3.min(within, (r) => r.gapPts) ?? 0,
			withinMax: d3.max(within, (r) => r.gapPts) ?? 0
		};
	});

	/** Pearson correlation of SABER 11 total and SABER PRO @param {any[]} rows */
	function pearson(rows) {
		const mx = d3.mean(rows, (d) => d.s11) ?? 0;
		const my = d3.mean(rows, (d) => d.pro) ?? 0;
		let sxy = 0, sxx = 0, syy = 0;
		for (const d of rows) {
			sxy += (d.s11 - mx) * (d.pro - my);
			sxx += (d.s11 - mx) ** 2;
			syy += (d.pro - my) ** 2;
		}
		return sxy / Math.sqrt(sxx * syy);
	}

	const fmtR = d3.format('.2f');
	const fmtPct1 = d3.format('.1%');

	// step of the strata view, bound so the text beside it can follow
	let step = $state(0);

	const NAV = [
		['setting', 'Two exams'],
		['mobility', 'Where they finish'],
		['strata', 'The gap'],
		['deeper', 'Where it still grows'],
		['act', 'What to do'],
		['about', 'About']
	];
</script>

<svelte:head>
	<title>Before the First Lecture · SABER 11 to SABER PRO</title>
	<meta name="description" content="How much of an engineering student's exit exam result is already set by the end of high school? A data story for program directors." />
</svelte:head>

<nav class="topnav" aria-label="Sections">
	<a class="home" href="#top">Before the First Lecture</a>
	<div class="links">
		{#each NAV as [id, label] (id)}
			<a href="#{id}">{label}</a>
		{/each}
	</div>
</nav>

<main id="top">
	<!-- ===================== HERO ===================== -->
	<header class="hero">
		<p class="eyebrow">A data story for engineering program directors</p>
		<h1>Before the First Lecture</h1>
		<p class="lede">
			Students from richer families finish engineering school with higher exam scores. Our data
			says most of that gap was already there on the day they enrolled.
		</p>
		<p class="byline">Yunpeng Cui &amp; Zhuoying Li · CS1710 Fall 2026</p>
	</header>

	{#if loading}
		<p class="loading">Loading 12,411 students…</p>
	{/if}
		<!-- ===================== 1. SETTING / HOOK ===================== -->
		<section id="setting" class="prose">
			{#if stats}
			<p class="act">1 · Setting</p>
			<h2>Two exams, about five years apart</h2>
			<p>
				Every engineering student in Colombia takes two national exams. SABER 11 comes at the end of
				high school. SABER PRO comes in the final year of university, and programs are judged on it.
			</p>
			<p>
				We followed the same {fmtInt(stats.n)} students through both. So here is the question for
				anyone who runs a program: <strong>how much of a graduate's result could you have predicted on
				their first day?</strong>
			</p>
			<div class="kpis">
				<div><span class="big">{fmtInt(stats.n)}</span><span>engineering students</span></div>
				<div><span class="big">{stats.unis}</span><span>universities</span></div>
				<div><span class="big">r = {fmtR(stats.r)}</span><span>SABER 11 vs SABER PRO</span></div>
			</div>
			{/if}
		</section>

		<!-- ===================== 2. RISING INSIGHT: MOBILITY ===================== -->
		<section id="mobility">
			{#if stats}
			<div class="prose">
				<p class="act">2 · Rising insight</p>
				<h2>Where students start is mostly where they finish</h2>
				<p>
					We split the cohort into quarters on each exam. Most students land in the same quarter both
					times. Only <strong>{fmtPct1(stats.q1toQ4)}</strong> of the bottom quarter on SABER 11 reach
					the top quarter on SABER PRO, while <strong>{fmtPct(stats.q4stay)}</strong> of the top quarter
					stay there.
				</p>
				<p class="how">
					Hover any cell or ribbon to light up the same students in both views. Use the filters to
					check a group that looks like your own program.
				</p>
			</div>
			<div class="vis">
				<MobilityView {students} />
			</div>
			{/if}
		</section>

		<!-- ===================== 3. AHA: STRATA STRINGS ===================== -->
		<section id="strata">
			{#if stats}
			<div class="prose">
				<p class="act">3 · The aha moment</p>
				<h2>Same start, nearly the same finish</h2>
				<p>
					Colombia sorts homes into six housing strata, from 1 (poorest areas) to 6 (richest). Each
					bead below is one stratum, placed at its average score. The string between the lowest and
					highest bead is the gap.
				</p>
			</div>

			<div class="split">
				<div class="steptext" aria-live="polite">
					{#if step === 0}
						<h3>The gap is there at entry</h3>
						<p>
							On SABER 11, stratum 6 students score {fmtZ(stats.entry.gapZ)} standard deviations above
							stratum 1. {fmtPct(stats.s1inQ1)} of stratum 1 students start in the bottom quarter.
							Only {fmtPct(stats.s6inQ1)} of stratum 6 students do.
						</p>
					{:else if step === 1}
						<h3>It is still there at exit</h3>
						<p>
							Five years later the SABER PRO gap is {fmtZ(stats.exit.gapZ)} standard deviations, about
							{fmtPts(stats.exit.gapPts)} points. Looking only at this row, you might blame the
							universities.
						</p>
					{:else}
						<h3>Now compare students who started level</h3>
						<p>
							Split each bead by where students started on SABER 11. Inside each starting quarter, the
							strata end up only {fmtPts(stats.withinMin)} to {fmtPts(stats.withinMax)} points apart.
							Most of the {fmtPts(stats.exit.gapPts)} point gap was formed before university.
						</p>
					{/if}
					<div class="stepnav">
						<button type="button" disabled={step === 0} onclick={() => (step -= 1)}>← Back</button>
						<button type="button" disabled={step === 2} onclick={() => (step += 1)}>Next →</button>
					</div>
				</div>
				<div class="vis">
					<StrataStrings {students} bind:step />
				</div>
			</div>
			{/if}
		</section>

		<!-- ===================== 4. DEEPER INSIGHTS (drafts) ===================== -->
		<section id="deeper">
			<div class="prose">
				<p class="act">4 · Deeper insights</p>
				<h2>But not every gap is closed, and not every university is the same</h2>
				<p>
					Two caveats keep the story honest. The averages above hide subjects where the gap is much
					wider, and universities with the same intake still end up apart. Both views are drafts.
				</p>
			</div>
			<div class="drafts">
				<Placeholder
					title="English is where the gap stays widest"
					question="Which subject carries the largest stratum gap, and does it shrink between the two exams?"
					img="/drafts/draft-a-module-shift.png"
				/>
				<Placeholder
					title="Same intake, different results"
					question="Which universities do better than their intake predicts?"
					img="/drafts/draft-b-value-added.png"
				/>
			</div>
		</section>

		<!-- ===================== 5. CALL TO ACTION ===================== -->
		<section id="act">
			<div class="prose">
				<p class="act">5 · What to do</p>
				<h2>Act at admission, not at graduation</h2>
				<p>If most of the gap arrives with the students, the first semester is where it can be worked on.</p>
				<ol class="actions">
					<li>
						<strong>Read SABER 11 at admission.</strong> It is already in your records and it flags who
						will need help long before SABER PRO does.
					</li>
					<li>
						<strong>Offer bridge courses early,</strong> starting with the subjects where the gap is widest
						(English first).
					</li>
					<li>
						<strong>Judge programs on value added,</strong> not raw SABER PRO averages. A raw ranking mostly
						rewards the intake.
					</li>
				</ol>
			</div>
			<div class="drafts one">
				<Placeholder
					title="Your incoming class"
					question="Pick a university and program: who arrives in the bottom quarter, and how did similar students finish?"
					img="/drafts/draft-c-incoming-class.png"
				/>
			</div>
		</section>

		<!-- ===================== ABOUT ===================== -->
		<section id="about" class="prose about">
			<h2>About the data</h2>
			<p>
				Delahoz-Dominguez, E., Zuluaga, R., and Fontalvo-Herrera, T. (2020). Dataset of academic
				performance evolution for engineering students. <em>Data in Brief</em>, 30, 105537.
				<a href="https://data.mendeley.com/datasets/83tcx8psxv/1">Mendeley Data</a>.
			</p>
			<p>
				One row per student, linked across both exams. SABER 11 total is the sum of five subjects.
				Quartiles are computed inside this cohort, not against the national reference. Strata groups
				with fewer than 50 students are shown hollow and left out of the gap. The 14 students with
				no stratum are left out of the strata view.
			</p>
			<p>
				Earlier prototypes: <a href="/prototype-1">quartile mobility with filters</a> ·
				<a href="/prototype-2">two groups compared</a>
			</p>
			<p class="byline">Yunpeng Cui &amp; Zhuoying Li · Harvard CS1710, Fall 2026</p>
		</section>
</main>

<style>
	.topnav {
		position: sticky;
		top: 0;
		z-index: 10;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 10px 16px;
		background: color-mix(in oklab, var(--surface) 92%, transparent);
		backdrop-filter: blur(6px);
		border-bottom: 1px solid var(--border);
		font-size: 0.85rem;
	}
	.topnav a {
		color: var(--text-2);
		text-decoration: none;
	}
	.topnav a:hover {
		color: var(--text);
	}
	.home {
		font-weight: 600;
		color: var(--text) !important;
	}
	.links {
		display: flex;
		gap: 14px;
		overflow-x: auto;
	}
	@media (max-width: 720px) {
		.links {
			display: none;
		}
	}
	main {
		max-width: 1080px;
		margin: 0 auto;
		padding: 0 16px 80px;
	}
	section {
		padding: 56px 0 24px;
		border-top: 1px solid var(--border);
		scroll-margin-top: 48px;
		display: grid;
		gap: 24px;
	}
	.prose {
		max-width: 680px;
	}
	.prose p {
		margin: 0 0 12px;
	}
	.hero {
		padding: 72px 0 56px;
		max-width: 760px;
	}
	.eyebrow,
	.act {
		margin: 0;
		font-size: 0.8rem;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--text-3);
	}
	h1 {
		margin: 8px 0 12px;
		font-size: clamp(2.2rem, 6vw, 3.6rem);
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
	h2 {
		margin: 4px 0 12px;
		font-size: clamp(1.4rem, 3vw, 1.9rem);
		line-height: 1.2;
	}
	h3 {
		margin: 0 0 8px;
		font-size: 1.1rem;
	}
	.lede {
		font-size: 1.2rem;
		color: var(--text-2);
		margin: 0 0 16px;
	}
	.byline {
		font-size: 0.85rem;
		color: var(--text-3);
	}
	.how {
		font-size: 0.9rem;
		color: var(--text-2);
	}
	.kpis {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 40px;
		margin-top: 20px;
	}
	.kpis div {
		display: grid;
	}
	.kpis .big {
		font-size: 1.9rem;
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}
	.kpis span:not(.big) {
		font-size: 0.85rem;
		color: var(--text-3);
	}
	.split {
		display: grid;
		grid-template-columns: minmax(220px, 300px) minmax(0, 1fr);
		gap: 32px;
		align-items: start;
	}
	.steptext {
		position: sticky;
		top: 72px;
		padding: 16px;
		border-radius: 12px;
		background: var(--surface-2);
	}
	.steptext p {
		margin: 0;
		color: var(--text-2);
	}
	.stepnav {
		display: flex;
		gap: 8px;
		margin-top: 16px;
	}
	.stepnav button {
		font: inherit;
		font-size: 0.85rem;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 5px 10px;
		cursor: pointer;
	}
	.stepnav button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	@media (max-width: 860px) {
		.split {
			grid-template-columns: 1fr;
		}
		.steptext {
			position: static;
		}
	}
	.drafts {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px;
	}
	.drafts.one {
		grid-template-columns: minmax(0, 720px);
	}
	@media (max-width: 760px) {
		.drafts {
			grid-template-columns: 1fr;
		}
	}
	.actions {
		padding-left: 20px;
		display: grid;
		gap: 10px;
	}
	.about {
		font-size: 0.9rem;
		color: var(--text-2);
	}
	.loading {
		color: var(--text-3);
	}
</style>
