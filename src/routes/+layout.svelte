<script>
	import favicon from '#lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>From SABER 11 to SABER PRO</title>
</svelte:head>

{@render children()}

<style>
	:global(:root) {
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
</style>
