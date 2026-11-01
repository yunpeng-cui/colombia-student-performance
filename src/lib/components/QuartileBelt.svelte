<script>
	import { movementColor } from '#lib/cohort-math.js';
	import { QUARTILES, DIR_ICON, matches, fmtPct, fmtInt } from '#lib/transitions.js';

	/**
	 * Quartile transition belt (alluvial). Left bars: SABER 11 quartiles. Right bars: SABER PRO
	 * quartiles. Ribbon width = number of students. Ribbon color = direction of the move.
	 * Hover or click a ribbon or a bar to link with the heatmap.
	 * @type {{
	 *   cells: any[], fromTotals: Map<number, number>, toTotals: Map<number, number>, total: number,
	 *   active?: import('#lib/transitions.js').Selection | null,
	 *   onhover?: (s: import('#lib/transitions.js').Selection | null) => void,
	 *   onselect?: (s: import('#lib/transitions.js').Selection) => void
	 * }}
	 */
	let {
		cells,
		fromTotals,
		toTotals,
		total,
		active = null,
		onhover = () => {},
		onselect = () => {}
	} = $props();

	const width = 440;
	const height = 420;
	const margin = { top: 52, bottom: 4 };
	const nodeW = 16;
	const pad = 14;
	const xL = 40;
	const xR = width - 40 - nodeW;

	let k = $derived(total ? (height - margin.top - margin.bottom - 3 * pad) / total : 0);

	/** Vertical position of each quartile bar on one side, Q1 on top. @param {Map<number, number>} totals */
	function layoutNodes(totals) {
		/** @type {Map<number, {y0:number, y1:number, n:number}>} */
		const m = new Map();
		let yy = margin.top;
		for (const q of QUARTILES) {
			const n = totals.get(q) ?? 0;
			m.set(q, { y0: yy, y1: yy + n * k, n });
			yy += n * k + pad;
		}
		return m;
	}
	let left = $derived(layoutNodes(fromTotals));
	let right = $derived(layoutNodes(toTotals));

	// Stack ribbons inside each bar in quartile order (Q1 first) so they cross as little as possible.
	let ribbons = $derived.by(() => {
		const outY = new Map([...left].map(([q, n]) => [q, n.y0]));
		const inY = new Map([...right].map(([q, n]) => [q, n.y0]));
		const byKey = new Map(cells.map((c) => [c.from + '-' + c.to, c]));
		const list = [];
		for (const from of QUARTILES) {
			for (const to of QUARTILES) {
				const c = byKey.get(from + '-' + to);
				if (!c || c.n === 0) continue;
				const h = c.n * k;
				const y0 = /** @type {number} */ (outY.get(from));
				outY.set(from, y0 + h);
				list.push({ ...c, y0, h });
			}
		}
		for (const to of QUARTILES) {
			for (const r of list.filter((r) => r.to === to).sort((a, b) => a.from - b.from)) {
				const y1 = /** @type {number} */ (inY.get(to));
				inY.set(to, y1 + r.h);
				r.y1 = y1;
			}
		}
		// draw stayers first so the movers sit on top
		const order = { same: 0, down: 1, up: 2 };
		return list.sort((a, b) => order[a.dir] - order[b.dir]);
	});

	/** @param {any} r */
	function ribbonPath(r) {
		const x0 = xL + nodeW;
		const x1 = xR;
		const xm = (x0 + x1) / 2;
		const a = r.y0,
			b = r.y0 + r.h,
			c = r.y1,
			d = r.y1 + r.h;
		return `M${x0},${a} C${xm},${a} ${xm},${c} ${x1},${c} L${x1},${d} C${xm},${d} ${xm},${b} ${x0},${b} Z`;
	}

	/** @type {{ r: any, px: number, py: number } | null} */
	let tip = $state(null);

	/** @param {any} r @param {MouseEvent} e */
	function enterRibbon(r, e) {
		onhover({ kind: 'cell', from: r.from, to: r.to });
		const svg = /** @type {SVGElement} */ (e.currentTarget).ownerSVGElement;
		const box = svg?.getBoundingClientRect();
		if (!box) return;
		tip = { r, px: e.clientX - box.left, py: e.clientY - box.top };
	}
	/** @param {MouseEvent} e */
	function moveRibbon(e) {
		if (!tip) return;
		const box = /** @type {SVGElement} */ (
			e.currentTarget
		).ownerSVGElement?.getBoundingClientRect();
		if (box) tip = { ...tip, px: e.clientX - box.left, py: e.clientY - box.top };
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
	/** @param {'from'|'to'} side @param {number} q */
	const nodeOn = (side, q) =>
		!active ||
		(active.kind === side && active.q === q) ||
		cells.some(
			(c) =>
				(side === 'from' ? c.from === q : c.to === q) && c.n > 0 && matches(c.from, c.to, active)
		);
</script>

<div class="wrap">
	<svg viewBox="0 0 {width} {height}" role="img" aria-label="Quartile transition belt">
		<text class="axis-title" x={xL} y={14}>SABER 11</text>
		<text class="axis-title" x={xR + nodeW} y={14} text-anchor="end">SABER PRO</text>

		<g class="ribbons">
			{#each ribbons as r (r.from + '-' + r.to)}
				{@const on = matches(r.from, r.to, active)}
				<path
					d={ribbonPath(r)}
					class="ribbon {r.dir}"
					style:fill={movementColor(r.from, r.to)}
					class:dim={!on}
					class:hot={active && on}
					role="button"
					tabindex="0"
					aria-label="SABER 11 Q{r.from} to SABER PRO Q{r.to}: {r.n} students"
					onmouseenter={(e) => enterRibbon(r, e)}
					onmousemove={moveRibbon}
					onmouseleave={leave}
					onclick={() => onselect({ kind: 'cell', from: r.from, to: r.to })}
					onkeydown={(e) => key(e, () => onselect({ kind: 'cell', from: r.from, to: r.to }))}
					><title
						>Q{r.from} → Q{r.to}: {fmtInt(r.n)} students · {Math.abs(r.to - r.from)} quartile(s) {r.dir}</title
					></path
				>
			{/each}
		</g>

		{#each QUARTILES as q (q)}
			{@const L = /** @type {{y0:number,y1:number,n:number}} */ (left.get(q))}
			{@const R = /** @type {{y0:number,y1:number,n:number}} */ (right.get(q))}
			<!-- left bar -->
			<g
				class="node"
				class:dim={!nodeOn('from', q)}
				role="button"
				tabindex="0"
				aria-label="Select everyone who started in SABER 11 Q{q}"
				onmouseenter={() => onhover({ kind: 'from', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'from', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'from', q }))}
			>
				<rect class="hit" x={0} y={L.y0} width={xL + nodeW} height={Math.max(L.y1 - L.y0, 14)} />
				<rect class="bar" x={xL} y={L.y0} width={nodeW} height={Math.max(L.y1 - L.y0, 1)} rx="3" />
				<text x={xL - 8} y={(L.y0 + L.y1) / 2 + 4} text-anchor="end" class="q">Q{q}</text>
			</g>
			<!-- right bar -->
			<g
				class="node"
				class:dim={!nodeOn('to', q)}
				role="button"
				tabindex="0"
				aria-label="Select everyone who ended in SABER PRO Q{q}"
				onmouseenter={() => onhover({ kind: 'to', q })}
				onmouseleave={leave}
				onclick={() => onselect({ kind: 'to', q })}
				onkeydown={(e) => key(e, () => onselect({ kind: 'to', q }))}
			>
				<rect class="hit" x={xR} y={R.y0} width={width - xR} height={Math.max(R.y1 - R.y0, 14)} />
				<rect class="bar" x={xR} y={R.y0} width={nodeW} height={Math.max(R.y1 - R.y0, 1)} rx="3" />
				<text x={xR + nodeW + 8} y={(R.y0 + R.y1) / 2 + 4} class="q">Q{q}</text>
			</g>
		{/each}
	</svg>

	{#if tip}
		<div class="tip" style:left="{tip.px}px" style:top="{tip.py}px">
			<strong class="dir {tip.r.dir}">{DIR_ICON[tip.r.dir]} Q{tip.r.from} → Q{tip.r.to}</strong>
			<span>{fmtInt(tip.r.n)} students · {fmtPct(tip.r.shareOfRow)} of Q{tip.r.from}</span>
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
		font-size: 13px;
		font-weight: 600;
		fill: var(--text);
	}
	.ribbon {
		cursor: pointer;
		outline: none;
		fill-opacity: 0.76;
		stroke: var(--surface);
		stroke-width: 0.75;
		transition: fill-opacity 120ms;
	}
	.ribbon.up {
		fill: var(--up);
	}
	.ribbon.down {
		fill: var(--down);
	}
	.ribbon.same {
		fill: var(--same);
		fill-opacity: 0.32;
	}
	.ribbon.dim {
		fill-opacity: 0.07;
	}
	.ribbon.hot {
		fill-opacity: 0.85;
	}
	.ribbon:hover,
	.ribbon:focus-visible {
		fill-opacity: 0.95;
		stroke: var(--text);
	}
	.node {
		cursor: pointer;
		outline: none;
		transition: opacity 120ms;
	}
	.node.dim {
		opacity: 0.3;
	}
	.hit {
		fill: transparent;
	}
	.bar {
		fill: var(--text-2);
	}
	.node:hover .bar,
	.node:focus-visible .bar {
		fill: var(--text);
	}
	.q {
		font-size: 13px;
		font-weight: 600;
		fill: var(--text);
	}
	.tip {
		position: absolute;
		transform: translate(12px, -50%);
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
