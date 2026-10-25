<script>
	import * as d3 from 'd3';
	import { onMount } from 'svelte';
	import MobilityView from '#lib/components/MobilityView.svelte';

	/** @type {any[]} */
	let students = $state([]);
	let loading = $state(true);

	onMount(async () => {
		students = await d3.csv('/data/students.csv', d3.autoType);
		loading = false;
	});
</script>

<svelte:head>
	<title>Prototype 1 · Quartile mobility</title>
</svelte:head>

<main>
	<header>
		<a class="back" href="/" aria-label="Back to the story">←</a>
		<h1>Quartile moves: SABER 11 → SABER PRO</h1>
	</header>

	{#if loading}
		<p class="loading">Loading…</p>
	{:else}
		<MobilityView {students} />
		<footer>Data: Delahoz-Dominguez et al. (2020).</footer>
	{/if}
</main>

<style>
	main {
		max-width: 1080px;
		margin: 0 auto;
		padding: 20px 16px 40px;
		display: grid;
		gap: 16px;
	}
	header {
		display: flex;
		align-items: baseline;
		gap: 12px;
	}
	.back {
		text-decoration: none;
		font-size: 1.1rem;
	}
	h1 {
		margin: 0;
		font-size: clamp(1.2rem, 2.2vw, 1.5rem);
		line-height: 1.25;
	}
	footer,
	.loading {
		font-size: 0.75rem;
		color: var(--text-3);
	}
</style>
