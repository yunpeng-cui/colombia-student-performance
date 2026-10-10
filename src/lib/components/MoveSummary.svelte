<script>
	import { DIR_LABEL, DIR_ICON, fmtPct, fmtInt } from '#lib/transitions.js';

	/**
	 * Three tiles: share that moved up, stayed, moved down. Clicking a tile selects that
	 * direction in every view (LINKING: highlight, nothing removed).
	 * @type {{ summary: { dir: 'up'|'same'|'down', n: number, share: number }[], total: number, activeDir?: string | null, onselect?: (dir: 'up'|'same'|'down') => void, onhover?: (dir: 'up'|'same'|'down' | null) => void }}
	 */
	let { summary, total, activeDir = null, onselect = () => {}, onhover = () => {} } = $props();
</script>

<div class="tiles">
	{#each summary as s (s.dir)}
		<button
			type="button"
			class="tile {s.dir}"
			class:active={activeDir === s.dir}
			class:dim={activeDir && activeDir !== s.dir}
			aria-pressed={activeDir === s.dir}
			onclick={() => onselect(s.dir)}
			onmouseenter={() => onhover(s.dir)}
			onmouseleave={() => onhover(null)}
		>
			<span class="label"><span class="icon">{DIR_ICON[s.dir]}</span> {DIR_LABEL[s.dir]} a quartile</span>
			<span class="value">{fmtPct(s.share)}</span>
			<span class="n">{fmtInt(s.n)} students</span>
		</button>
	{/each}
	<div class="tile total">
		<span class="label">Students in view</span>
		<span class="value">{fmtInt(total)}</span>
		<span class="n">of 12,411</span>
	</div>
</div>

<style>
	.tiles {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 10px;
	}
	@media (max-width: 640px) {
		.tiles {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.tile {
		display: grid;
		gap: 2px;
		text-align: left;
		font: inherit;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-left: 4px solid var(--c, var(--border));
		border-radius: 8px;
		padding: 10px 12px;
		transition: opacity 120ms;
	}
	button.tile {
		cursor: pointer;
	}
	button.tile:hover {
		background: var(--surface-2);
	}
	.tile.up {
		--c: var(--up);
	}
	.tile.down {
		--c: var(--down);
	}
	.tile.same {
		--c: var(--same);
	}
	.tile.active {
		outline: 2px solid var(--c);
		outline-offset: 1px;
	}
	.tile.dim {
		opacity: 0.5;
	}
	.label {
		font-size: 0.8rem;
		color: var(--text-2);
	}
	.icon {
		color: var(--c);
	}
	.value {
		font-size: 1.7rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		line-height: 1.15;
	}
	.n {
		font-size: 0.78rem;
		color: var(--text-3);
		font-variant-numeric: tabular-nums;
	}
</style>
