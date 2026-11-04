<script>
	import { movementColor } from '#lib/cohort-math.js';
	import {
		QUARTILES,
		QUARTILE_LABEL,
		DIR_ICON,
		matches,
		fmtPct,
		fmtInt
	} from '#lib/transitions.js';

	/**
	 * 4 x 4 transition matrix. Rows: SABER 11 quartile. Columns: SABER PRO quartile.
	 * Hue = direction. Color intensity = quartiles crossed; percentages show frequency.
	 * Hover or click a cell, a row label, or a column label to link with the belt.
	 * @type {{
	 *   cells: any[], fromTotals: Map<number, number>, toTotals: Map<number, number>, total: number,
	 *   mode?: 'row' | 'all', active?: import('#lib/transitions.js').Selection | null,
	 *   pinned?: import('#lib/transitions.js').Selection | null,
	 *   onhover?: (s: import('#lib/transitions.js').Selection | null) => void,
	 *   onselect?: (s: import('#lib/transitions.js').Selection) => void
	 * }}
	 */
	let {
		cells,
		fromTotals,
		toTotals,
		total,
		mode = 'row',
		active = null,
		pinned = null,
		onhover = () => {},
		onselect = () => {}
	} = $props();

	const cell = 90;
	const gap = 3;
	const margin = { top: 52, right: 4, bottom: 4, left: 64 };
	const width = margin.left + 4 * cell + margin.right;
	const height = margin.top + 4 * cell + margin.bottom;

	/** column (SABER PRO quartile) -> x ; row (SABER 11 quartile, Q4 on top) -> y */
	const x = (/** @type {number} */ q) => margin.left + (q - 1) * cell;
	const y = (/** @type {number} */ q) => margin.top + [4,3,2,1].indexOf(q) * cell;

	/** @param {any} c */
	const share = (c) => (mode === 'row' ? c.shareOfRow : c.shareOfAll);
 const cellPercent = value => value>0&&value<.01?(value*100).toFixed(1)+'%':fmtPct(value);
	/** @param {any} c */
	const fill = (c) => `color-mix(in oklab, ${movementColor(c.from, c.to)} 28%, var(--surface-2))`;

	/** @type {{ c: any, px: number, py: number } | null} */
	let tip = $state(null);

	/** @param {any} c @param {MouseEvent} e */
	function enterCell(c, e) {
		onhover({ kind: 'cell', from: c.from, to: c.to });
		const box = /** @type {SVGElement} */ (
			e.currentTarget
		).ownerSVGElement?.getBoundingClientRect();
		const scale = box ? box.width / width : 1;
		tip = { c, px: (x(c.to) + cell / 2) * scale, py: y(c.from) * scale };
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
	<svg viewBox="0 0 {width} {height}" role="img" aria-label="Quartile transition heatmap">
		<!-- column axis: SABER PRO -->
		<text class="axis-title" x={margin.left + 2 * cell} y={14} text-anchor="middle">Graduation</text>
		{#each [1, 2, 3, 4] as q (q)}
			<g
				class="hdr"
				class:on={active?.kind === 'to' && active.q === q}
				role="button"
				tabindex="0"
				aria-label="Select graduation Q{q}"
				onmouseenter={() => onhover({ kind: 'to', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'to', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'to', q }))}
			>
				<rect x={x(q)} y={22} width={cell - gap} height={26} rx="4" />
				<text x={x(q) + cell / 2 - gap / 2} y={40} text-anchor="middle">Q{q}</text>
			</g>
		{/each}

		<!-- row axis: SABER 11 -->
		<text
			class="axis-title"
			transform="translate(12 {margin.top + 2 * cell}) rotate(-90)"
			text-anchor="middle">Entrance</text
		>
		{#each [4,3,2,1] as q (q)}
			<g
				class="hdr"
				class:on={active?.kind === 'from' && active.q === q}
				role="button"
				tabindex="0"
				aria-label="Select entrance Q{q}"
				onmouseenter={() => onhover({ kind: 'from', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'from', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'from', q }))}
			>
				<rect x={24} y={y(q)} width={margin.left - 28} height={cell - gap} rx="4" />
				<text x={margin.left - 12} y={y(q) + cell / 2 + 3} text-anchor="end">Q{q}</text>
			</g>
		{/each}

		<!-- cells -->
		{#each cells as c (c.from + '-' + c.to)}
			{@const on = matches(c.from, c.to, active)}
			{@const isPinned = pinned?.kind === 'cell' && pinned.from === c.from && pinned.to === c.to}
			<g
				class="cell"
                onfocus={(e)=>enterCell(c,e)} onblur={leave}
				class:dim={!on}
				role="button"
				tabindex="0"
				aria-label="Entrance Q{c.from} to graduation Q{c.to}: {cellPercent(share(c))}, {c.n} students"
				onmouseenter={(e) => enterCell(c, e)}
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
					style:fill={fill(c)}
					class:pinned={isPinned}
				/>
				<text
					class="pct"
					x={x(c.to) + cell / 2 - gap / 2}
					y={y(c.from) + cell / 2 + 4}
					text-anchor="middle">{!fromTotals.get(c.from)?'—':cellPercent(share(c))}</text
				>
			</g>
		{/each}
	</svg>

	{#if tip}
		<div class="tip" style:left="{tip.px}px" style:top="{tip.py}px">
			<strong class="dir {tip.c.dir}">{DIR_ICON[tip.c.dir]} Q{tip.c.from} → Q{tip.c.to}</strong>
			<span>{fmtInt(tip.c.n)} students · {cellPercent(tip.c.shareOfRow)} of Q{tip.c.from}</span>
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
		font-size: 16px;
		fill: var(--text-2);
		font-weight: 600;
	}
	.hdr {
		cursor: pointer;
		outline: none;
	}
	.hdr rect {
		fill: transparent;
		stroke: none;
	}
	.hdr:hover rect,
	.hdr:focus-visible rect,
	.hdr.on rect {
		fill: var(--surface-2);
		stroke: var(--border);
	}
	.hdr text {
		font-size: 16px;
		fill: var(--text);
		font-weight: 600;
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
	.cell:hover rect,
	.cell:focus-visible rect {
		stroke: var(--text);
		stroke-width: 1.5;
	}
	.cell rect.pinned {
		stroke: var(--text);
		stroke-width: 2.5;
	}
	.pct {
		font-size: 18px;
		font-weight: 600;
		fill: var(--text);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.tip {
		position: absolute;
		transform: translate(-50%, calc(-100% - 6px));
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 7px 9px;
		font-size: 0.78rem;
		display: grid;
		gap: 1px;
		pointer-events: none;
		box-shadow: 0 4px 14px rgb(0 0 0 / 0.12);
		white-space: nowrap;
		z-index: 2;
	}
	.dir.up {
		color: var(--up);
	}
	.dir.down {
		color: var(--down);
	}
	.dir.same {
		color: var(--text-2);
	}
</style>
