<script>
	import * as d3 from 'd3';
	import StudentScatter from './StudentScatter.svelte';
	import UniversityView from './UniversityView.svelte';
	import SubjectGaps from './SubjectGaps.svelte';
	import MobilityView from './MobilityView.svelte';
	import StrataStrings from './StrataStrings.svelte';
	import ChartSettings from './ChartSettings.svelte';
	import {
		integer,
		decimal,
		signed,
		percent,
		studentId,
		universityName,
		regression
	} from '#lib/cohort-math.js';
	let { students, universities } = $props();
	const defaults = () => ({
		uni: 'all',
		school: 'all',
		stratum: 'all',
		gender: 'all',
		program: 'all',
		income: 'all',
		education: 'all',
		q11: 'all',
		move: 'all'
	});
	let filters = $state(defaults()),
		view = $state('students'),
		selected = $state(null),
		brushed = $state(null),
		page = $state(0),
		sort = $state('id'),
		scatter = $state();
	let filtered = $derived(
		students.filter(
			(d) =>
				(filters.uni === 'all' || d.uni === +filters.uni) &&
				(filters.school === 'all' || d.school === filters.school) &&
				(filters.stratum === 'all' || d.stratum === +filters.stratum) &&
				(filters.gender === 'all' || d.gender === filters.gender) &&
				(filters.program === 'all' || d.program === filters.program) &&
				(filters.income === 'all' ||
					(filters.income === 'unknown' ? d.income == null : d.income === +filters.income)) &&
				(filters.education === 'all' ||
					(filters.education === 'unknown'
						? d.edu_mom == null
						: d.edu_mom === +filters.education)) &&
				(filters.q11 === 'all' || d.q11 === +filters.q11) &&
				(filters.move === 'all' ||
					(filters.move === 'up'
						? d.qpro > d.q11
						: filters.move === 'down'
							? d.qpro < d.q11
							: d.qpro === d.q11))
		)
	);
	let brushedSet = $derived(brushed === null ? null : new Set(brushed));
	let records = $derived(
		(brushedSet === null ? filtered : filtered.filter((d) => brushedSet.has(d.id)))
			.slice()
			.sort((a, b) =>
				sort === 'id'
					? a.id - b.id
					: sort === 's11'
						? b.s11 - a.s11
						: sort === 'pro'
							? b.pro - a.pro
							: b.qpro - b.q11 - (a.qpro - a.q11)
			)
	);
	let focus = $derived(filtered.find((d) => d.id === selected));
	let fit = $derived(regression(filtered));
	let up = $derived(filtered.length ? d3.mean(filtered, (d) => +(d.qpro > d.q11)) : null);
	let safePage = $derived(Math.min(page, Math.max(0, Math.ceil(records.length / 10) - 1)));
	let activeCount = $derived(Object.values(filters).filter((v) => v !== 'all').length);
	const incomeLabels = [
		'',
		'Less than 1 minimum wage',
		'1–2 minimum wages',
		'2–3 minimum wages',
		'3–5 minimum wages',
		'5–7 minimum wages',
		'7–10 minimum wages',
		'10+ minimum wages'
	];
	const eduLabels = [
		'',
		'None / incomplete primary',
		'Primary / incomplete secondary',
		'Secondary',
		'Technical / incomplete degree',
		'Professional degree',
		'Postgraduate'
	];
	function changed() {
		selected = null;
		brushed = null;
		page = 0;
		scatter?.clearBrush();
	}
	function reset() {
		filters = defaults();
		changed();
	}
	function inspect(id) {
		selected = id;
	}
	export function selectUniversity(id) {
		filters = defaults();
		filters.uni = String(id);
		changed();
		view = 'students';
	}
	function exploreUniversity(id) {
		filters.uni = String(id);
		changed();
		view = 'students';
	}
</script>

<div class="explorer">
	<header class="explore-head">
		<p class="eyebrow">The data, at your pace</p>
		<h1>Find your own story.</h1>
		<p>
			Follow a student, compare universities, or ask how a pattern changes for a different group.
		</p>
	</header>
	<section class="filter-panel" aria-label="Explore filters">
		<div class="filter-heading">
			<strong>Your cohort <span class="pill">{activeCount} filters</span></strong><button
				onclick={reset}>Reset all filters</button
			>
		</div>
		<div class="filters">
			<label
				>University<select bind:value={filters.uni} onchange={changed}
					><option value="all">All universities</option
					>{#each [...universities].sort((a, b) => a.name.localeCompare(b.name)) as u}<option
							value={String(u.id)}>{u.name}</option
						>{/each}</select
				></label
			>
			<label
				>Program<select bind:value={filters.program} onchange={changed}
					><option value="all">All programs</option
					>{#each ['Industrial', 'Civil', 'Mechanical', 'Chemical', 'Electronic', 'Other'] as p}<option
							value={p}>{p}</option
						>{/each}</select
				></label
			>
			<label
				>High school sector<select bind:value={filters.school} onchange={changed}
					><option value="all">All sectors</option><option>Public</option><option>Private</option
					></select
				></label
			>
			<label
				>Housing stratum<select bind:value={filters.stratum} onchange={changed}
					><option value="all">All strata</option>{#each [1, 2, 3, 4, 5, 6] as s}<option
							value={String(s)}>Stratum {s}</option
						>{/each}</select
				></label
			>
			<label
				>Gender<select bind:value={filters.gender} onchange={changed}
					><option value="all">All students</option><option value="F">Female</option><option
						value="M">Male</option
					></select
				></label
			>
			<label
				>Entry quartile<select bind:value={filters.q11} onchange={changed}
					><option value="all">All starting points</option>{#each [1, 2, 3, 4] as q}<option
							value={String(q)}>Q{q}</option
						>{/each}</select
				></label
			>
			<label
				>Quartile move<select bind:value={filters.move} onchange={changed}
					><option value="all">All paths</option><option value="up">Moved up</option><option
						value="same">Stayed</option
					><option value="down">Moved down</option></select
				></label
			>
		</div>
		<details class="more-filters">
			<summary>More filters: income and parental education</summary>
			<div class="filters secondary">
				<label
					>Household monthly income<select bind:value={filters.income} onchange={changed}
						><option value="all">All income bands</option
						>{#each incomeLabels.slice(1) as label, i}<option value={String(i + 1)}>{label}</option
							>{/each}<option value="unknown">Unknown</option></select
					></label
				><label
					>Mother's education<select bind:value={filters.education} onchange={changed}
						><option value="all">All education levels</option
						>{#each eduLabels.slice(1) as label, i}<option value={String(i + 1)}>{label}</option
							>{/each}<option value="unknown">Unknown</option></select
					></label
				>
			</div>
		</details>
	</section>
	<div class="explore-stats" aria-live="polite">
		<div>
			<span>Students in view</span><strong
				>{integer(filtered.length)} <small>/ 12,411</small></strong
			>
		</div>
		<div>
			<span>Universities</span><strong>{new Set(filtered.map((d) => d.uni)).size}</strong>
		</div>
		<div>
			<span>Mean exit score</span><strong
				>{filtered.length ? decimal(d3.mean(filtered, (d) => d.pro)) : '—'}
				<small>/ 300</small></strong
			>
		</div>
		<div>
			<span>Moved up a quartile</span><strong>{up == null ? '—' : percent(up)}</strong>
		</div>
	</div>
	<div class="explore-tabs" role="tablist" aria-label="Exploration views">
		{#each [['students', 'Students'], ['universities', 'Universities'], ['flows', 'Quartile flows'], ['subjects', 'Subject gaps']] as [key, label]}<button
				role="tab"
				aria-selected={view === key}
				aria-controls="explore-{key}"
				id="tab-{key}"
				onclick={() => (view = key)}>{label}</button
			>{/each}
	</div>
	{#if !filtered.length}<div class="empty-state">
			<h3>No students match these filters.</h3>
			<p>Try a wider group or start again.</p>
			<button onclick={reset}>Reset all filters</button>
		</div>
	{:else if view === 'students'}
		<div role="tabpanel" id="explore-students" aria-labelledby="tab-students">
			<section class="panel">
				<div class="panel-head">
					<div>
						<h3>Two exams, one dot per student</h3>
						<p>Zoom into the cloud, select an area, or open an exact record in the table.</p>
					</div>
					<ChartSettings />
				</div>
				<StudentScatter
					bind:this={scatter}
					students={filtered}
					{selected}
					onselect={inspect}
					onbrush={(ids) => {
						brushed = ids;
						page = 0;
					}}
				/>
			</section>
			{#if focus}<aside
					class="student-detail panel"
					aria-label="Selected student details"
					aria-live="polite"
				>
					<div class="panel-head">
						<div>
							<p class="eyebrow">Student record / {studentId(focus)}</p>
							<h3>{universityName(universities, focus.uni)}</h3>
							<p>
								{focus.program} · {focus.gender === 'F' ? 'Female' : 'Male'} · {focus.school}
								high school · Stratum {focus.stratum ?? 'unknown'}
							</p>
						</div>
						<button aria-label="Close student details" onclick={() => (selected = null)}>×</button>
					</div>
					<div class="record-scores">
						<div>
							<span>SABER 11</span><strong>{decimal(focus.s11 / 5)} <small>/100</small></strong
							><span>Five-subject mean · Q{focus.q11}</span>
						</div>
						<span class="record-arrow">→</span>
						<div>
							<span>SABER PRO</span><strong>{focus.pro} <small>/300</small></strong><span
								>Global score · Q{focus.qpro}</span
							>
						</div>
						<div>
							<span>Quartile change</span><strong
								>{focus.qpro - focus.q11 > 0 ? '+' : ''}{focus.qpro - focus.q11}</strong
							><span>Fixed cohort quartiles</span>
						</div>
					</div>
					<div class="module-table data-table-wrap">
						<table class="data-table">
							<thead
								><tr
									><th>Subject</th><th class="num">Entry score /100</th><th class="num"
										>Exit national percentile</th
									></tr
								></thead
							><tbody
								>{#each [['Math / quantitative reasoning', 'mat11', 'qr'], ['Critical reading', 'cr11', 'cr'], ['Citizenship', 'cc11', 'cc'], ['English', 'eng11', 'eng'], ['Written communication', null, 'wc']] as [name, a, b]}<tr
										><td>{name}</td><td class="num">{a ? focus[a] : 'n.a.'}</td><td class="num"
											>{focus[b]}</td
										></tr
									>{/each}</tbody
							>
						</table>
					</div>
					<p class="chart-note">
						Income: {incomeLabels[focus.income] ?? 'unknown'} · Mother's education:
						{eduLabels[focus.edu_mom] ?? 'unknown'}. Row IDs are local display labels. Entry subject
						scores and exit percentiles use different scales.
					</p>
				</aside>{/if}
			<section class="panel student-table">
				<div class="panel-head">
					<div>
						<h3>Read the individual records</h3>
						<p>
							{integer(records.length)}
							{brushed === null ? 'matching' : 'area-selected'} records. Select a row to see its subject
							scores.
						</p>
					</div>
					{#if brushed !== null}<button
							onclick={() => {
								brushed = null;
								scatter?.clearBrush();
							}}>Clear area selection</button
						>{/if}
				</div>
				<div class="toolbar">
					<label
						>Sort student records<select bind:value={sort} onchange={() => (page = 0)}
							><option value="id">Record ID</option><option value="s11">Highest entry score</option
							><option value="pro">Highest exit score</option><option value="move"
								>Largest upward move</option
							></select
						></label
					>
				</div>
				<div class="data-table-wrap">
					<table class="data-table">
						<thead
							><tr
								><th>Record</th><th>University</th><th>Program</th><th class="num">Entry /100</th
								><th class="num">Exit /300</th><th>Path</th></tr
							></thead
						><tbody
							>{#each records.slice(safePage * 10, (safePage + 1) * 10) as d}<tr
									class:selected={selected === d.id}
									><td
										><button aria-label="Open student {studentId(d)}" onclick={() => inspect(d.id)}
											>{studentId(d)}</button
										></td
									><td class="uni-cell">{universityName(universities, d.uni)}</td><td
										>{d.program}</td
									><td class="num">{decimal(d.s11 / 5)}</td><td class="num">{d.pro}</td><td
										class="path">Q{d.q11} → Q{d.qpro}</td
									></tr
								>{/each}</tbody
						>
					</table>
					{#if !records.length}<p class="empty-state">
							No dots inside this area. Select a larger area or clear the selection.
						</p>{/if}
				</div>
				<div class="pagination">
					<button disabled={safePage === 0} onclick={() => (page = safePage - 1)}
						>← Previous students</button
					><span>{safePage + 1} / {Math.max(1, Math.ceil(records.length / 10))}</span><button
						disabled={(safePage + 1) * 10 >= records.length}
						onclick={() => (page = safePage + 1)}>Next students →</button
					>
				</div>
			</section>
		</div>
	{:else if view === 'universities'}<div
			role="tabpanel"
			id="explore-universities"
			aria-labelledby="tab-universities"
		>
			<UniversityView
				students={filtered}
				{universities}
				reference={students}
				onexplore={exploreUniversity}
			/>
		</div>
	{:else if view === 'subjects'}<div
			role="tabpanel"
			id="explore-subjects"
			aria-labelledby="tab-subjects"
		>
			<SubjectGaps students={filtered} reference={students} />
		</div>
	{:else}<div role="tabpanel" id="explore-flows" aria-labelledby="tab-flows">
			<section class="panel">
				<div class="panel-head">
					<div>
						<h3>Where does this group go?</h3>
						<p>Hover to link the views. Click a cell, ribbon, or quartile to pin it.</p>
					</div>
				</div>
				<MobilityView students={filtered} showFilters={false} />
			</section>
			<section class="panel">
				<div class="panel-head">
					<div>
						<h3>Compare the strata within this cohort</h3>
						<p>Switch stages and pin a housing stratum.</p>
					</div>
					<ChartSettings />
				</div>
				<StrataStrings students={filtered} />
			</section>
		</div>{/if}
	<p class="method">
		All filters apply across the exploration views. Quartile boundaries and subject standard
		deviations stay fixed to the full cohort. University residuals use the full-cohort regression.
		This is an observational cohort of engineering students, not a representative sample of all
		Colombian students.
	</p>
</div>

<style>
	.explore-head {
		padding: 58px 0 30px;
		max-width: 780px;
	}
	.explore-head h1 {
		font-family: Georgia, serif;
		font-weight: 400;
		font-size: clamp(2.5rem, 5vw, 4rem);
		letter-spacing: -0.04em;
		margin: 10px 0 15px;
	}
	.explore-head > p:last-child {
		font-size: 1rem;
		color: var(--text-2);
		line-height: 1.7;
		max-width: 650px;
	}
	.filter-panel {
		padding: 22px;
		background: var(--surface-2);
		border-radius: 16px;
	}
	.filter-heading {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20px;
		font-size: 0.9rem;
	}
	.filter-heading strong {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.filter-heading button {
		font-size: 0.73rem;
	}
	.filters {
		display: grid;
		grid-template-columns: 2fr repeat(3, 1fr);
		gap: 14px;
	}
	.filters label {
		display: grid;
		gap: 6px;
		font-size: 0.71rem;
		color: var(--text-2);
		min-width: 0;
	}
	.filters select {
		font-size: 0.77rem;
		width: 100%;
		min-width: 0;
		padding: 9px;
	}
	.more-filters {
		font-size: 0.73rem;
		color: var(--text-2);
		margin-top: 20px;
	}
	.more-filters summary {
		cursor: pointer;
	}
	.secondary {
		margin-top: 15px;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.explore-stats {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 20px;
		margin: 26px 0 35px;
		padding: 0 8px;
	}
	.explore-stats > div {
		display: grid;
		gap: 9px;
	}
	.explore-stats span {
		font-size: 0.69rem;
		color: var(--text-2);
	}
	.explore-stats strong {
		font-family: Georgia, serif;
		font-size: 1.9rem;
		color: var(--accent);
		font-weight: 400;
	}
	.explore-stats small {
		font-family: system-ui;
		font-size: 0.65rem;
		color: var(--text-3);
	}
	.explore-tabs {
		display: flex;
		gap: 6px;
		border-bottom: 1px solid var(--border);
		margin: 0 0 26px;
		overflow-x: auto;
	}
	.explore-tabs button {
		border: 0;
		border-radius: 0;
		background: transparent;
		white-space: nowrap;
		color: var(--text-2);
		padding: 13px 22px;
		font-size: 0.84rem;
		border-bottom: 3px solid transparent;
	}
	.explore-tabs button[aria-selected='true'] {
		color: var(--accent);
		border-bottom-color: var(--accent);
		font-weight: 650;
	}
	[role='tabpanel'] {
		display: grid;
		gap: 24px;
	}
	.record-scores {
		display: flex;
		align-items: center;
		gap: 30px;
		flex-wrap: wrap;
		padding: 18px 0 24px;
	}
	.record-scores > div {
		display: grid;
		gap: 7px;
	}
	.record-scores span {
		font-size: 0.72rem;
		color: var(--text-2);
	}
	.record-scores strong {
		font-family: Georgia, serif;
		font-size: 2.1rem;
		font-weight: 400;
		color: var(--accent);
	}
	.record-scores small {
		font-family: system-ui;
		font-size: 0.75rem;
		color: var(--text-3);
	}
	.record-arrow {
		font-size: 1.6rem !important;
	}
	.student-detail {
		border-color: var(--accent);
	}
	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 20px;
		gap: 10px;
		font-size: 0.73rem;
	}
	.pagination button {
		font-size: 0.72rem;
	}
	.uni-cell {
		max-width: 280px;
		min-width: 160px;
		font-size: 0.7rem;
	}
	.path {
		white-space: nowrap;
	}
	.method {
		font-size: 0.73rem;
		line-height: 1.7;
		color: var(--text-3);
		margin: 28px 5px 50px;
	}
	.module-table {
		max-width: 720px;
	}
	@media (max-width: 800px) {
		.filters {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.explore-stats {
			grid-template-columns: repeat(2, 1fr);
			row-gap: 25px;
		}
		.explore-tabs button {
			padding: 12px 15px;
			font-size: 0.75rem;
		}
		.record-scores {
			gap: 18px;
		}
		.explore-head {
			padding-top: 30px;
		}
		.filter-panel {
			padding: 16px;
		}
		.pagination button {
			font-size: 0.64rem;
		}
		.record-scores strong {
			font-size: 1.7rem;
		}
	}
</style>
