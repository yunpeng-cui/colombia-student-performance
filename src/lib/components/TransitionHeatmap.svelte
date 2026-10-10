<script>
	import { QUARTILES, QUARTILE_LABEL, DIR_ICON, DIR_LABEL, matches, fmtPct, fmtInt } from '#lib/transitions.js';

	/**
	 * 4 x 4 transition matrix. Rows: SABER 11 quartile. Columns: SABER PRO quartile.
	 * Hue = direction (green up, orange down, gray same). Strength = share.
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

	const cell = 82;
	const gap = 3;
	const margin = { top: 58, right: 64, bottom: 34, left: 112 };
	const width = margin.left + 4 * cell + margin.right;
	const height = margin.top + 4 * cell + margin.bottom;

	/** column (SABER PRO quartile) -> x ; row (SABER 11 quartile, Q4 on top) -> y */
	const x = (/** @type {number} */ q) => margin.left + (q - 1) * cell;
	const y = (/** @type {number} */ q) => margin.top + QUARTILES.indexOf(q) * cell;

	/** @param {any} c */
	const share = (c) => (mode === 'row' ? c.shareOfRow : c.shareOfAll);
	// Full color is reached at 70% of a row, or 25% of all students
	let maxShare = $derived(mode === 'row' ? 0.7 : 0.25);
	/** @param {any} c */
	const strength = (c) => Math.round(12 + 88 * Math.min(1, share(c) / maxShare));
	/** @param {any} c */
	const fill = (c) =>
		`color-mix(in oklab, var(--${c.dir}) ${strength(c)}%, var(--surface-2))`;

	/** @type {{ c: any, px: number, py: number } | null} */
	let tip = $state(null);

	/** @param {any} c @param {MouseEvent} e */
	function enterCell(c, e) {
		onhover({ kind: 'cell', from: c.from, to: c.to });
		const box = /** @type {SVGElement} */ (e.currentTarget).ownerSVGElement?.getBoundingClientRect();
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
		<text class="axis-title" x={margin.left + 2 * cell} y={16} text-anchor="middle">SABER PRO quartile (university exit) →</text>
		{#each [1, 2, 3, 4] as q (q)}
			<g
				class="hdr"
				class:on={active?.kind === 'to' && active.q === q}
				role="button"
				tabindex="0"
				aria-label="Select everyone who ended in SABER PRO Q{q}"
				onmouseenter={() => onhover({ kind: 'to', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'to', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'to', q }))}
			>
				<rect x={x(q)} y={26} width={cell - gap} height={26} rx="4" />
				<text x={x(q) + cell / 2} y={44} text-anchor="middle">Q{q}</text>
			</g>
		{/each}

		<!-- row axis: SABER 11 -->
		<text class="axis-title" transform="translate(14 {margin.top + 2 * cell}) rotate(-90)" text-anchor="middle">SABER 11 quartile (high school exit)</text>
		{#each QUARTILES as q (q)}
			<g
				class="hdr"
				class:on={active?.kind === 'from' && active.q === q}
				role="button"
				tabindex="0"
				aria-label="Select everyone who started in SABER 11 Q{q}"
				onmouseenter={() => onhover({ kind: 'from', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'from', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'from', q }))}
			>
				<rect x={26} y={y(q)} width={margin.left - 32} height={cell - gap} rx="4" />
				<text x={margin.left - 14} y={y(q) + cell / 2 - 4} text-anchor="end">Q{q}</text>
				<text class="sub" x={margin.left - 14} y={y(q) + cell / 2 + 12} text-anchor="end">
					{q === 4 ? 'top 25%' : q === 1 ? 'bottom 25%' : ''}
				</text>
			</g>
			<!-- row total -->
			<text class="total" x={margin.left + 4 * cell + 8} y={y(q) + cell / 2 + 4}>
				{fmtInt(fromTotals.get(q) ?? 0)}
			</text>
		{/each}
		<text class="total-title" x={margin.left + 4 * cell + 8} y={44}>n</text>

		<!-- cells -->
		{#each cells as c (c.from + '-' + c.to)}
			{@const on = matches(c.from, c.to, active)}
			{@const isPinned = pinned?.kind === 'cell' && pinned.from === c.from && pinned.to === c.to}
			<g
				class="cell"
				class:dim={!on}
				role="button"
				tabindex="0"
				aria-label="SABER 11 Q{c.from} to SABER PRO Q{c.to}: {fmtPct(share(c))}, {c.n} students"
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
					class:light={strength(c) > 60}
					x={x(c.to) + cell / 2 - gap / 2}
					y={y(c.from) + cell / 2 + 2}
					text-anchor="middle">{fmtPct(share(c))}</text
				>
				<text
					class="cnt"
					class:light={strength(c) > 60}
					x={x(c.to) + cell / 2 - gap / 2}
					y={y(c.from) + cell / 2 + 18}
					text-anchor="middle">{DIR_ICON[c.dir]} {fmtInt(c.n)}</text
				>
			</g>
		{/each}

		<text class="foot" x={margin.left} y={height - 10}>
			{mode === 'row' ? 'Cells show % of each SABER 11 row (rows sum to 100%)' : 'Cells show % of all students in view'}
		</text>
	</svg>

	{#if tip}
		<div class="tip" style:left="{tip.px}px" style:top="{tip.py}px">
			<strong>SABER 11 Q{tip.c.from} → SABER PRO Q{tip.c.to}</strong>
			<span class="dir {tip.c.dir}">{DIR_ICON[tip.c.dir]} {DIR_LABEL[tip.c.dir]}</span>
			<span>{fmtInt(tip.c.n)} students</span>
			<span>{fmtPct(tip.c.shareOfRow)} of SABER 11 Q{tip.c.from}</span>
			<span>{fmtPct(tip.c.shareOfAll)} of all {fmtInt(total)}</span>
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
		stroke: none;
	}
	.hdr:hover rect,
	.hdr:focus-visible rect,
	.hdr.on rect {
		fill: var(--surface-2);
		stroke: var(--border);
	}
	.hdr text {
		font-size: 13px;
		fill: var(--text);
		font-weight: 600;
	}
	.hdr text.sub {
		font-size: 10px;
		fill: var(--text-3);
		font-weight: 400;
	}
	.total,
	.total-title {
		font-size: 11px;
		fill: var(--text-3);
		font-variant-numeric: tabular-nums;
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
		font-size: 17px;
		font-weight: 600;
		fill: var(--text);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.cnt {
		font-size: 10.5px;
		fill: var(--text-2);
		font-variant-numeric: tabular-nums;
		pointer-events: none;
	}
	.light {
		fill: #fff;
	}
	.foot {
		font-size: 11px;
		fill: var(--text-3);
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
