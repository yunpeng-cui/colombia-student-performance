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
 <script>(function(){try{document.documentElement.dataset.theme=localStorage.getItem('saber-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');}catch{}})();</script>
	<link rel="icon" href={favicon} />
	<title>From SABER 11 to SABER PRO</title>
</svelte:head>

{@render children()}

<style>
	:global(:root) {
		--accent: #215f74;
        --chart-accent: var(--accent);
        --chart-muted: var(--same);
        --on-accent: #ffffff;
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
		--text-3: #686761;
		--up: #1a9e6e;
		--down: #e0731f;
		--same: #9a9993;
		--focus: #2a78d6;
		--group-a: #2a78d6;
		--group-b: #c2408a;
		/* housing strata 1 (lowest) to 6 (highest): one hue, light to dark */
		--s1: #6d9ccc;
		--s2: #528cc5;
		--s3: #397cb5;
		--s4: #28699f;
		--s5: #1e5689;
		--s6: #15427a;
		--font: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
	}
	:global(:root[data-theme='dark']) {
			color-scheme: dark;
            --accent: #8bcddd;
            --on-accent: #142629;
			--surface: #1a1a19;
			--surface-2: #252523;
			--border: #3a3a37;
			--text: #f0efec;
			--text-2: #c3c2b7;
			--text-3: #b1b0a9;
			--up: #22a978;
			--down: #e27a2a;
			--same: #75746f;
			--focus: #3987e5;
			--group-a: #3987e5;
			--group-b: #d55181;
			/* Keep the same low-to-high lightness order, with contrast bounds for dark surfaces. */
			--s1: #cce1f3;
			--s2: #b8d3ed;
			--s3: #a3c3e4;
			--s4: #90b2d9;
			--s5: #7b9fcd;
			--s6: #678dbf;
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
		color: var(--on-accent);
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

 :global(:root[data-colorblind='true']) {
  /* Ordered strata: six samples from d3.interpolateCividis, with theme-specific contrast bounds. */
  --chart-accent:#a84300;
  --chart-muted:#797979;
  --s1:#948f78; --s2:#7d7a74; --s3:#64656f; --s4:#43516d; --s5:#1d3d6e; --s6:#002962;
  --group-a:#0072b2; --group-b:#b34600;
  --up:#0072b2; --up-1:#64a6cd; --up-2:#237caf; --up-3:#003e68;
  --down:#b34600; --down-1:#e8b47a; --down-2:#b46a22; --down-3:#913c00;
  --map-access-low:#ad96c4; --map-access-high:#45216d;
  --map-access-negative:#ae4d00; --map-access-neutral:#b3b3b3; --map-access-positive:#006caa;
  --map-dot-outline:#45216d;
 }
 :global(:root[data-theme='dark'][data-colorblind='true']) {
  --chart-accent:#ffbc71;
  --chart-muted:#a8a8a8;
  --s1:#f6dd4c; --s2:#dac66a; --s3:#bbae79; --s4:#9d977d; --s5:#82807a; --s6:#72737c;
  --group-a:#56b4e9; --group-b:#ffbc71;
  --up:#56b4e9; --up-1:#9cd8f4; --up-2:#56b4e9; --up-3:#308fc8;
  --down:#ffbc71; --down-1:#ffe1b5; --down-2:#ffbc71; --down-3:#ed9448;
  --map-access-low:#9e84be; --map-access-high:#f1e6ff;
  --map-access-negative:#ffbc71; --map-access-neutral:#8f8f8f; --map-access-positive:#70c7f0;
  --map-dot-outline:#e6d6f5;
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
