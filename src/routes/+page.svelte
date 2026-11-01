<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import StoryJourney from '#lib/components/StoryJourney.svelte';
	import OriginalStory from '#lib/story2/OriginalStory.svelte';
	import Explorer from '#lib/components/Explorer.svelte';
	import MobilityView from '#lib/components/MobilityView.svelte';
	import StrataStrings from '#lib/components/StrataStrings.svelte';
	import SubjectGaps from '#lib/components/SubjectGaps.svelte';
	import UniversityView from '#lib/components/UniversityView.svelte';
	import ChartSettings from '#lib/components/ChartSettings.svelte';
	import { regression, integer } from '#lib/cohort-math.js';
	let explorer = $state();
	let students = $state([]),
		universities = $state([]),
		tab = $state('story'),
		loading = $state(true),
		error = $state('');
	let r = $derived(regression(students).r);
	let thumbnail = $derived(students.filter((_, i) => i % 83 === 0));
	async function load() {
		loading = true;
		error = '';
		try {
			const [s, u] = await Promise.all([
				d3.csv('/data/students.csv', d3.autoType),
				d3.csv('/data/universities.csv', d3.autoType)
			]);
			students = s.map((d, id) => ({ ...d, id }));
			universities = u;
		} catch (e) {
			error = 'The student data could not be loaded. Please retry.';
		} finally {
			loading = false;
		}
	}
	onMount(() => {
		if (location.hash.startsWith('#story2')) tab = 'story2';
		else if (['#story', '#explore'].includes(location.hash)) tab = location.hash.slice(1);
		load();
		const hash = () => {
			if (location.hash.startsWith('#story2')) tab = 'story2';
			else if (['#story', '#explore'].includes(location.hash)) tab = location.hash.slice(1);
		};
		window.addEventListener('hashchange', hash);
		return () => window.removeEventListener('hashchange', hash);
	});
	function choose(value) {
		tab = value;
		void goto(`#${value}`, { shallow: true, replace: true, reset: false });
		window.scrollTo({ top: 0, behavior: 'instant' });
	}
	function tabKeys(e) {
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			const tabs = ['story', 'story2', 'explore'];
			const direction = e.key === 'ArrowRight' ? 1 : -1;
			choose(tabs[(tabs.indexOf(tab) + direction + tabs.length) % tabs.length]);
			e.currentTarget.parentElement.querySelector('[aria-selected="true"]')?.focus();
		}
	}
</script>

<svelte:head
	><title>Before the First Lecture · SABER 11 to SABER PRO</title><meta
		name="description"
		content="Follow 12,411 Colombian engineering students from high school to university. Read the story, then explore the students, universities, and subject gaps."
	/></svelte:head
>
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header">
	<a
		class="wordmark"
		href="#story"
		onclick={(e) => {
			e.preventDefault();
			choose('story');
		}}
		><span class="brand-icon" aria-hidden="true">↗</span><span
			>Before the<br /><b>First Lecture</b></span
		></a
	>
	<div class="mode-tabs" role="tablist" aria-label="Site modes">
		<button
			role="tab"
			id="story-tab"
			aria-controls="story-panel"
			aria-selected={tab === 'story'}
			tabindex={tab === 'story' ? 0 : -1}
			onclick={() => choose('story')}
			onkeydown={tabKeys}><span class="tab-number">01</span> The story</button
		><button
			role="tab"
			id="story2-tab"
			aria-controls="story2-panel"
			aria-selected={tab === 'story2'}
			tabindex={tab === 'story2' ? 0 : -1}
			onclick={() => choose('story2')}
			onkeydown={tabKeys}><span class="tab-number">02</span> story2</button
		><button
			role="tab"
			id="explore-tab"
			aria-controls="explore-panel"
			aria-selected={tab === 'explore'}
			tabindex={tab === 'explore' ? 0 : -1}
			onclick={() => choose('explore')}
			onkeydown={tabKeys}><span class="tab-number">03</span> Explore the data</button
		>
	</div>
	<span class="site-meta">COLOMBIA<br />CS1710 · FALL 2026</span>
</header>
<main id="main-content">
	<span id="story"></span><span id="story2"></span><span id="explore"></span>
	{#if loading}<div class="load-message">
			<span class="eyebrow">Two exams. One cohort.</span>
			<p>Loading the paths of 12,411 students…</p>
		</div>{:else if error}<div class="load-message" role="alert">
			<p>{error}</p>
			<button onclick={load}>Retry loading</button>
		</div>{:else}
		<div id="story-panel" role="tabpanel" aria-labelledby="story-tab" hidden={tab !== 'story'}>
			<section class="hero" id="top">
				<p class="eyebrow">A data story for engineering program directors</p>
				<h1>Before the<br /><em>First Lecture.</em></h1>
				<div class="hero-bottom">
					<p>
						Students from richer areas finish engineering school with higher scores. Much of that
						difference is already visible <strong>on the day they arrive.</strong>
					</p>
					<div class="hero-byline">
						Yunpeng Cui &amp; Zhuoying Li<br /><span>Harvard CS1710 · Fall 2026</span>
					</div>
				</div>
			</section>
			<div class="intro-stats" aria-label="Cohort overview">
				<div class="stat-card">
					<span class="stat-label">THE PEOPLE</span><strong>{integer(students.length)}</strong><span
						>engineering students<br />linked across two national exams</span
					>
					<div class="dot-texture" aria-hidden="true">
						{#each Array(48) as _, i}<i style:opacity={0.25 + (i % 6) * 0.12}></i>{/each}
					</div>
				</div>
				<div class="stat-card">
					<span class="stat-label">THE INSTITUTIONS</span><strong>{universities.length}</strong
					><span>universities<br />with different starting points</span>
					<div class="mini-columns" aria-hidden="true">
						{#each [20, 38, 27, 55, 45, 80, 62, 90, 48, 68, 36, 22] as h}<i style:height="{h}%"
							></i>{/each}
					</div>
				</div>
				<div class="stat-card correlation">
					<span class="stat-label">THE CONNECTION</span>
					<div class="r-summary">
						<strong><small>r =</small> {r?.toFixed(2)}</strong><svg
							viewBox="0 0 125 75"
							role="img"
							aria-label="Mini scatterplot showing the positive association between entry and exit scores"
							>{#each thumbnail as d}<circle
									cx={Math.max(5, Math.min(120, ((d.s11 / 5 - 20) / 80) * 120))}
									cy={Math.max(5, Math.min(70, 72 - ((d.pro - 60) / 200) * 70))}
									r="1.2"
								/>{/each}</svg
						>
					</div>
					<span>A strong link between<br />entry and exit performance</span>
					<div class="correlation-scale">
						<i style:left="{(((r ?? 0) + 1) / 2) * 100}%"></i>
					</div>
					<div class="scale-labels">
						<span>−1</span><span>No link · 0</span><span>+1</span>
					</div>
				</div>
			</div>
			<div class="story-intro">
				<span>Follow the story</span><span>Setting → Rising insight → Aha moment → Action</span
				><span>Scroll ↓</span>
			</div>
			<StoryJourney {students} onexplore={() => choose('explore')} />
			<section class="chapter-section" id="mobility">
				<div class="section-intro">
					<p class="eyebrow">Follow the paths</p>
					<h2>Four starting points.<br />Sixteen possible journeys.</h2>
					<p>
						Trace a ribbon or select a cell to connect the same group in both views. Q1 comes first,
						Q4 last. A darker ribbon means a larger change in quartile.
					</p>
				</div>
				<div class="panel"><MobilityView {students} /></div>
			</section>
			<section class="chapter-section" id="strata">
				<div class="section-intro">
					<p class="eyebrow">The gap, step by step</p>
					<h2>Change the comparison.<br />See what changes.</h2>
					<p>
						Add the exit exam, then split by starting quartile. Hover or pin a stratum to follow it
						across rows.
					</p>
				</div>
				<div class="panel">
					<div class="panel-head">
						<div><h3>From the overall gap to a shared starting point</h3></div>
						<ChartSettings />
					</div>
					<StrataStrings {students} />
				</div>
			</section>
			<section class="chapter-section" id="deeper">
				<div class="section-intro">
					<p class="eyebrow">Deeper insights</p>
					<h2>Some differences<br />deserve a closer look.</h2>
					<p>
						Subject averages can hide a persistent gap. Universities with similar intake can finish
						differently. Use these views to ask more specific questions.
					</p>
				</div>
				<SubjectGaps {students} /><UniversityView
					{students}
					{universities}
					onexplore={(id) => {
						explorer?.selectUniversity(id);
						choose('explore');
					}}
				/>
			</section>
			<section class="closing">
				<p class="eyebrow">Your next question</p>
				<h2>What does your<br /><em>starting line</em> look like?</h2>
				<p>
					Choose a university, inspect individual paths, and compare the students behind the
					averages.
				</p>
				<button class="primary" onclick={() => choose('explore')}>Explore the data →</button>
			</section>
		</div>
		<div id="story2-panel" role="tabpanel" aria-labelledby="story2-tab" hidden={tab !== 'story2'}>
			<OriginalStory />
		</div>
		<div
			id="explore-panel"
			role="tabpanel"
			aria-labelledby="explore-tab"
			hidden={tab !== 'explore'}
		>
			<Explorer bind:this={explorer} {students} {universities} />
		</div>
	{/if}
	<footer hidden={tab === 'story2'}>
		<div class="footer-title">Before the First Lecture</div>
		<div>
			<strong>About the data</strong>
			<p>
				Delahoz-Dominguez, Zuluaga &amp; Fontalvo-Herrera (2020). Dataset of academic performance
				evolution for engineering students. <em>Data in Brief</em>, 30, 105537.
				<a href="https://data.mendeley.com/datasets/83tcx8psxv/1" target="_blank" rel="noreferrer"
					>Source dataset ↗</a
				>
			</p>
			<p>
				One row per student. SABER 11 total is the sum of five subjects; entry averages divide it by
				five. Quartiles are computed within this cohort and are close to, but not exactly, 25%
				because tied scores stay together. Fourteen records lack housing stratum. Small groups are
				identified where relevant. These observational comparisons describe associations.
			</p>
			<p>Yunpeng Cui &amp; Zhuoying Li · Harvard CS1710, Fall 2026</p>
		</div>
	</footer>
</main>

<style>
	:global(:root) {
		--site-header-height: 82px;
	}
	@media (max-width: 800px) {
		:global(:root) {
			--site-header-height: 78px;
		}
		.mode-tabs {
			overflow-x: auto;
			min-width: 0;
			flex-shrink: 1;
		}
		.wordmark {
			flex-shrink: 0;
		}
	}
	[hidden] {
		display: none !important;
	}
	.skip-link {
		position: absolute;
		left: 15px;
		top: -70px;
		z-index: 40;
		padding: 12px;
		background: var(--surface);
	}
	.skip-link:focus {
		top: 15px;
	}
	.site-header {
		--site-header-height: 82px;
		position: sticky;
		top: 0;
		z-index: 30;
		padding: 15px clamp(18px, 4vw, 64px);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
		background: color-mix(in oklab, var(--surface) 94%, transparent);
		backdrop-filter: blur(14px);
		border-bottom: 1px solid var(--border);
	}
	.wordmark {
		display: flex;
		gap: 11px;
		align-items: center;
		text-decoration: none;
		color: var(--text);
		font-size: 0.72rem;
		line-height: 1.35;
	}
	.wordmark b {
		font-size: 0.87rem;
		font-weight: 650;
	}
	.brand-icon {
		width: 33px;
		height: 33px;
		border: 1px solid var(--accent);
		border-radius: 50%;
		color: var(--accent);
		display: grid;
		place-items: center;
		font-size: 1.25rem;
	}
	.mode-tabs {
		display: flex;
		gap: 5px;
		padding: 4px;
		background: var(--surface-2);
		border-radius: 12px;
	}
	.mode-tabs button {
		border: 0;
		background: transparent;
		font-size: 0.81rem;
		padding: 10px 20px;
		color: var(--text-2);
		border-radius: 8px;
		white-space: nowrap;
	}
	.mode-tabs button[aria-selected='true'] {
		background: var(--surface);
		color: var(--accent);
		box-shadow: 0 1px 6px #1833420c;
		font-weight: 650;
	}
	.tab-number {
		font-size: 0.65rem;
		opacity: 0.6;
		margin-right: 7px;
	}
	.site-meta {
		font-size: 0.59rem;
		letter-spacing: 0.1em;
		text-align: right;
		line-height: 1.8;
		color: var(--text-3);
	}
	main {
		max-width: 1260px;
		margin: 0 auto;
		padding: 0 40px;
	}
	.hero {
		padding: 85px 0 45px;
		border-bottom: 1px solid var(--border);
	}
	.hero h1 {
		font-family: Georgia, 'Times New Roman', serif;
		font-weight: 400;
		letter-spacing: -0.06em;
		font-size: clamp(3.8rem, 8vw, 7.1rem);
		line-height: 0.98;
		margin: 26px 0 35px;
	}
	.hero em {
		font-weight: 400;
		color: var(--accent);
	}
	.hero-bottom {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 40px;
	}
	.hero-bottom > p {
		font-size: 1.15rem;
		color: var(--text-2);
		max-width: 600px;
		line-height: 1.65;
		margin: 0;
	}
	.hero-bottom strong {
		color: var(--text);
		font-weight: 500;
	}
	.hero-byline {
		font-size: 0.72rem;
		line-height: 1.9;
		color: var(--text-2);
		white-space: nowrap;
	}
	.hero-byline span {
		color: var(--text-3);
	}
	.intro-stats {
		display: grid;
		grid-template-columns: 1fr 1fr 1.2fr;
		border-bottom: 1px solid var(--border);
		padding: 32px 0;
		gap: 35px;
	}
	.stat-card {
		position: relative;
		display: grid;
		gap: 13px;
		overflow: hidden;
	}
	.stat-card + .stat-card {
		border-left: 1px solid var(--border);
		padding-left: 35px;
	}
	.stat-label {
		font-size: 0.6rem;
		letter-spacing: 0.13em;
		color: var(--text-3);
	}
	.stat-card > strong,
	.r-summary > strong {
		font-family: Georgia, serif;
		font-size: 2.8rem;
		line-height: 1;
		font-weight: 400;
		color: var(--accent);
		letter-spacing: -0.045em;
	}
	.stat-card > span:last-of-type {
		font-size: 0.76rem;
		line-height: 1.55;
		color: var(--text-2);
	}
	.dot-texture {
		display: grid;
		grid-template-columns: repeat(8, 4px);
		gap: 5px;
		position: absolute;
		right: 7px;
		bottom: 7px;
	}
	.dot-texture i {
		height: 4px;
		width: 4px;
		background: var(--accent);
		border-radius: 50%;
	}
	.mini-columns {
		display: flex;
		align-items: end;
		height: 37px;
		gap: 3px;
		position: absolute;
		right: 0;
		bottom: 6px;
		opacity: 0.45;
	}
	.mini-columns i {
		width: 4px;
		background: var(--accent);
		border-radius: 1px;
	}
	.r-summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.r-summary small {
		font-size: 1.3rem;
		font-style: italic;
	}
	.r-summary svg {
		width: 100px;
		height: 60px;
		position: absolute;
		right: 0;
		top: 23px;
		opacity: 0.5;
		fill: var(--accent);
	}
	.correlation-scale {
		height: 3px;
		background: linear-gradient(90deg, var(--border), var(--surface-2) 50%, var(--accent));
		margin-top: 4px;
		position: relative;
	}
	.correlation-scale i {
		position: absolute;
		top: -3px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: var(--accent);
		border: 2px solid var(--surface);
		transform: translateX(-50%);
	}
	.scale-labels {
		display: flex;
		justify-content: space-between;
		font-size: 0.56rem;
		color: var(--text-3);
		margin-top: -7px;
	}
	.story-intro {
		display: flex;
		justify-content: space-between;
		gap: 14px;
		color: var(--text-3);
		font-size: 0.65rem;
		margin: 28px 0 0;
	}
	.story-intro > span:first-child {
		color: var(--accent);
		font-weight: 600;
	}
	.chapter-section {
		padding: 80px 0 0;
		display: grid;
		gap: 28px;
		border-top: 1px solid var(--border);
		margin-top: 65px;
		scroll-margin-top: 100px;
	}
	.section-intro {
		max-width: 680px;
	}
	.section-intro h2,
	.closing h2 {
		font-family: Georgia, serif;
		font-weight: 400;
		font-size: clamp(2.3rem, 4.6vw, 3.6rem);
		line-height: 1.1;
		letter-spacing: -0.04em;
		margin: 15px 0 22px;
	}
	.section-intro > p:last-child {
		font-size: 0.96rem;
		line-height: 1.8;
		color: var(--text-2);
		max-width: 590px;
	}
	.closing {
		margin: 80px 0;
		padding: 70px 0;
		border-top: 1px solid var(--border);
		text-align: center;
	}
	.closing h2 em {
		color: var(--accent);
	}
	.closing > p:not(.eyebrow) {
		max-width: 500px;
		margin: 20px auto;
		color: var(--text-2);
		line-height: 1.7;
	}
	.closing button {
		margin-top: 14px;
		padding: 13px 22px;
		font-size: 0.83rem;
	}
	footer {
		border-top: 1px solid var(--border);
		display: grid;
		grid-template-columns: 1fr 2fr;
		gap: 50px;
		padding: 40px 0 55px;
		color: var(--text-3);
		font-size: 0.72rem;
		line-height: 1.8;
	}
	.footer-title {
		font-family: Georgia, serif;
		font-size: 1.3rem;
		color: var(--accent);
	}
	footer strong {
		color: var(--text-2);
	}
	footer p {
		margin: 10px 0;
	}
	footer a {
		color: var(--accent);
	}
	.load-message {
		padding: 100px 0;
		min-height: 60vh;
		color: var(--text-2);
	}
	@media (max-width: 800px) {
		main {
			padding: 0 20px;
		}
		.site-header {
			padding: 12px 16px;
			gap: 10px;
		}
		.site-meta {
			display: none;
		}
		.mode-tabs button {
			padding: 9px 11px;
			font-size: 0.71rem;
		}
		.tab-number {
			display: none;
		}
		.wordmark {
			font-size: 0.62rem;
			gap: 7px;
		}
		.wordmark b {
			font-size: 0.72rem;
		}
		.brand-icon {
			width: 27px;
			height: 27px;
			font-size: 1rem;
		}
		.hero {
			padding: 50px 0 30px;
		}
		.hero h1 {
			font-size: clamp(3.4rem, 12vw, 6rem);
			margin: 25px 0;
		}
		.hero-bottom {
			display: block;
		}
		.hero-bottom > p {
			font-size: 1rem;
		}
		.hero-byline {
			margin-top: 22px;
			font-size: 0.66rem;
		}
		.intro-stats {
			gap: 18px;
			grid-template-columns: 1fr 1fr;
			padding: 24px 0;
		}
		.stat-card + .stat-card {
			padding-left: 18px;
		}
		.stat-card.correlation {
			grid-column: 1/-1;
			border-left: 0;
			border-top: 1px solid var(--border);
			padding: 22px 0 0;
			margin-top: 5px;
			grid-template-columns: 1fr 1fr;
		}
		.correlation .stat-label {
			grid-column: 1/-1;
		}
		.correlation .r-summary svg {
			display: none;
		}
		.correlation .r-summary strong {
			font-size: 2.4rem;
		}
		.correlation-scale,
		.scale-labels {
			grid-column: 1/-1;
		}
		.stat-card > strong {
			font-size: 2.2rem;
		}
		.stat-card > span:last-of-type {
			font-size: 0.69rem;
		}
		.mini-columns,
		.dot-texture {
			display: none;
		}
		.story-intro {
			font-size: 0.6rem;
			margin: 22px 0 30px;
		}
		.story-intro > span:nth-child(2) {
			display: none;
		}
		.chapter-section {
			padding-top: 45px;
			margin-top: 45px;
		}
		.closing {
			padding: 40px 0;
		}
		footer {
			grid-template-columns: 1fr;
			gap: 15px;
		}
		.hero .eyebrow {
			font-size: 0.59rem;
		}
	}
</style>
