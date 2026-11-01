<script>
	import { DIR_ICON, fmtPct, fmtInt } from '#lib/story2/transitions.js';

	/**
	 * Up / same / down shares. Doubles as the color legend. Click to select a direction
	 * in every view (LINKING: highlight, nothing removed).
	 * @type {{ summary: { dir: 'up'|'same'|'down', n: number, share: number }[], activeDir?: string | null, compact?: boolean, onselect?: (dir: 'up'|'same'|'down') => void, onhover?: (dir: 'up'|'same'|'down' | null) => void }}
	 */
	let { summary, activeDir = null, compact = false, onselect = () => {}, onhover = () => {} } = $props();
	const WORD = { up: 'up', same: 'same', down: 'down' };
</script>

<div class="chips" class:compact>
	{#each summary as s (s.dir)}
		<button
			type="button"
			class="chip {s.dir}"
			class:dim={activeDir && activeDir !== s.dir}
			aria-pressed={activeDir === s.dir}
			title="{fmtInt(s.n)} students"
			onclick={() => onselect(s.dir)}
			onmouseenter={() => onhover(s.dir)}
			onmouseleave={() => onhover(null)}
		>
			<span class="icon">{DIR_ICON[s.dir]}</span>
			<span class="value">{fmtPct(s.share)}</span>
			<span class="word">{WORD[s.dir]}</span>
		</button>
	{/each}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
		font: inherit;
		color: var(--text);
		background: none;
		border: 1px solid transparent;
		border-radius: 8px;
		padding: 2px 10px;
		cursor: pointer;
		transition: opacity 120ms;
	}
	.chip:hover,
	.chip[aria-pressed='true'] {
		border-color: var(--c);
	}
	.chip.up {
		--c: var(--up);
	}
	.chip.down {
		--c: var(--down);
	}
	.chip.same {
		--c: var(--same);
	}
	.compact .chip {
		padding: 0 6px;
		gap: 4px;
	}
	.compact .value {
		font-size: 1.05rem;
	}
	.compact .word {
		display: none;
	}
	.chip.dim {
		opacity: 0.4;
	}
	.icon {
		color: var(--c);
		font-size: 1rem;
	}
	.value {
		font-size: 1.6rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.word {
		font-size: 0.85rem;
		color: var(--text-2);
	}
</style>
