<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';
	import { preferences } from '#lib/preferences.svelte.js';
	import { studentId, decimal } from '#lib/cohort-math.js';
	let { students, selected = null, onselect = () => {}, onbrush = () => {} } = $props();
	let canvas, container, zoomBehavior, surface;
	let transform = $state.raw(d3.zoomIdentity),
		mounted = $state(false),
		size = $state(0),
		mode = $state('pan'),
		hover = $state(null),
		box = $state(null),
		anchor = null;
	const W = 850,
		H = 500,
		L = 65,
		R = 820,
		T = 28,
		B = 440;
	const x = d3.scaleLinear().domain([20, 100]).range([L, R]);
	const y = d3.scaleLinear().domain([60, 260]).range([B, T]);
	let tree = $derived(
		d3
			.quadtree()
			.x((d) => x(d.s11 / 5))
			.y((d) => y(d.pro))
			.addAll(students)
	);
	const point = (e) => {
		const r = canvas.getBoundingClientRect();
		return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
	};
	function nearest(e) {
		const p = point(e);
		const inv = transform.invert(p);
		const d = tree.find(inv[0], inv[1], 12 / transform.k);
		hover = d
			? {
					d,
					px: Math.min((p[0] / W) * 100, 72),
					py: Math.max(3, Math.min((p[1] / H) * 100, 72))
				}
			: null;
	}
	function pointerDown(e) {
		if (mode !== 'brush' || e.button !== 0) return;
		anchor = point(e);
		box = [...anchor, ...anchor];
		surface.setPointerCapture(e.pointerId);
		hover = null;
	}
	function pointerMove(e) {
		if (anchor) {
			const p = point(e);
			box = [
				Math.min(anchor[0], p[0]),
				Math.min(anchor[1], p[1]),
				Math.max(anchor[0], p[0]),
				Math.max(anchor[1], p[1])
			];
		} else nearest(e);
	}
	function pointerUp(e) {
		if (anchor && box) {
			const a = transform.invert([box[0], box[1]]),
				b = transform.invert([box[2], box[3]]);
			const ids = students
				.filter(
					(d) =>
						x(d.s11 / 5) >= a[0] && x(d.s11 / 5) <= b[0] && y(d.pro) >= a[1] && y(d.pro) <= b[1]
				)
				.map((d) => d.id);
			onbrush(ids);
			anchor = null;
			if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId);
		}
	}
	function zoomBy(amount) {
		d3.select(surface)
			.transition()
			.duration(preferences.reducedMotion ? 0 : 240)
			.call(zoomBehavior.scaleBy, amount);
	}
	function reset() {
		d3.select(surface)
			.transition()
			.duration(preferences.reducedMotion ? 0 : 240)
			.call(zoomBehavior.transform, d3.zoomIdentity);
		box = null;
		onbrush(null);
	}
	export function clearBrush() {
		box = null;
		onbrush(null);
	}
	onMount(() => {
		zoomBehavior = d3
			.zoom()
			.extent([
				[L, T],
				[R, B]
			])
			.translateExtent([
				[L, T],
				[R, B]
			])
			.scaleExtent([1, 12])
			.filter((e) => mode === 'pan' && (!e.ctrlKey || e.type === 'wheel') && !e.button)
			.on('zoom', (e) => {
				transform = e.transform;
				hover = null;
				box = null;
				onbrush(null);
			});
		d3.select(surface).call(zoomBehavior).on('dblclick.zoom', null).on('wheel.zoom', null);
		// Wheel zoom is opt-in with Ctrl/⌘, leaving ordinary page scrolling available.
		d3.select(surface).on(
			'wheel.zoom',
			function (e) {
				if (mode !== 'pan' || (!e.ctrlKey && !e.metaKey)) return;
				e.preventDefault();
				const p = point(e);
				d3.select(surface).call(zoomBehavior.scaleBy, Math.exp(-e.deltaY * 0.002), p);
			},
			{ passive: false }
		);
		const observer = new ResizeObserver(() => (size = container.clientWidth));
		observer.observe(container);
		mounted = true;
		return () => {
			observer.disconnect();
			d3.select(surface).on('.zoom', null);
			d3.select(window).on('mousemove.zoom', null).on('mouseup.zoom', null);
		};
	});
	$effect(() => {
		const data = students,
			view = transform,
			picked = selected,
			blind = preferences.colorblind,
			w = size;
		if (!mounted || !w) return;
		const ratio = window.devicePixelRatio || 1,
			rect = canvas.getBoundingClientRect();
		canvas.width = Math.round(rect.width * ratio);
		canvas.height = Math.round(rect.height * ratio);
		const ctx = canvas.getContext('2d');
		ctx.scale((ratio * rect.width) / W, (ratio * rect.height) / H);
		const styles = getComputedStyle(canvas),
			css = (v) => styles.getPropertyValue(v).trim();
		const palette = {
			same: css('--same'),
			up: [null, css('--up-1'), css('--up-2'), css('--up-3')],
			down: [null, css('--down-1'), css('--down-2'), css('--down-3')]
		};
		ctx.fillStyle = css('--surface');
		ctx.fillRect(0, 0, W, H);
		ctx.font = `${Math.max(11, (11 * W) / rect.width)}px system-ui`;
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		const zx = view.rescaleX(x),
			zy = view.rescaleY(y);
		for (const t of zy.ticks(6)) {
			const yy = zy(t);
			if (yy < T || yy > B) continue;
			ctx.strokeStyle = css('--border');
			ctx.lineWidth = 0.6;
			ctx.beginPath();
			ctx.moveTo(L, yy);
			ctx.lineTo(R, yy);
			ctx.stroke();
			ctx.fillStyle = css('--text-2');
			ctx.fillText(t, L - 12, yy);
		}
		ctx.textAlign = 'center';
		for (const t of zx.ticks(8)) {
			const xx = zx(t);
			if (xx < L || xx > R) continue;
			ctx.fillStyle = css('--text-2');
			ctx.fillText(decimal(t), xx, B + 22);
		}
		ctx.save();
		ctx.beginPath();
		ctx.rect(L, T, R - L, B - T);
		ctx.clip();
		for (const d of data) {
			const xx = zx(d.s11 / 5),
				yy = zy(d.pro);
			if (xx < L || xx > R || yy < T || yy > B) continue;
			const delta = d.qpro - d.q11;
			ctx.fillStyle =
				delta === 0 ? palette.same : palette[delta > 0 ? 'up' : 'down'][Math.abs(delta)];
			ctx.globalAlpha = picked != null && d.id !== picked ? 0.3 : 0.62;
			ctx.beginPath();
			ctx.arc(xx, yy, Math.min(4, 1.8 + view.k * 0.2), 0, Math.PI * 2);
			ctx.fill();
		}
		const focus = data.find((d) => d.id === picked);
		if (focus) {
			ctx.globalAlpha = 1;
			ctx.strokeStyle = css('--text');
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(zx(focus.s11 / 5), zy(focus.pro), 7, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.restore();
		ctx.globalAlpha = 1;
		ctx.fillStyle = css('--text-2');
		ctx.font = `${Math.max(12, (10 * W) / rect.width)}px system-ui`;
		ctx.fillText('SABER 11 · average of five subjects (0–100)', (L + R) / 2, 486);
		ctx.save();
		ctx.translate(17, (T + B) / 2);
		ctx.rotate(-Math.PI / 2);
		ctx.fillText('SABER PRO · global score (0–300)', 0, 0);
		ctx.restore();
	});
</script>

<div class="scatter">
	<div class="scatter-toolbar">
		<div role="group" aria-label="Scatter interaction">
			<button
				class:on={mode === 'pan'}
				aria-pressed={mode === 'pan'}
				onclick={() => {
					mode = 'pan';
					box = null;
				}}>Drag to pan</button
			><button
				class:on={mode === 'brush'}
				aria-pressed={mode === 'brush'}
				onclick={() => (mode = 'brush')}>Select area</button
			>
		</div>
		<div role="group" aria-label="Scatter zoom">
			<button
				aria-label="Zoom out"
				disabled={!mounted || transform.k <= 1}
				onclick={() => zoomBy(1 / 1.5)}>−</button
			><span class="zoom-level">{transform.k.toFixed(1)}×</span><button
				aria-label="Zoom in"
				disabled={!mounted || transform.k >= 12}
				onclick={() => zoomBy(1.5)}>+</button
			><button onclick={reset}>Reset view</button>
		</div>
	</div>
	<p class="hint">
		{mode === 'brush'
			? 'Drag a rectangle to show its students in the table.'
			: 'Click a dot to inspect. Drag to pan after zooming; Ctrl/⌘ + scroll to zoom.'}
		Every dot is one student; overlapping records share a position.
	</p>
	<div class="canvas-wrap" bind:this={container}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
		<svg
			bind:this={surface}
			class="interaction-surface"
			class:brush-mode={mode === 'brush'}
			viewBox="0 0 850 500"
			role="button"
			tabindex="0"
			aria-label="Interactive scatterplot of {students.length} students. Plus and minus zoom, Escape resets, Enter opens a central student. All exact records are also available in the table below."
			onkeydown={(e) => {
				if (e.key === '+' || e.key === '=') {
					e.preventDefault();
					zoomBy(1.5);
				} else if (e.key === '-') {
					e.preventDefault();
					zoomBy(1 / 1.5);
				} else if (e.key === 'Escape') {
					reset();
				} else if (e.key === 'Enter') {
					const p = transform.invert([(L + R) / 2, (T + B) / 2]);
					const d = tree.find(...p);
					if (d) onselect(d.id);
				}
			}}
			onpointerdown={(e) => {
				if (mode === 'brush') e.preventDefault();
				pointerDown(e);
			}}
			onpointermove={pointerMove}
			onpointerup={pointerUp}
			onpointercancel={() => {
				anchor = null;
				box = null;
			}}
			onpointerleave={() => (hover = null)}
			onclick={(e) => {
				if (mode === 'pan') {
					nearest(e);
					if (hover) onselect(hover.d.id);
				}
			}}
		></svg>
		{#if box}<div
				class="brush-box"
				style:left="{(box[0] / W) * 100}%"
				style:top="{(box[1] / H) * 100}%"
				style:width="{((box[2] - box[0]) / W) * 100}%"
				style:height="{((box[3] - box[1]) / H) * 100}%"
			></div>{/if}
		{#if hover}<div
				class="point-tip"
				role="tooltip"
				style:left="{hover.px}%"
				style:top="{hover.py}%"
			>
				<strong>{studentId(hover.d)}</strong><span
					>Entry {decimal(hover.d.s11 / 5)} · exit {hover.d.pro}</span
				><span>Q{hover.d.q11} → Q{hover.d.qpro} · {hover.d.program}</span><small
					>Click to open full details</small
				>
			</div>{/if}
	</div>
	<div class="legend">
		<span><i style:background="var(--up-1)"></i>+1</span><span
			><i style:background="var(--up-2)"></i>+2</span
		><span><i style:background="var(--up-3)"></i>+3 quartiles</span><span
			><i style:background="var(--same)"></i>same</span
		><span><i style:background="var(--down-1)"></i>−1</span><span
			><i style:background="var(--down-2)"></i>−2</span
		><span><i style:background="var(--down-3)"></i>−3 quartiles</span>
	</div>
</div>

<style>
	.scatter-toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
		flex-wrap: wrap;
	}
	.scatter-toolbar > div {
		display: flex;
		gap: 5px;
		align-items: center;
	}
	.scatter-toolbar button {
		font-size: 0.73rem;
		padding: 7px 11px;
	}
	.scatter-toolbar .on {
		background: var(--accent);
		color: white;
		border-color: var(--accent);
	}
	.zoom-level {
		font-size: 0.72rem;
		color: var(--text-2);
		min-width: 40px;
		text-align: center;
	}
	.hint {
		font-size: 0.72rem;
		color: var(--text-3);
		margin: 13px 0;
	}
	.canvas-wrap {
		position: relative;
		width: 100%;
		aspect-ratio: 850/500;
	}
	canvas {
		width: 100%;
		height: 100%;
		display: block;
	}
	.interaction-surface {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		touch-action: none;
		cursor: grab;
	}
	.interaction-surface:active {
		cursor: grabbing;
	}
	.interaction-surface.brush-mode {
		cursor: crosshair;
	}
	.brush-box {
		position: absolute;
		pointer-events: none;
		background: #2a78d622;
		border: 1px solid var(--accent);
	}
	.point-tip {
		position: absolute;
		pointer-events: none;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 9px;
		box-shadow: 0 5px 22px #1233;
		padding: 12px;
		display: grid;
		gap: 6px;
		font-size: 0.73rem;
		z-index: 4;
	}
	.point-tip small {
		font-size: 0.65rem;
		color: var(--text-3);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		font-size: 0.68rem;
		color: var(--text-2);
		justify-content: center;
		margin: 6px 0;
	}
	.legend span {
		display: flex;
		align-items: center;
		gap: 5px;
	}
	.legend i {
		width: 10px;
		height: 10px;
		border-radius: 50%;
	}
	@media (max-width: 600px) {
		.scatter-toolbar button {
			font-size: 0.65rem;
			padding: 7px;
		}
		.hint {
			font-size: 0.65rem;
		}
	}
</style>
