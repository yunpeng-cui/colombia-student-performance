<script>
	import { onMount } from 'svelte';
	import * as d3 from 'd3';
	import UniversityMap from './UniversityMap.svelte';
	import SourceRecordTable from './SourceRecordTable.svelte';
	import { integer } from '#lib/cohort-math.js';
	let { students, universities, onreturn=()=>{} } = $props();
	const defaults = () => ({
		uni: 'all',
		city: 'all',
		program: 'all',
		programGroup: 'all',
		gender: 'all',
		school: 'all',
		stratum: 'all',
		internet: 'all',
		income: 'all',
		entryQ: 'all',
		exitQ: 'all',
		entryMin: '',
		entryMax: '',
		exitMin: '',
		exitMax: ''
	});
	const normalize = (s) =>
		String(s)
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toLowerCase();
	let places = $state(null),
		geometry = $state(null),
		records = $state([]),
		loading = $state(true),
		error = $state(''),
		view = $state('map'),
		query = $state(''),
		filtersOpen = $state(false),
		filters = $state(defaults()),
		selectedCity = $state(null),
		selectedUniversity = $state(null);
	let universityPlaces = $derived(new Map((places?.universities ?? []).map((u) => [u.id, u])));
	let programs = $derived([...new Set(records.map((r) => r.source.ACADEMIC_PROGRAM))].sort());
	let incomes = $derived([...new Set(records.map((r) => r.source.REVENUE))].sort());
	let programGroups = $derived([...new Set(students.map(d=>d.program))].sort());
	const filterNames = {uni:'University',city:'City',program:'Academic program',programGroup:'Program group',gender:'Gender',school:'High school',stratum:'Housing stratum',internet:'Internet',income:'Income',entryQ:'Entrance quartile',exitQ:'Graduation quartile',entryMin:'Entrance minimum /100',entryMax:'Entrance maximum /100',exitMin:'Graduation minimum /300',exitMax:'Graduation maximum /300'};
	function filterValue(key,value){
		if(key==='uni')return universities.find(u=>u.id===+value)?.name??value;
		if(key==='city')return places?.cities.find(c=>c.key===value)?.name??value;
		if(key==='gender')return value==='F'?'Female':'Male';
		if(key==='entryQ'||key==='exitQ')return `Q${value}`;
		return value==='unknown'?'Unknown':value;
	}
	let activeFilters=$derived(Object.entries(filters).filter(([,value])=>value!=='all'&&!noBound(value)).map(([key,value])=>({key,label:`${filterNames[key]}: ${filterValue(key,value)}`})));
	function removeFilter(key){filters[key]=defaults()[key];changed();}
	const noBound = (v) => v == null || v === '';
	let filtered = $derived(
		records.filter((r) => {
			const d = r.student,
				s = r.source,
				city = universityPlaces.get(d.uni)?.city;
			return (
				(!query || r.search.includes(normalize(query))) &&
				(filters.uni === 'all' || d.uni === +filters.uni) &&
				(filters.city === 'all' || city === filters.city) &&
				(filters.program === 'all' || s.ACADEMIC_PROGRAM === filters.program) &&
				(filters.programGroup === 'all' || d.program === filters.programGroup) &&
				(filters.gender === 'all' || s.GENDER === filters.gender) &&
				(filters.school === 'all' || s.SCHOOL_NAT === filters.school) &&
				(filters.stratum === 'all' ||
					(filters.stratum === 'unknown' ? d.stratum == null : d.stratum === +filters.stratum)) &&
				(filters.internet === 'all' || s.INTERNET === filters.internet) &&
				(filters.income === 'all' || s.REVENUE === filters.income) &&
				(filters.entryQ === 'all' || d.q11 === +filters.entryQ) &&
				(filters.exitQ === 'all' || d.qpro === +filters.exitQ) &&
				(noBound(filters.entryMin) || d.s11 / 5 >= +filters.entryMin) &&
				(noBound(filters.entryMax) || d.s11 / 5 <= +filters.entryMax) &&
				(noBound(filters.exitMin) || d.pro >= +filters.exitMin) &&
				(noBound(filters.exitMax) || d.pro <= +filters.exitMax)
			);
		})
	);
	let mapStudents = $derived(filtered.map((r) => r.student));
	let activeCount = $derived(
		Object.values(filters).filter((v) => v !== 'all' && !noBound(v)).length + (query ? 1 : 0)
	);
	let universityCount=$derived(new Set(filtered.map(r=>r.student.uni)).size);
	let cityCount = $derived(
		new Set(filtered.map((r) => universityPlaces.get(r.student.uni)?.city)).size
	);
	async function load() {
		loading = true;
		error = '';
		try {
			const [p, g, raw] = await Promise.all([
				d3.json('/data/university-places.json'),
				d3.json('/data/colombia-context.geojson'),
				d3.csv('/data/source-records.csv')
			]);
			places = p;
			geometry = g;
			if (raw.length !== students.length) throw Error('Source row count mismatch');
			records = raw.map((source, id) => {
				if (+source.G_SC !== students[id].pro) throw Error('Source score mismatch');
				return {
					id,
					source,
					student: students[id],
					search: normalize(Object.values(source).join(' '))
				};
			});
		} catch (e) {
			error = 'The map and original records could not be loaded. Please retry.';
		} finally {
			loading = false;
		}
	}
	onMount(load);
	function changed() {
		selectedCity = null;
		selectedUniversity = null;
	}
	function reset() {
		filters = defaults();
		query = '';
		changed();
	}
	function openRecords(selection) {
		if (selection.university != null) filters.uni = String(selection.university);
		if (selection.city) filters.city = selection.city;
		view = 'records';
	}
	export function selectUniversity(id) {
		selectCohort({university:id});
	}
	export function selectCohort({university,programGroup='all'}){
		reset();
		if(university!=null)filters.uni=String(university);
		filters.programGroup=programGroup;
		view='map';
	}
</script>

<div class="explorer atlas-explorer">
	<header class="explore-header">
		<div>
			<button class="back-story" onclick={onreturn}>← Return to the story</button>
			<h1>Explore the students.</h1>
			<p>Filters update the map and records together. Story chapter 1 filters are separate.</p>
		</div>
	</header>
	<div class="explore-toolbar">
		<div class="view-switch" role="tablist" aria-label="Exploration views">
			<button
				id="tab-map"
				role="tab"
				aria-selected={view === 'map'}
				aria-controls="explore-map"
				onclick={() => (view = 'map')}>Map</button
			><button
				id="tab-records"
				role="tab"
				aria-selected={view === 'records'}
				aria-controls="explore-records"
				onclick={() => (view = 'records')}>Records</button
			>
		</div>
		<button
			class="filter-toggle"
			aria-expanded={filtersOpen}
			aria-controls="cohort-filter-drawer"
			onclick={() => (filtersOpen = !filtersOpen)}
			>☷ Filters {activeCount ? `(${activeCount})` : ''}</button
		><label class="search"
			><span class="sr-only">Search original records</span><input
				type="search"
				aria-label="Search original records"
				placeholder="Search university, program, school…"
				bind:value={query}
				oninput={changed}
			/></label
		>
	</div>
	{#if loading}<div class="loading">
			Loading the university map and 12,411 source records…
		</div>{:else if error}<div class="empty-state" role="alert">
			<p>{error}</p>
			<button onclick={load}>Retry map and records</button>
		</div>{:else}
		<div class="cohort-summary" aria-live="polite">
			<span><strong>{integer(filtered.length)}</strong> students</span><span
				><strong>{universityCount}</strong> {universityCount===1?'university':'universities'}</span
			><span><strong>{cityCount}</strong> {cityCount===1?'city':'cities'}</span><span class="out-of"
				 title="Full cohort: 12,411 source records">/ 12,411</span
			>{#if activeCount}<button onclick={reset}>Clear filters ×</button>{/if}
		</div>
		{#if activeCount}<div class="active-filters" aria-label="Active exploration filters">
			{#if query}<button class="filter-chip" onclick={()=>{query='';changed();}} aria-label="Remove search: {query}" title="Search: {query}"><span>Search: {query}</span><b aria-hidden="true">×</b></button>{/if}
			{#each activeFilters as filter}<button class="filter-chip" onclick={()=>removeFilter(filter.key)} aria-label="Remove {filter.label}" title={filter.label}><span>{filter.label}</span><b aria-hidden="true">×</b></button>{/each}
		</div>{/if}
		<div class="explore-workspace">
			{#if filtersOpen}<aside
					class="filter-drawer"
					id="cohort-filter-drawer"
					aria-label="Filter original records"
				>
					<div class="filter-head">
						<h2>Filters</h2>
						<button aria-label="Close filters" onclick={() => (filtersOpen = false)}>×</button>
					</div>
					
					<div class="filter-fields">
						<label
							>City<select bind:value={filters.city} onchange={changed}
								><option value="all">All cities</option
								>{#each [...places.cities].sort((a, b) => a.name.localeCompare(b.name)) as c}<option
										value={c.key}>{c.name}</option
									>{/each}</select
							></label
						>
						<label
							>University<select bind:value={filters.uni} onchange={changed}
								><option value="all">All universities</option
								>{#each [...universities].sort((a, b) => a.name.localeCompare(b.name)) as u}<option
										value={String(u.id)}>{u.name}</option
									>{/each}</select
							></label
						>
						<label
							>Program group<select bind:value={filters.programGroup} onchange={changed}><option value="all">All program groups</option>{#each programGroups as group}<option value={group}>{group}</option>{/each}</select></label>
						<label
							>Academic program<select bind:value={filters.program} onchange={changed}
								><option value="all">All {programs.length} source programs</option
								>{#each programs as p}<option value={p}>{p}</option>{/each}</select
							></label
						>
						<div class="filter-pair">
							<label
								>Gender<select bind:value={filters.gender} onchange={changed}
									><option value="all">All</option><option value="F">Female</option><option
										value="M">Male</option
									></select
								></label
							><label
								>Housing stratum<select bind:value={filters.stratum} onchange={changed}
									><option value="all">All</option>{#each [1, 2, 3, 4, 5, 6] as s}<option
											value={String(s)}>{s}</option
										>{/each}<option value="unknown">Unknown</option></select
								></label
							>
						</div>
						<label
							>High school sector<select bind:value={filters.school} onchange={changed}
								><option value="all">All</option><option value="PUBLIC">Public</option><option
									value="PRIVATE">Private</option
								></select
							></label
						>
						<fieldset>
							<legend>Cohort quartile (Q1 bottom quarter, Q4 top)</legend>
							<div class="filter-pair">
								<label
									>Entrance<select bind:value={filters.entryQ} onchange={changed}
										><option value="all">All</option>{#each [1, 2, 3, 4] as q}<option value={String(q)}>Q{q}</option>{/each}</select
									></label
								><label
									>Graduation<select bind:value={filters.exitQ} onchange={changed}
										><option value="all">All</option>{#each [1, 2, 3, 4] as q}<option value={String(q)}>Q{q}</option>{/each}</select
									></label
								>
							</div>
						</fieldset>
						<fieldset>
							<legend>Entry subject mean /100</legend>
							<div class="filter-pair">
								<label
									>Minimum<input
										type="number"
										min="0"
										max="100"
										placeholder="0"
										bind:value={filters.entryMin}
										oninput={changed}
									/></label
								><label
									>Maximum<input
										type="number"
										min="0"
										max="100"
										placeholder="100"
										bind:value={filters.entryMax}
										oninput={changed}
									/></label
								>
							</div>
						</fieldset>
						<fieldset>
							<legend>University global score /300</legend>
							<div class="filter-pair">
								<label
									>Minimum<input
										type="number"
										min="0"
										max="300"
										placeholder="0"
										bind:value={filters.exitMin}
										oninput={changed}
									/></label
								><label
									>Maximum<input
										type="number"
										min="0"
										max="300"
										placeholder="300"
										bind:value={filters.exitMax}
										oninput={changed}
									/></label
								>
							</div>
						</fieldset>
						<label
							>Internet at home<select bind:value={filters.internet} onchange={changed}
								><option value="all">All</option><option>Yes</option><option>No</option></select
							></label
						>
						<label
							>Household income<select bind:value={filters.income} onchange={changed}
								><option value="all">All source categories</option>{#each incomes as income}<option
										>{income}</option
									>{/each}</select
							></label
						>
					</div>
					<button class="reset-filters" onclick={reset}>Reset all filters</button>
				</aside>{/if}
			{#if view === 'map'}<div role="tabpanel" id="explore-map" aria-labelledby="tab-map">
					{#if filtered.length}<UniversityMap
							students={mapStudents}
							referenceStudents={students}
							{places}
							{geometry}
							bind:selectedCity
							bind:selectedUniversity
							onrecords={openRecords}
						/>{:else}<div class="empty-state">
							<h2>No universities match these filters.</h2>
							<p>Try a wider score range or clear the filters.</p>
							<button onclick={reset}>Reset all filters</button>
						</div>{/if}
				</div>{:else}<div role="tabpanel" id="explore-records" aria-labelledby="tab-records">
					<SourceRecordTable records={filtered} sourceColumns={places.sourceWorkbookColumns} />
				</div>{/if}
		</div>
<details class="explore-footnote"><summary>ⓘ Quick help</summary><ul><li>Filters update the map and records together.</li><li>Quartiles put both exams on one scale: Q1 is the bottom quarter of this cohort, Q4 the top.</li><li>The map shows university cities, not students’ homes.</li><li>Open a record for scores, school and background details.</li></ul></details>
	{/if}
</div>

<style>
	.back-story{border:0;padding:0;background:transparent;color:var(--accent);font-size:.78rem}.active-filters{display:flex;flex-wrap:wrap;gap:7px;margin:-4px 0 16px}.filter-chip{display:inline-flex;align-items:center;gap:10px;max-width:100%;font-size:.7rem;background:var(--surface-2);padding:6px 10px;border-radius:20px}.filter-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:48ch}.filter-chip b{font-size:.9rem;font-weight:400}
	.explore-header {
		padding: 42px 0 25px;
	}
	.explore-header h1 {
		font-family: Georgia, serif;
		font-weight: 400;
		font-size: clamp(2.3rem, 4.2vw, 3.6rem);
		line-height: 1.06;
		letter-spacing: -0.04em;
		margin: 15px 0 20px;
	}
	.explore-header em {
		color: var(--accent);
	}
	.explore-header > div > p:last-child {
		font-size: 0.9rem;
		line-height: 1.7;
		color: var(--text-2);
		max-width: 700px;
		margin: 0;
	}
	.explore-header .eyebrow {
		font-size: 0.62rem;
	}
	.explore-toolbar {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 16px 0 0;
		flex-wrap: wrap;
	}
	.view-switch {
		display: flex;
		border: 1px solid var(--border);
		border-radius: 9px;
		padding: 3px;
		background: var(--surface-2);
		gap: 3px;
	}
	.view-switch button {
		border: 0;
		background: none;
		font-size: 0.76rem;
		padding: 9px 14px;
		color: var(--text-2);
	}
	.view-switch button[aria-selected='true'] {
		background: var(--surface);
		box-shadow: 0 1px 5px #1231;
		color: var(--accent);
		font-weight: 600;
	}
	.filter-toggle {
		font-size: 0.75rem;
		min-height: 38px;
	}
	.search {
		flex: 1;
		min-width: 180px;
	}
	.search input {
		width: 100%;
		font-size: 0.76rem;
		min-height: 38px;
	}
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
	}
	.cohort-summary {
		display: flex;
		align-items: center;
		gap: 18px;
		margin: 17px 0;
		color: var(--text-2);
		font-size: 0.73rem;
	}
	.cohort-summary strong {
		font-weight: 600;
		color: var(--accent);
	}
	.cohort-summary .out-of {
		color: var(--text-3);
		margin-left: auto;
		font-size: 0.67rem;
	}
	.cohort-summary button {
		border: 0;
		padding: 3px 0;
		color: var(--accent);
		font-size: 0.66rem;
	}
	.explore-workspace {
		position: relative;
	}
	.filter-drawer {
		position: absolute;
		top: 0;
		left: 0;
		width: 330px;
		max-width: 100%;
		max-height: min(680px, 80vh);
		overflow: auto;
		background: var(--surface);
		border: 1px solid var(--border);
		box-shadow: 10px 12px 40px #1233;
		border-radius: 14px;
		padding: 22px;
		z-index: 12;
		scrollbar-width: thin;
	}
	.filter-head {
		display: flex;
		align-items: start;
		justify-content: space-between;
		gap: 10px;
	}
	.filter-head h2 {
		font-size: 1rem;
		font-weight: 550;
		margin: 5px 0 12px;
	}
	.filter-head button {
		border: 0;
		background: none;
		padding: 0 4px;
		font-size: 1.2rem;
	}
	.filter-drawer > p {
		font-size: 0.71rem;
		line-height: 1.6;
		color: var(--text-2);
		margin: 0 0 20px;
	}
	.filter-fields {
		display: grid;
		gap: 16px;
	}
	.filter-fields label {
		display: grid;
		gap: 6px;
		font-size: 0.68rem;
		color: var(--text-2);
		min-width: 0;
	}
	.filter-fields select,
	.filter-fields input {
		font-size: 0.73rem;
		width: 100%;
		min-width: 0;
		padding: 8px;
	}
	.filter-pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 12px;
	}
	fieldset {
		border: 1px solid var(--border);
		border-radius: 9px;
		padding: 12px;
	}
	legend {
		font-size: 0.7rem;
		color: var(--text-2);
		padding: 0 5px;
	}
	.reset-filters {
		font-size: 0.75rem;
		width: 100%;
		margin-top: 22px;
		background: var(--surface-2);
	}
	.explore-footnote {
		font-size: 0.68rem;
		line-height: 1.7;
		color: var(--text-3);
		margin: 20px 0 45px;
		max-width: 950px;
	}
	.loading {
		padding: 80px 20px;
		color: var(--text-2);
		font-size: 0.9rem;
		text-align: center;
	}
	.empty-state {
		min-height: 450px;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
	}
	.empty-state h2 {
		font-size: 1.2rem;
	}
	.empty-state p {
		font-size: 0.85rem;
	}
	.empty-state button {
		font-size: 0.75rem;
	}
	@media (max-width: 650px) {
		.explore-header {
			padding: 30px 0 15px;
		}
		.explore-toolbar {
			gap: 8px;
		}
		.view-switch {
			flex: 1;
		}
		.view-switch button {
			flex: 1;
			font-size: 0.7rem;
			padding: 9px 10px;
		}
		.search {
			order: 4;
			flex-basis: 100%;
		}
		.cohort-summary {
			gap: 10px;
			flex-wrap: wrap;
			font-size: 0.64rem;
		}
		.cohort-summary .out-of {
			display: none;
		}
		.filter-drawer {
			width: 100%;
		}
		.explore-header > div > p:last-child {
			font-size: 0.83rem;
		}
	}
</style>
