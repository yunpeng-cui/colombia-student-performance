<script>
	import { preferences } from '#lib/preferences.svelte.js';
</script>

<details class="chart-settings">
	<summary aria-label="Chart settings" title="Chart settings"
		><svg
			viewBox="0 0 24 24"
			width="16"
			height="16"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			aria-hidden="true"
			><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" fill="var(--surface)" /><circle
				cx="15"
				cy="17"
				r="3"
				fill="var(--surface)"
			/></svg
		><span>Settings</span></summary
	>
	<div class="settings-menu">
		<strong>Chart appearance</strong>
		<label
			><input type="checkbox" bind:checked={preferences.colorblind} /> Colorblind-friendly colors</label
		>
		<p>Blue / orange directions, with numbers and labels alongside color.</p>
		<label
			><input type="checkbox" bind:checked={preferences.reducedMotion} /> Reduce animation</label
		>
	</div>
</details>

<style>
	.chart-settings {
		position: relative;
		z-index: 8;
		font-size: 0.76rem;
		color: var(--text-2);
	}
	summary {
		display: flex;
		align-items: center;
		gap: 6px;
		cursor: pointer;
		list-style: none;
		padding: 7px 9px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.settings-menu {
		position: absolute;
		right: 0;
		top: calc(100% + 6px);
		width: 260px;
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 12px;
		background: var(--surface);
		box-shadow: 0 12px 40px #152e4320;
		display: grid;
		gap: 12px;
	}
	label {
		display: flex;
		gap: 8px;
		align-items: center;
	}
	p {
		font-size: 0.72rem;
		margin: 0;
		color: var(--text-3);
		line-height: 1.5;
	}
	input {
		accent-color: var(--accent);
	}
</style>
