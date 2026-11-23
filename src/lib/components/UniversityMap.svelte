<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';
	import { aggregatePlaces, MAP_METRICS, mapColor, mapRadiusScale, sortPlaces } from '#lib/map-data.js';
	import { integer, decimal, signed } from '#lib/cohort-math.js';
	import { preferences } from '#lib/preferences.svelte.js';
	let {
		students,
		referenceStudents = students,
		places,
		geometry,
		selectedCity = $bindable(null),
		selectedUniversity = $bindable(null),
		onrecords = () => {}
	} = $props();
	let svg,
		behavior,
		ready = $state(false),
		transform = $state.raw(d3.zoomIdentity),
		metric = $state('pro'),
		hover = $state(null);
	const W = 1000,
		H = 650;
	let colombia = $derived(geometry.features.find((f) => f.properties.code === 'COL'));
	let projection = $derived(
		d3.geoMercator().fitExtent(
			[
				[65, 25],
				[W - 65, H - 25]
			],
			colombia
		)
	);
	let path = $derived(d3.geoPath(projection));
	let summary = $derived(aggregatePlaces(students, places));
	let city = $derived(summary.cities.find((c) => c.key === selectedCity));
	let university = $derived(summary.universities.find((u) => u.id === selectedUniversity));
	let radius = $derived(mapRadiusScale(referenceStudents,places));
	const markerRadius = n => Math.max(4,radius(n));
	let listSort = $state('n');
	let config = $derived(MAP_METRICS[metric]);
	let legendGradient=$derived('linear-gradient(90deg,'+Array.from({length:9},(_,i)=>mapColor(config.domain[0]+(config.domain[1]-config.domain[0])*i/8,metric,preferences.colorblind)).join(',')+')');
 const legendNumber=d3.format('~g');
 let unitScale = $state(1);
	let initialTransform = d3.zoomIdentity;
	const units = (pixels) => (pixels * unitScale) / transform.k;
	let listed = $derived(sortPlaces(city?.universities??[],listSort));
	const point = (c) => projection([c.longitude, c.latitude]);
	function chooseCity(c) {
		selectedCity = c.key;
		selectedUniversity = null;
		hover = null;
		const [x, y] = point(c);
		d3.select(svg)
			.transition()
			.duration(preferences.reducedMotion ? 0 : 650)
			.call(behavior.transform, d3.zoomIdentity.translate(W / 2 - x * 3, H / 2 - y * 3).scale(3));
	}
	function reset() {
		d3.select(svg)
			.transition()
			.duration(preferences.reducedMotion ? 0 : 350)
			.call(behavior.transform, initialTransform);
		selectedCity = null;
		selectedUniversity = null;
		hover = null;
	}
	function zoom(factor) {
		d3.select(svg)
			.transition()
			.duration(preferences.reducedMotion ? 0 : 220)
			.call(behavior.scaleBy, factor);
	}
	function enter(c) {
		hover = c;
	}
	onMount(() => {
		behavior = d3
			.zoom()
			.extent([
				[0, 0],
				[W, H]
			])
			.scaleExtent([1, 12])
			.translateExtent([
				[-W, -H],
				[W * 2, H * 2]
			])
			.filter((e) => (!e.ctrlKey || e.type === 'wheel') && !e.button)
			.on('zoom', (e) => {
				transform = e.transform;
				hover = null;
			});
		d3.select(svg).call(behavior).on('dblclick.zoom', null).on('wheel.zoom', null);
		d3.select(svg).on(
			'wheel.zoom',
			function (e) {
				if (!e.ctrlKey && !e.metaKey) return;
				e.preventDefault();
				d3.select(svg).call(behavior.scaleBy, Math.exp(-e.deltaY * 0.002), d3.pointer(e, this));
			},
			{ passive: false }
		);
		let narrow = null;
		const resize = () => {
			const matrix = svg.getScreenCTM();
			if (matrix) unitScale = 1 / Math.hypot(matrix.a, matrix.b);
			const small = svg.getBoundingClientRect().width < 600;
			if (narrow !== small) {
				narrow = small;
				const [x, y] = projection([-74.8, 6]);
				initialTransform = small
					? d3.zoomIdentity.translate(W / 2 - x * 2.2, H / 2 - y * 2.2).scale(2.2)
					: d3.zoomIdentity;
				d3.select(svg).call(behavior.transform, initialTransform);
			}
		};
		const observer = new ResizeObserver(resize);
		observer.observe(svg);
		resize();
		ready = true;
		return () => {
			observer.disconnect();
			d3.select(svg).on('.zoom', null);
		};
	});
	const short = (n) => (n === 'Bogotá' ? 'Bogotá D.C.' : n);
</script>

<div class="atlas" aria-label="University map explorer">
	<div class="map-canvas">
		<svg
			bind:this={svg}
			viewBox="0 0 {W} {H}"
			role="img"
			aria-label="Geographic map of Colombian universities by city. Select a city marker or a city in the adjacent list."
		>
			<g transform={transform.toString()}>
				{#each geometry.features as country}<path
						d={path(country)}
						fill={country.properties.code === 'COL'
							? 'var(--map-land,#e7eeea)'
							: 'var(--map-neighbor,#f0f0e9)'}
						stroke="var(--map-border,#c9d4cf)"
						stroke-width={1 / transform.k}
					/>{/each}
				<text
					class="country-label"
					x={projection([-71.4, 3.7])[0]}
					y={projection([-71.4, 3.7])[1]}
					font-size={19 / Math.sqrt(transform.k)}>COLOMBIA</text
				>
				{#each [['VENEZUELA', -69.6, 8.6], ['ECUADOR', -77.6, -0.8], ['PERU', -73.9, -3.1], ['BRAZIL', -67, -1.6], ['PANAMA', -79, 8.6]] as [label, lon, lat]}<text
						class="neighbor-label"
						x={projection([lon, lat])[0]}
						y={projection([lon, lat])[1]}
						font-size={11 / Math.sqrt(transform.k)}
						text-anchor="middle">{label}</text
					>{/each}
				{#each [...summary.cities].sort((a, b) => b.n - a.n) as c (c.key)}{@const xy = point(c)}
					<g
						class="city-marker"
						role="button"
						tabindex="0"
						aria-label="Explore {c.name}: {c.universities.length} {c.universities.length===1?'university':'universities'}, {integer(
							c.n
						)} students"
						aria-pressed={selectedCity === c.key}
						onclick={(e) => {
							e.stopPropagation();
							chooseCity(c);
						}}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								chooseCity(c);
							}
						}}
						onmouseenter={() => enter(c)}
						onmouseleave={() => (hover = null)}
						onfocus={() => enter(c)}
						onblur={() => (hover = null)}
					>
						{#if selectedCity===c.key}<circle cx={xy[0]} cy={xy[1]} r={units(markerRadius(c.n)+5)} fill="none" stroke="var(--text)" stroke-width={units(2)} />{/if}
						<circle
							cx={xy[0]}
							cy={xy[1]}
							r={units(markerRadius(c.n))}
							fill={mapColor(c[metric], metric, preferences.colorblind)}
							stroke={selectedCity === c.key ? 'var(--text)' : 'var(--text-2)'}
							stroke-width={units(selectedCity === c.key ? 2.5 : 1.5)}
							stroke-dasharray={c.n<30?`${units(3)} ${units(2)}`:undefined}
							opacity={selectedCity && selectedCity !== c.key ? 0.58 : 0.88}
						/>
						{#if c.universities.length > 1}<text
								class="city-count"
								x={xy[0]}
								y={xy[1] + units(4)}
								font-size={units(Math.max(10, Math.min(15, radius(c.n) * 0.7)))}
								text-anchor="middle">{c.universities.length}</text
							>{/if}
						{#if c.n > 300 || selectedCity === c.key || transform.k > 3.3}<text
								class="city-name"
								x={xy[0] + units(radius(c.n) + 7)}
								y={xy[1] + units(4)}
								font-size={units(12)}>{short(c.name)}</text
							>{/if}
						<title
							>{c.name}: {c.universities.length} {c.universities.length===1?'university':'universities'}, {integer(c.n)} students. Entry mean {decimal(
								c.entry
							)} /100, exit mean {decimal(c.pro)} /300, quartile change {signed(c.change)}.</title
						>
					</g>
				{/each}
			</g>
		</svg>
		<div class="map-top">
			<span class="map-label">Colombia</span>
		</div>
		<div class="zoom-buttons" role="group" aria-label="Map zoom">
			<button
				aria-label="Zoom in map"
				disabled={!ready || transform.k >= 12}
				onclick={() => zoom(1.5)}>+</button
			><span>{transform.k.toFixed(1)}×</span><button
				aria-label="Zoom out map"
				disabled={!ready || transform.k <= 1}
				onclick={() => zoom(1 / 1.5)}>−</button
			><button class="reset-map" aria-label="Reset map view" onclick={reset}>↺</button>
		</div>
		<div class="map-metric">
			<label
				>Score<select aria-label="Map color metric" bind:value={metric}
					>{#each Object.entries(MAP_METRICS) as [key, m]}<option value={key}>{m.label}</option
						>{/each}</select
				></label
			>
		</div>
		<div class="map-legend" title="Colors keep the same meaning when you filter. Scores beyond the legend use its end colors.">
 <strong>Mean · {config.unit}</strong><div class="color-scale" style:background={legendGradient}></div>
 <div class="legend-ticks"><span>≤ {legendNumber(config.domain[0])}</span><span>{metric==='change'?'0 · no change':legendNumber((config.domain[0]+config.domain[1])/2)}</span><span>≥ {legendNumber(config.domain[1])}</span></div>
 {#if metric==='change'}<p>− = lower exit rank · + = higher exit rank, not learning gain.</p>{/if}
 <div class="map-symbols"><span># inside = universities</span><span>Dashed = n &lt; 30</span></div>
 </div>
		<div class="map-instruction">Drag to pan · Ctrl/⌘ + scroll to zoom · Select a city for universities</div>
		{#if hover}<div class="map-tooltip" role="tooltip">
				<strong>{hover.name}</strong><span
					>{integer(hover.n)} students · {hover.universities.length} universities</span
				><span
					>Average {config.label.toLowerCase()}: {config.format(hover[metric])}</span
				>
				{#if hover.n<30}<span class="small-sample">Small group (n &lt; 30); interpret the mean cautiously.</span>{/if}
			</div>{/if}
	</div>
	<aside class="place-details" aria-label="Map selection details">
		<label class="list-sort">Sort {city?'universities':'cities'}<select aria-label="Sort map list" bind:value={listSort}><option value="n">Students · high to low</option><option value="entry">Entrance mean · high to low</option><option value="pro">Graduation mean · high to low</option></select></label>
		{#if city}
			<div class="detail-heading">
				<p class="eyebrow">Selected city</p>
				<button aria-label="Clear map selection" onclick={reset}>×</button>
				<h2>{short(city.name)}</h2>
				<p>{city.universities.length} {city.universities.length===1?'university':'universities'} · {integer(city.n)} students</p>
				{#if city.n<30}<p class="small-sample">Small group: fewer than 30 students. Interpret the mean cautiously.</p>{/if}
			</div>
			<div class="city-scores">
				<div>
					<small>Average entrance</small><strong>{decimal(city.entry)}<small>/100</small></strong><small>quartile {decimal(city.q11)}</small>
				</div>
				<div>
					<small>Average graduation</small><strong>{decimal(city.pro)}<small>/300</small></strong><small>quartile {decimal(city.qpro)}</small>
				</div>
			</div>
			<p class="list-label">Select a university</p>
			<div class="university-list">
				{#each listed as u}<button
						class:selected={selectedUniversity === u.id}
						aria-pressed={selectedUniversity === u.id}
						onclick={() => (selectedUniversity = u.id)}
						><strong>{u.name}</strong><span
							>{integer(u.n)} students · entry {decimal(u.entry)} · exit {decimal(u.pro)}{u.n<30?' · small group':''}</span
						></button
					>{/each}
			</div>
			{#if university && university.city === city.key}<div
					class="chosen-university"
					aria-live="polite"
				>
					<p class="eyebrow">University details</p>
					<h3>{university.name}</h3>
					<dl>
						<div>
							<dt>Average entrance score</dt>
							<dd>{decimal(university.entry)} /100 · quartile {decimal(university.q11)}</dd>
						</div>
						<div>
							<dt>Average graduation score</dt>
							<dd>{decimal(university.pro)} /300 · quartile {decimal(university.qpro)}</dd>
						</div>
						<div>
							<dt>Average quartile change</dt>
							<dd>{signed(university.change)}</dd>
						</div>
						<div>
							<dt>Students</dt>
							<dd>{integer(university.n)}</dd>
						</div>
					</dl>
					{#if university.n < 30}<p class="small-sample">
							Small group: fewer than 30 students.
						</p>{/if}<button
						class="primary"
						onclick={() => onrecords({ university: university.id, city: city.key })}
						>View {integer(university.n)} records →</button
					>
				</div>{:else}<button class="all-records" onclick={() => onrecords({ city: city.key })}
					>View {integer(city.n)} records →</button
				>{/if}
		{:else}<div class="detail-heading">
				
				<h2>Choose a city</h2>
				
			</div>
			<p class="list-label">Cities</p>
			<div class="city-list">
				{#each sortPlaces(summary.cities,listSort) as c}<button
						aria-label="Select city {c.name}"
						onclick={() => chooseCity(c)}
						><span
							><strong>{short(c.name)}</strong><small>{c.universities.length} {c.universities.length===1?'university':'universities'}{c.n<30?' · small group':''} · entry {decimal(c.entry)} · exit {decimal(c.pro)}</small
							></span
						><span>{integer(c.n)}<small>students</small></span></button
					>{/each}
			</div>{/if}
	</aside>
</div>
<div class="map-reading-key"><div class="size-key"><span>Students</span><svg viewBox="0 0 220 84" role="img" aria-label="Circle size legend: 100, 1,000 and 5,000 students, fixed across filters">{#each [100,1000,5000] as n,i}<circle cx={30+i*75} cy={66-radius(n)} r={radius(n)} fill="none" stroke="currentColor"/><text x={30+i*75} y="81" text-anchor="middle">{integer(n)}</text>{/each}</svg></div><p>Circle sizes and color anchors stay fixed across filters. Tiny groups use a minimum-size marker; dashed circles have fewer than 30 students. Locations identify university cities, not students’ homes.</p></div>
<details class="geography-note"><summary>ⓘ Map help &amp; sources</summary><ul><li>Bigger circle = more students. Number = universities.</li><li>Color shows the average for the students you selected.</li><li>Colors and the student-count size scale keep the same meaning when you filter.</li><li>Small groups are flagged; these are descriptive comparisons, not university effects.</li><li>Locations show university cities, not exact campuses.</li><li>Places: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> · Map: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>.</li></ul></details>

<style>
 .list-sort{display:grid;gap:6px;font-size:.68rem;color:var(--text-2);margin-bottom:20px}.list-sort select{font-size:.72rem;width:100%;min-width:0}.map-reading-key{display:flex;align-items:center;gap:20px;padding:14px 0;color:var(--text-2)}.map-reading-key p{font-size:.7rem;line-height:1.6;max-width:580px;margin:0}.size-key{display:flex;align-items:center;gap:10px;font-size:.7rem}.size-key svg{width:220px;height:84px;flex-shrink:0}.size-key text{fill:currentColor;font-size:11px}.map-symbols{flex-wrap:wrap}.map-instruction{background:var(--surface);padding:4px 7px;border-radius:5px;max-width:calc(100% - 30px)}@media(max-width:650px){.map-reading-key{align-items:flex-start;flex-direction:column;gap:8px}.map-reading-key p{font-size:.68rem}}
 .map-symbols{display:flex;gap:14px;font-size:.68rem;color:var(--text-2);margin-top:8px}
	.atlas {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 305px;
		border: 1px solid var(--border);
		border-radius: 16px;
		overflow: hidden;
		background: var(--surface);
		height: clamp(520px, calc(100svh - 130px), 700px);
		min-height: 0;
	}
	.map-canvas {
		position: relative;
		background: var(--map-water, #f5f8f7);
		min-height: 0;
		overflow: hidden;
	}
	.map-canvas svg {
		width: 100%;
		height: 100%;
		min-height: 0;
		display: block;
		touch-action: none;
		cursor: grab;
	}
	.map-canvas svg:active {
		cursor: grabbing;
	}
	.map-top {
		position: absolute;
		left: 22px;
		top: 22px;
		display: grid;
		gap: 7px;
		pointer-events: none;
	}
	.map-label {
		font-size: 0.62rem;
		letter-spacing: 0.13em;
		color: var(--accent);
		font-weight: 650;
	}
	.coverage {
		font-size: 0.7rem;
		color: var(--text-2);
	}
	.zoom-buttons {
		position: absolute;
		right: 18px;
		top: 20px;
		display: grid;
		gap: 4px;
		justify-items: center;
	}
	.zoom-buttons button {
		width: 34px;
		height: 34px;
		padding: 0;
		background: var(--surface);
		font-size: 1.1rem;
	}
	.zoom-buttons span {
		font-size: 0.65rem;
		color: var(--text-2);
		padding: 3px;
	}
	.reset-map {
		margin-top: 5px;
	}
	.map-metric {
		position: absolute;
		left: 22px;
		top: 80px;
	}
	.map-metric label {
		display: grid;
		gap: 5px;
		font-size: 0.65rem;
		color: var(--text-2);
	}
	.map-metric select {
		font-size: 0.73rem;
		max-width: 205px;
		background: var(--surface);
	}
	.country-label {
		fill: #6c8071;
		font-weight: 550;
		letter-spacing: 0.17em;
		pointer-events: none;
	}
	.neighbor-label {
		fill: #7a857a;
		letter-spacing: 0.1em;
		pointer-events: none;
	}
	.city-marker {
		cursor: pointer;
		outline: none;
	}
	.city-marker:focus-visible circle {
		stroke: var(--text);
		stroke-width: 3;
	}
	.city-name {
		fill: var(--text-2);
		paint-order: stroke;
		stroke: var(--map-water, #f5f8f7);
		stroke-width: 3px;
		stroke-linejoin: round;
		pointer-events: none;
	}
	.city-count {
		fill: #143642;
		paint-order: stroke;
		stroke: #ffffffb3;
		stroke-width: 2px;
		font-weight: 700;
		pointer-events: none;
	}
	.map-legend {
		position: absolute;
		left: 22px;
		bottom: 23px;
		width: 175px;
		background: color-mix(in oklab, var(--surface) 90%, transparent);
		padding: 12px;
		border-radius: 10px;
		pointer-events: none;
	}
	.map-legend strong {
		display: block;
		font-size: 0.62rem;
		font-weight: 500;
		line-height: 1.5;
	}
	.color-scale {
		height: 7px;
		border-radius: 4px;
		margin-top: 8px;
	}
	.legend-ticks {
		display: flex;
		justify-content: space-between;
		font-size: 0.6rem;
		margin: 6px 0;
		color: var(--text-2);
	}
	.map-legend p {
		font-size: 0.6rem;
		line-height: 1.6;
		color: var(--text-3);
		margin: 10px 0 0;
	}
	.map-instruction {
		position: absolute;
		right: 15px;
		bottom: 12px;
		color: var(--text-3);
		font-size: 0.59rem;
	}
	.map-tooltip {
		position: absolute;
		right: 65px;
		top: 22px;
		padding: 13px;
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 10px;
		display: grid;
		gap: 6px;
		box-shadow: 0 8px 30px #1232;
		font-size: 0.69rem;
		pointer-events: none;
		max-width: 260px;
		z-index: 3;
	}
	.place-details {
		border-left: 1px solid var(--border);
		padding: 23px;
		max-height: 100%;
		min-height: 0;
		overflow: auto;
		scrollbar-width: thin;
	}
	.detail-heading {
		position: relative;
	}
	.detail-heading > button {
		position: absolute;
		right: 0;
		top: -8px;
		border: 0;
		background: none;
		padding: 3px 6px;
		font-size: 1.1rem;
	}
	.detail-heading .eyebrow {
		font-size: 0.6rem;
		margin: 0 0 13px;
	}
	.detail-heading h2 {
		font-family: Georgia, serif;
		font-size: 1.7rem;
		font-weight: 400;
		line-height: 1.15;
		letter-spacing: -0.025em;
		margin: 0 0 15px;
	}
	.detail-heading > p:last-child {
		font-size: 0.76rem;
		line-height: 1.65;
		color: var(--text-2);
	}
	.city-scores {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 13px;
		padding: 15px 0;
		border-top: 1px solid var(--border);
		border-bottom: 1px solid var(--border);
		margin: 20px 0;
	}
	.city-scores > div {
		display: grid;
		gap: 8px;
	}
	.city-scores small {
		font-size: 0.58rem;
		color: var(--text-3);
	}
	.city-scores strong {
		font-family: Georgia, serif;
		font-weight: 400;
		font-size: 1.6rem;
		color: var(--accent);
	}
	.city-scores strong small {
		margin-left: 4px;
		font-family: system-ui;
	}
	.list-label {
		font-size: 0.62rem;
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--text-3);
		margin: 20px 0 10px;
	}
	.city-list,
	.university-list {
		display: grid;
		gap: 1px;
	}
	.city-list button {
		display: flex;
		justify-content: space-between;
		text-align: left;
		border: 0;
		border-radius: 0;
		border-bottom: 1px solid var(--border);
		padding: 12px 0;
		font-size: 0.77rem;
	}
	.city-list button > span {
		display: grid;
		gap: 5px;
	}
	.city-list button > span:last-child {
		text-align: right;
	}
	.city-list small {
		font-size: 0.61rem;
		color: var(--text-3);
	}
	.city-list strong {
		font-weight: 500;
	}
	.university-list {
		max-height: 235px;
		overflow: auto;
	}
	.university-list button {
		border: 0;
		border-bottom: 1px solid var(--border);
		border-radius: 0;
		padding: 12px 8px;
		text-align: left;
		display: grid;
		gap: 8px;
	}
	.university-list button.selected {
		background: color-mix(in oklab, var(--accent) 9%, var(--surface));
		border-left: 2px solid var(--accent);
	}
	.university-list strong {
		font-size: 0.65rem;
		line-height: 1.5;
		font-weight: 550;
	}
	.university-list span {
		font-size: 0.61rem;
		color: var(--text-2);
	}
	.chosen-university {
		margin-top: 22px;
		padding-top: 18px;
		border-top: 1px solid var(--border);
	}
	.chosen-university h3 {
		font-size: 0.75rem;
		line-height: 1.6;
	}
	.chosen-university .eyebrow {
		font-size: 0.6rem;
	}
	.chosen-university dl {
		font-size: 0.67rem;
		color: var(--text-2);
	}
	.chosen-university dl > div {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		margin: 13px 0;
	}
	.chosen-university dd {
		margin: 0;
		white-space: nowrap;
	}
	.chosen-university button,
	.all-records {
		font-size: 0.66rem;
		width: 100%;
		line-height: 1.6;
	}
	.all-records {
		margin-top: 20px;
	}
	.small-sample {
		font-size: 0.64rem;
		color: var(--text-3);
	}
	.geography-note {
		font-size: 0.66rem;
		line-height: 1.7;
		color: var(--text-3);
		margin: 12px 4px;
	}
	.geography-note a {
		color: var(--accent);
	}

 .map-canvas {--map-water:#f5f8f7;--map-land:#e7eeea;--map-neighbor:#f0f0e9;--map-border:#b5c5bb;}
 :global(html[data-theme='dark']) .map-canvas {--map-water:#172425;--map-land:#2c3e37;--map-neighbor:#2b302d;--map-border:#647a6e;}
 :global(html[data-theme='dark']) .country-label {fill:#92a99c;}
 :global(html[data-theme='dark']) .neighbor-label {fill:#8d9f94;}
 :global(html[data-theme='dark']) .city-name {fill:#edf5ef;}

	@media (max-width: 850px) {
		.atlas {
			height: auto;
			grid-template-columns: 1fr;
		}
		.map-canvas,
		.map-canvas svg {
			min-height: 520px;
			height: 520px;
		}
		.place-details {
			max-height: 410px;
			border-left: 0;
			border-top: 1px solid var(--border);
		}
		.city-list {
			grid-template-columns: 1fr 1fr;
			gap: 0 20px;
		}
		.map-top {
			left: 16px;
			top: 16px;
		}
		.map-metric {
			left: 16px;
			top: 70px;
		}
		.map-metric select {
			max-width: 190px;
		}
		.map-legend {
			width: 150px;
			left: 14px;
			bottom: 24px;
		}
		.map-tooltip {
			right: 60px;
			top: 130px;
		}
		.map-instruction {
			font-size: 0.64rem;
			left: 16px;
			right: auto;
			bottom: 8px;
		}
	}
</style>
