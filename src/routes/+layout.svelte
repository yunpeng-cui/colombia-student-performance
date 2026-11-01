<script>
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { preferences } from '#lib/preferences.svelte.js';
	let ready = $state(false);
	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem('saber-chart-settings') || '{}');
			preferences.colorblind = !!saved.colorblind;
			preferences.reducedMotion = !!saved.reducedMotion;
		} catch {}
		ready = true;
	});
	$effect(() => {
		if (!ready) return;
		document.documentElement.dataset.colorblind = String(preferences.colorblind);
		document.documentElement.dataset.reducedMotion = String(preferences.reducedMotion);
		try {
			localStorage.setItem('saber-chart-settings', JSON.stringify(preferences));
		} catch {}
	});

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>From SABER 11 to SABER PRO</title>
</svelte:head>

{@render children()}

<style>
	:global(:root) {
		--accent: #215f74;
		--up-1: #74bda0;
		--up-2: #298466;
		--up-3: #06543d;
		--down-1: #e6ae7b;
		--down-2: #c77535;
		--down-3: #94430d;
		color-scheme: light;
		--surface: #fcfcfb;
		--surface-2: #f3f2ee;
		--border: #dcdbd5;
		--text: #1b1b1a;
		--text-2: #52514e;
		--text-3: #807f7a;
		--up: #1a9e6e;
		--down: #e0731f;
		--same: #9a9993;
		--focus: #2a78d6;
		--group-a: #2a78d6;
		--group-b: #c2408a;
		/* housing strata 1 (lowest) to 6 (highest): one hue, light to dark */
		--s1: #b3d0f0;
		--s2: #86b4e6;
		--s3: #5a96d8;
		--s4: #3479c4;
		--s5: #205ea3;
		--s6: #15427a;
		--font: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
	}
	@media (prefers-color-scheme: dark) {
		:global(:root) {
			color-scheme: dark;
			--surface: #1a1a19;
			--surface-2: #252523;
			--border: #3a3a37;
			--text: #f0efec;
			--text-2: #c3c2b7;
			--text-3: #8f8e88;
			--up: #22a978;
			--down: #e27a2a;
			--same: #75746f;
			--focus: #3987e5;
			--group-a: #3987e5;
			--group-b: #d55181;
			/* dark mode: low strata recede into the surface, high strata get brighter */
			--s1: #2d5486;
			--s2: #3a6ca8;
			--s3: #5288c6;
			--s4: #74a5de;
			--s5: #9cc2ee;
			--s6: #cae0f8;
		}
	}
	:global(body) {
		margin: 0;
		background: var(--surface);
		color: var(--text);
		font-family: var(--font);
		line-height: 1.45;
	}
	:global(*) {
		box-sizing: border-box;
	}
	:global(a) {
		color: var(--focus);
	}
	:global(html) {
		scroll-behavior: auto;
	}
	:global(button),
	:global(input),
	:global(select) {
		font: inherit;
	}
	:global(button),
	:global(select),
	:global(input[type='search']),
	:global(input[type='number']) {
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 8px 12px;
	}
	:global(button) {
		cursor: pointer;
	}
	:global(button:disabled) {
		opacity: 0.4;
		cursor: default;
	}
	:global(button:focus-visible),
	:global(a:focus-visible),
	:global(input:focus-visible),
	:global(select:focus-visible),
	:global([tabindex]:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	:global(.panel) {
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 18px;
		padding: clamp(16px, 3vw, 28px);
		min-width: 0;
	}
	:global(.panel-head) {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: 16px;
		margin-bottom: 18px;
	}
	:global(.panel-head h3) {
		margin: 0 0 6px;
		font-size: 1.12rem;
		letter-spacing: -0.02em;
	}
	:global(.panel-head p),
	:global(.chart-note) {
		color: var(--text-2);
		font-size: 0.8rem;
		line-height: 1.6;
		margin: 4px 0;
	}
	:global(.eyebrow) {
		text-transform: uppercase;
		letter-spacing: 0.15em;
		font-size: 0.7rem;
		font-weight: 650;
		color: var(--accent);
	}
	:global(.primary) {
		background: var(--accent);
		color: white;
		border-color: var(--accent);
	}
	:global(.empty-state) {
		padding: 36px 20px;
		color: var(--text-2);
		text-align: center;
		border: 1px dashed var(--border);
		border-radius: 12px;
	}
	:global(.data-table-wrap) {
		overflow-x: auto;
	}
	:global(.data-table) {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.79rem;
		font-variant-numeric: tabular-nums;
		text-align: left;
	}
	:global(.data-table th) {
		font-size: 0.69rem;
		letter-spacing: 0.03em;
		color: var(--text-2);
		font-weight: 500;
		background: var(--surface-2);
		padding: 12px 10px;
		white-space: nowrap;
	}
	:global(.data-table td) {
		padding: 12px 10px;
		border-bottom: 1px solid var(--border);
	}
	:global(.data-table tr.selected) {
		background: color-mix(in oklab, var(--accent) 9%, var(--surface));
	}
	:global(.data-table button) {
		border: 0;
		background: transparent;
		padding: 0;
		text-align: left;
		color: var(--accent);
		font-size: inherit;
	}
	:global(.data-table .num) {
		text-align: right;
		white-space: nowrap;
	}
	:global(.toolbar) {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 12px;
		margin: 12px 0;
	}
	:global(.toolbar label) {
		display: grid;
		gap: 5px;
		font-size: 0.72rem;
		color: var(--text-2);
	}
	:global(.toolbar button),
	:global(.toolbar select),
	:global(.toolbar input) {
		font-size: 0.79rem;
		min-height: 35px;
	}
	:global(.pill) {
		font-size: 0.71rem;
		display: inline-block;
		padding: 4px 8px;
		background: var(--surface-2);
		border-radius: 20px;
		color: var(--text-2);
	}
	:global(html[data-colorblind='true']) {
		--up: #0072b2;
		--up-1: #77bbdf;
		--up-2: #237caf;
		--up-3: #003e68;
		--down: #d55e00;
		--down-1: #e8b47a;
		--down-2: #c77527;
		--down-3: #913c00;
		--group-a: #0072b2;
		--group-b: #cc79a7;
	}
	:global(html[data-reduced-motion='true']) {
		scroll-behavior: auto;
	}
	:global(html[data-reduced-motion='true'] *) {
		animation-duration: 0.01ms !important;
		transition-duration: 0.01ms !important;
		scroll-behavior: auto !important;
	}
	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
		:global(*) {
			animation-duration: 0.01ms !important;
			transition-duration: 0.01ms !important;
			scroll-behavior: auto !important;
		}
	}
</style>
