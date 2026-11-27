<script>
	/**
	 * Details on demand: a small (i) that reveals its text on hover, keyboard focus, or tap.
	 * side = where the bubble opens ('bottom' | 'top'); align = which edge it lines up with ('left' | 'right').
	 * @type {{ label?: string, side?: 'bottom' | 'top', align?: 'left' | 'right', children: import('svelte').Snippet }}
	 */
	let { label = 'More information', side = 'bottom', align = 'left', children } = $props();
	let open = $state(false);
</script>

<span class="info-tip" class:open data-side={side} data-align={align}>
	<button
		type="button"
		aria-label={label}
		aria-expanded={open}
		onclick={(e) => {
			e.stopPropagation();
			open = !open;
		}}
		onblur={() => (open = false)}
		onkeydown={(e) => {
			if (e.key === 'Escape') open = false;
		}}>ⓘ</button
	><span class="bubble" role="tooltip">{@render children()}</span>
</span>

<style>
	.info-tip {
		position: relative;
		display: inline-flex;
		vertical-align: middle;
		font: 400 0.74rem/1.55 var(--font);
		letter-spacing: 0;
		text-transform: none;
		pointer-events: auto;
	}
	button {
		border: 0;
		background: transparent;
		padding: 2px 4px;
		min-height: 0;
		font-size: 0.86rem;
		line-height: 1;
		color: var(--text-3);
		cursor: help;
		border-radius: 50%;
	}
	button:hover,
	.open button {
		color: var(--accent);
	}
	.bubble {
		display: none;
		position: absolute;
		z-index: 20;
		top: calc(100% + 4px);
		left: 0;
		width: max-content;
		max-width: min(270px, 70vw);
		padding: 9px 11px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--text-2);
		box-shadow: 0 8px 26px #0002;
		text-align: left;
		white-space: normal;
	}
	[data-side='top'] .bubble {
		top: auto;
		bottom: calc(100% + 4px);
	}
	[data-align='right'] .bubble {
		left: auto;
		right: 0;
	}
	.info-tip:hover .bubble,
	.info-tip:focus-within .bubble,
	.open .bubble {
		display: block;
	}
</style>
