<script>
	let { position, children } = $props();
</script>

<div class="insight-tooltip" role="tooltip" style:left="{position.x}px" style:top="{position.y}px">
	{@render children()}
</div>

<style>
	.insight-tooltip {
		position: fixed;
		z-index: 60;
		pointer-events: none;
		width: min(280px, calc(100vw - 24px));
		box-sizing: border-box;
		padding: 14px 16px;
		background: var(--surface);
		color: var(--text);
		border: 1px solid var(--border);
		border-radius: 10px;
		box-shadow: 0 8px 32px #0002;
		font-size: 12px;
		line-height: 1.6;
	}
	.insight-tooltip :global(strong) {
		display: block;
		margin-bottom: 5px;
	}
	.insight-tooltip :global(span) {
		display: block;
	}
</style>
