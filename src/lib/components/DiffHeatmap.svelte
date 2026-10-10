<script>
	import { QUARTILES, DIR_ICON, matches, fmtPct } from '#lib/transitions.js';

	/**
	 * Difference heatmap: group A row share minus group B row share, in percentage points.
	 * Fill hue = which group is higher, strength = size of the gap.
	 * Shares the selection with both belts.
	 * @type {{
	 *   cellsA: any[], cellsB: any[], labelA: string, labelB: string,
	 *   active?: import('#lib/transitions.js').Selection | null,
	 *   pinned?: import('#lib/transitions.js').Selection | null,
	 *   onhover?: (s: import('#lib/transitions.js').Selection | null) => void,
	 *   onselect?: (s: import('#lib/transitions.js').Selection) => void
	 * }}
	 */
	let { cellsA, cellsB, labelA, labelB, active = null, pinned = null, onhover = () => {}, onselect = () => {} } = $props();

	const cell = 66;
	const gap = 3;
	const margin = { top: 52, right: 4, bottom: 4, left: 44 };
	const width = margin.left + 4 * cell + margin.right;
	const height = margin.top + 4 * cell + margin.bottom;
	const x = (/** @type {number} */ q) => margin.left + (q - 1) * cell;
	const y = (/** @type {number} */ q) => margin.top + QUARTILES.indexOf(q) * cell;

	let cells = $derived.by(() => {
		const b = new Map(cellsB.map((c) => [c.from + '-' + c.to, c]));
		return cellsA.map((a) => {
			const bb = b.get(a.from + '-' + a.to);
			const diff = (a.shareOfRow - (bb?.shareOfRow ?? 0)) * 100;
			return { from: a.from, to: a.to, dir: a.dir, a: a.shareOfRow, b: bb?.shareOfRow ?? 0, diff };
		});
	});

	/** Full color at a 10 point gap @param {number} d */
	const strength = (d) => Math.round(8 + 92 * Math.min(1, Math.abs(d) / 10));
	/** @param {number} d */
	const fill = (d) =>
		`color-mix(in oklab, var(${d >= 0 ? '--group-a' : '--group-b'}) ${strength(d)}%, var(--surface-2))`;
	/** @param {number} d */
	const label = (d) => {
		const r = Math.round(d);
		return r > 0 ? `+${r}` : r < 0 ? `−${Math.abs(r)}` : '0';
	};

	/** @type {{ c: any, px: number, py: number } | null} */
	let tip = $state(null);
	/** @param {any} c @param {MouseEvent} e */
	function enter(c, e) {
		onhover({ kind: 'cell', from: c.from, to: c.to });
		const box = /** @type {SVGElement} */ (e.currentTarget).ownerSVGElement?.getBoundingClientRect();
		const k = box ? box.width / width : 1;
		tip = { c, px: (x(c.to) + cell / 2) * k, py: y(c.from) * k };
	}
	function leave() {
		onhover(null);
		tip = null;
	}
	/** @param {KeyboardEvent} e @param {() => void} fn */
	function key(e, fn) {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			fn();
		}
	}
</script>

<div class="wrap">
	<svg viewBox="0 0 {width} {height}" role="img" aria-label="Difference in row share between {labelA} and {labelB}">
		<text class="axis-title" x={margin.left + 2 * cell} y={14} text-anchor="middle">SABER PRO</text>
		{#each [1, 2, 3, 4] as q (q)}
			<g
				class="hdr"
				role="button"
				tabindex="0"
				aria-label="Select everyone who ended in SABER PRO Q{q}"
				onmouseenter={() => onhover({ kind: 'to', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'to', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'to', q }))}
			>
				<rect x={x(q)} y={22} width={cell - gap} height={24} rx="4" />
				<text x={x(q) + cell / 2 - gap / 2} y={39} text-anchor="middle">Q{q}</text>
			</g>
		{/each}
		<text class="axis-title" transform="translate(10 {margin.top + 2 * cell}) rotate(-90)" text-anchor="middle">SABER 11</text>
		{#each QUARTILES as q (q)}
			<g
				class="hdr"
				role="button"
				tabindex="0"
				aria-label="Select everyone who started in SABER 11 Q{q}"
				onmouseenter={() => onhover({ kind: 'from', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'from', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'from', q }))}
			>
				<rect x={18} y={y(q)} width={margin.left - 20} height={cell - gap} rx="4" />
				<text x={margin.left - 8} y={y(q) + cell / 2 + 3} text-anchor="end">Q{q}</text>
			</g>
		{/each}

		{#each cells as c (c.from + '-' + c.to)}
			{@const on = matches(c.from, c.to, active)}
			{@const isPinned = pinned?.kind === 'cell' && pinned.from === c.from && pinned.to === c.to}
			<g
				class="cell"
				class:dim={!on}
				role="button"
				tabindex="0"
				aria-label="Q{c.from} to Q{c.to}: {labelA} {fmtPct(c.a)}, {labelB} {fmtPct(c.b)}"
				onmouseenter={(e) => enter(c, e)}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'cell', from: c.from, to: c.to })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'cell', from: c.from, to: c.to }))}
			>
				<rect
					x={x(c.to)}
					y={y(c.from)}
					width={cell - gap}
					height={cell - gap}
					rx="4"
					style:fill={fill(c.diff)}
					class:diag={c.from === c.to}
					class:pinned={isPinned}
				/>
				<text
					class="val"
					class:light={strength(c.diff) > 60}
					x={x(c.to) + cell / 2 - gap / 2}
					y={y(c.from) + cell / 2 + 4}
					text-anchor="middle">{label(c.diff)}</text
				>
			</g>
		{/each}
	</svg>

	{#if tip}
		<div class="tip" style:left="{tip.px}px" style:top="{tip.py}px">
			<strong>{DIR_ICON[tip.c.dir]} Q{tip.c.from} → Q{tip.c.to}</strong>
			<span><i class="sw a"></i>{labelA} {fmtPct(tip.c.a)}</span>
			<span><i class="sw b"></i>{labelB} {fmtPct(tip.c.b)}</span>
		</div>
	{/if}
</div>

<style>
	.wrap {
		position: relative;
	}
	svg {
		width: 100%;
		height: auto;
		display: block;
		font-family: var(--font);
	}
	.axis-title {
		font-size: 12px;
		fill: var(--text-2);
		font-weight: 600;
	}
	.hdr {
		cursor: pointer;
		outline: none;
	}
	.hdr rect {
		fill: transparent;
	}
	.hdr:hover rect,
	.hdr:focus-visible rect {
		fill: var(--surface-2);
	}
	.hdr text {
		font-size: 12px;
		font-weight: 600;
		fill: var(--text);
	}
	.cell {
		cursor: pointer;
		outline: none;
		transition: opacity 120ms;
	}
	.cell.dim {
		opacity: 0.22;
	}
	.cell rect {
		stroke: var(--surface);
		stroke-width: 1;
	}
	.cell rect.diag {
		stroke: var(--text-3);
		stroke-dasharray: 3 3;
	}
	.cell:hover rect,
	.cell:focus-visible rect,
	.cell rect.pinned {
		stroke: var(--text);
		stroke-width: 2;
		stroke-dasharray: none;
	}
	.val {
		font-size: 16px;
		font-weight: 600;
		fill: var(--text);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.light {
		fill: #fff;
	}
	.tip {
		position: absolute;
		transform: translate(-50%, calc(-100% - 6px));
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 6px 9px;
		font-size: 0.78rem;
		display: grid;
		gap: 1px;
		pointer-events: none;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.12);
		white-space: nowrap;
		z-index: 2;
	}
	.sw {
		display: inline-block;
		width: 9px;
		height: 9px;
		border-radius: 2px;
		margin-right: 5px;
	}
	.sw.a {
		background: var(--group-a);
	}
	.sw.b {
		background: var(--group-b);
	}
</style>
