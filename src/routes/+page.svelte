<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import UnifiedStory from '#lib/components/UnifiedStory.svelte';
	import Explorer from '#lib/components/Explorer.svelte';
 import ChartSettings from '#lib/components/ChartSettings.svelte';
 import MarkDetails from '#lib/components/MarkDetails.svelte';
 let detail=$state(null);
	let storyScrollY=0;
	
	let explorer = $state();
 let dark = $state(false);
 function toggleTheme(){dark=!dark;document.documentElement.dataset.theme=dark?'dark':'light';try{localStorage.setItem('saber-theme',dark?'dark':'light');}catch{}}

	let students = $state([]),
		universities = $state([]),
		tab = $state('story'),
		loading = $state(true),
		error = $state('');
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
        dark = document.documentElement.dataset.theme === 'dark';
		const headerObserver=new ResizeObserver(([entry])=>document.documentElement.style.setProperty('--site-header-height',`${Math.ceil(entry.target.getBoundingClientRect().height)}px`));
		headerObserver.observe(document.querySelector('.site-header'));
		if (location.hash.startsWith('#story2')) tab = 'story';
		else if (['#story', '#explore'].includes(location.hash)) tab = location.hash.slice(1);
		load();
		const hash = () => {
			if (location.hash.startsWith('#story2')) tab = 'story';
			else if (['#story', '#explore'].includes(location.hash)) tab = location.hash.slice(1);
		};
		window.addEventListener('hashchange', hash);
		return () => {window.removeEventListener('hashchange', hash);headerObserver.disconnect();};
	});
	function choose(value, restoreStory=false) {
		if(tab==='story'&&value==='explore')storyScrollY=window.scrollY;
		detail=null;
		tab = value;
		void goto(`#${value}`, { shallow: true, replace: true, reset: false });
		requestAnimationFrame(()=>window.scrollTo({ top: value==='story'&&restoreStory?storyScrollY:0, behavior: 'instant' }));
	}
	function exploreSelection(selection){
		explorer?.selectCohort(selection??{});
		choose('explore');
	}
	function tabKeys(e) {
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			const tabs = ['story', 'explore'];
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
			id="explore-tab"
			aria-controls="explore-panel"
			aria-selected={tab === 'explore'}
			tabindex={tab === 'explore' ? 0 : -1}
			onclick={() => choose('explore')}
			onkeydown={tabKeys}><span class="tab-number">02</span> Explore the data</button
		>
	</div>
	<div class="header-actions"><ChartSettings/><button class="theme-toggle" onclick={toggleTheme} aria-label={`Switch to ${dark ? "light" : "dark"} mode`}>{dark ? "☀ Light" : "☾ Dark"}</button></div>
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
				<p class="eyebrow rotating-topic" aria-label="Colombia · Engineering education"><span class="topic-country" aria-hidden="true">Colombia</span><span class="topic-education" aria-hidden="true">Engineering education</span></p>
				<h1>Before the <em>First Lecture.</em></h1>
				<div class="hero-bottom">
					<p>
						What is associated with university performance—and how much of the gap is already there <strong>before students arrive?</strong>
					</p>
					<div class="hero-byline">
						Yunpeng Cui &amp; Zhuoying Li
					</div>
				</div>
                <p class="scroll-hint">Scroll down to follow the story <span aria-hidden="true">↓</span></p>
			</section>

            <UnifiedStory {students} {universities} onexplore={exploreSelection} oninspect={(value)=>detail=value} detailOpen={!!detail}/>

		</div>
		<div
			id="explore-panel"
			role="tabpanel"
			aria-labelledby="explore-tab"
			hidden={tab !== 'explore'}
		>
			<Explorer bind:this={explorer} {students} {universities} onreturn={()=>choose('story',true)} />
		</div>
	{/if}
	<footer hidden={tab === 'story2'}>
		<div class="footer-title">Before the First Lecture</div>
		<div>
			<details><summary>Data &amp; methods</summary>
			<p>
				Delahoz-Dominguez, Zuluaga &amp; Fontalvo-Herrera (2020). Dataset of academic performance
				evolution for engineering students. <em>Data in Brief</em>, 30, 105537.
				<a href="https://data.mendeley.com/datasets/83tcx8psxv/1" target="_blank" rel="noreferrer"
					>Source dataset ↗</a
				>
			</p><ul><li>Each record is one student.</li><li>Entrance score = average of five subjects.</li><li>Q1–Q4 split students into four score groups; ties stay together.</li><li>14 students have no recorded stratum.</li><li>Patterns do not prove cause and effect.</li></ul>
			<p>Yunpeng Cui &amp; Zhuoying Li · Harvard CS1710, Fall 2026</p></details>
		</div>
	</footer>
</main>
<MarkDetails {detail} {universities} onclose={()=>detail=null}/>

<style>
 .header-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}


 .rotating-topic{display:grid;width:max-content;min-width:26ch;overflow:hidden;line-height:1.6}
 .rotating-topic span{grid-area:1/1;animation:rotate-topic 4s infinite}
 .topic-education{animation-delay:-2s!important}
 @keyframes rotate-topic{0%,42%{opacity:1;transform:translateY(0)}48%,92%{opacity:0;transform:translateY(-10px)}93%{opacity:0;transform:translateY(10px)}100%{opacity:1;transform:translateY(0)}}
 @media(prefers-reduced-motion:reduce){.rotating-topic span{animation:none!important}.topic-education{display:none}}
 :global(html[data-reduced-motion='true']) .rotating-topic span{animation:none!important}
 :global(html[data-reduced-motion='true']) .topic-education{display:none}

 .scroll-hint{display:flex;align-items:center;gap:12px;font-size:.78rem;color:var(--accent);margin:26px 0 0}.scroll-hint span{font-size:1.2rem;}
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
	main {
		max-width: 1260px;
		margin: 0 auto;
		padding: 0 40px;
	}
	.hero {
		padding: 55px 0 35px;
		border-bottom: 1px solid var(--border);
	}
	.hero h1 {
		font-family: Georgia, 'Times New Roman', serif;
		font-weight: 400;
		letter-spacing: -0.06em;
		font-size: clamp(2.3rem, 6.2vw, 5.2rem);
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
			font-size: clamp(2.1rem, 6.2vw, 3.8rem);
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
		footer {
			grid-template-columns: 1fr;
			gap: 15px;
		}
		.hero .eyebrow {
			font-size: 0.59rem;
		}
	}
 @media(max-width:650px){:global(:root){--site-header-height:118px}.site-header{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 10px}.wordmark{grid-row:1;grid-column:1}.mode-tabs{grid-row:1;grid-column:2;justify-self:end;max-width:100%}.header-actions{grid-row:2;grid-column:1/-1;justify-content:flex-end;gap:14px}.theme-toggle{font-size:.72rem;padding:7px}}
</style>
