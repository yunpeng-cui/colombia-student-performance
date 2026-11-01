<script>
	import { tick } from 'svelte';
	import * as d3 from 'd3';
	import { integer, decimal } from '#lib/cohort-math.js';
	let { records, sourceColumns } = $props();
	let columnSet = $state('overview'),
		sortKey = $state('RECORD_ROW'),
		ascending = $state(true),
		page = $state(0),
		pageSize = $state(15),
		record = $state(null),
		dialog;
	const labels = {
		RECORD_ROW: 'Source row',
		UNIVERSITY: 'University',
		ACADEMIC_PROGRAM: 'Academic program',
		GENDER: 'Gender',
		STRATUM: 'Housing stratum',
		SCHOOL_NAT: 'High school sector',
		SCHOOL_NAME: 'High school',
		G_SC: 'University global score /300',
		PERCENTILE: 'National percentile',
		MAT_S11: 'High school math /100',
		CR_S11: 'High school reading /100',
		CC_S11: 'High school citizenship /100',
		BIO_S11: 'High school biology /100',
		ENG_S11: 'High school English /100',
		QR_PRO: 'Quantitative reasoning percentile',
		CR_PRO: 'Reading percentile',
		CC_PRO: 'Citizenship percentile',
		ENG_PRO: 'English percentile',
		WC_PRO: 'Writing percentile',
		FEP_PRO: 'Engineering module /300',
		REVENUE: 'Household income',
		EDU_MOTHER: "Mother's education",
		EDU_FATHER: "Father's education",
		INTERNET: 'Internet at home',
		COMPUTER: 'Computer at home',
		JOB: 'Work status',
		ENTRY_MEAN: 'Entry subject mean /100 (derived)'
	};
	const sets = {
		overview: ['UNIVERSITY', 'ACADEMIC_PROGRAM', 'GENDER', 'STRATUM', 'ENTRY_MEAN', 'G_SC'],
		entry: [
			'MAT_S11',
			'CR_S11',
			'CC_S11',
			'BIO_S11',
			'ENG_S11',
			'SCHOOL_NAME',
			'SCHOOL_NAT',
			'SCHOOL_TYPE'
		],
		exit: [
			'UNIVERSITY',
			'QR_PRO',
			'CR_PRO',
			'CC_PRO',
			'ENG_PRO',
			'WC_PRO',
			'FEP_PRO',
			'G_SC',
			'PERCENTILE'
		],
		background: [
			'STRATUM',
			'REVENUE',
			'EDU_MOTHER',
			'EDU_FATHER',
			'JOB',
			'INTERNET',
			'COMPUTER',
			'PEOPLE_HOUSE',
			'SCHOOL_NAME'
		],
		all: []
	};
	let columns = $derived(columnSet === 'all' ? sourceColumns : sets[columnSet]);
	const value = (r, k) => (k === 'ENTRY_MEAN' ? decimal(r.student.s11 / 5) : (r.source[k] ?? ''));
	let sorted = $derived(
		records.slice().sort((a, b) => {
			const va = value(a, sortKey),
				vb = value(b, sortKey);
			const comparison =
				va !== '' && vb !== '' && Number.isFinite(+va) && Number.isFinite(+vb)
					? +va - +vb
					: String(va).localeCompare(String(vb));
			return ascending ? comparison : -comparison;
		})
	);
	let safePage = $derived(Math.min(page, Math.max(0, Math.ceil(records.length / +pageSize) - 1)));
	function sort(key) {
		ascending = sortKey === key ? !ascending : true;
		sortKey = key;
		page = 0;
	}
	async function open(row) {
		record = row;
		await tick();
		dialog.showModal();
	}
	function download() {
		const fields = ['RECORD_ROW', ...sourceColumns];
		const csv = d3.csvFormat(
			sorted.map((r) => r.source),
			fields
		);
		const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
		const link = document.createElement('a');
		link.href = url;
		link.download = 'colombia-filtered-source-records.csv';
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}
</script>

<section class="source-table panel" aria-label="Original source records">
	<div class="panel-head">
		<div>
			<p class="eyebrow">Original workbook / One row per student</p>
			<h2>Read the source records</h2>
			<p>
				{integer(records.length)} matching rows · {sourceColumns.length} original fields. Values are preserved
				from Excel.
			</p>
		</div>
		<button class="download" onclick={download} disabled={!records.length}
			>Download filtered CSV ↓</button
		>
	</div>
	<div class="source-controls">
		<label
			>Columns to show<select bind:value={columnSet}
				><option value="overview">Readable overview</option><option value="entry"
					>High school exam</option
				><option value="exit">University exam</option><option value="background"
					>Household and school</option
				><option value="all">All original fields</option></select
			></label
		><label
			>Rows per page<select bind:value={pageSize} onchange={() => (page = 0)}
				><option value={15}>15</option><option value={30}>30</option><option value={50}>50</option
				></select
			></label
		><span>Click a column heading to sort. Open a row to inspect all original values.</span>
	</div>
	<div class="raw-scroll">
		<table>
			<thead
				><tr
					><th
						><button onclick={() => sort('RECORD_ROW')}
							>Source row {sortKey === 'RECORD_ROW' ? (ascending ? '↑' : '↓') : ''}</button
						></th
					>{#each columns as key}<th
							><button onclick={() => sort(key)}
								>{labels[key] ?? key}{sortKey === key ? (ascending ? ' ↑' : ' ↓') : ''}<small
									>{key === 'ENTRY_MEAN' ? 'Five entry subjects ÷ 5' : key}</small
								></button
							></th
						>{/each}</tr
				></thead
			><tbody
				>{#each sorted.slice(safePage * +pageSize, (safePage + 1) * +pageSize) as r (r.id)}<tr
						><td
							><button
								class="row-link"
								aria-label="Open source row {r.source.RECORD_ROW}"
								onclick={() => open(r)}>#{String(r.source.RECORD_ROW).padStart(5, '0')}</button
							></td
						>{#each columns as key}<td
								class:numeric={[
									'ENTRY_MEAN',
									'G_SC',
									'PERCENTILE',
									'MAT_S11',
									'CR_S11',
									'CC_S11',
									'BIO_S11',
									'ENG_S11',
									'QR_PRO',
									'CR_PRO',
									'CC_PRO',
									'ENG_PRO',
									'WC_PRO',
									'FEP_PRO'
								].includes(key)}>{value(r, key) === '' ? '—' : value(r, key)}</td
							>{/each}</tr
					>{/each}</tbody
			>
		</table>
		{#if !records.length}<p class="empty-state">
				No source records match. Try a wider group or reset the filters.
			</p>{/if}
	</div>
	<div class="pagination">
		<button disabled={safePage === 0} onclick={() => (page = safePage - 1)}>← Previous rows</button
		><span
			>{integer(safePage * +pageSize + (records.length ? 1 : 0))}–{integer(
				Math.min((safePage + 1) * +pageSize, records.length)
			)} of {integer(records.length)}</span
		><button
			disabled={(safePage + 1) * +pageSize >= records.length}
			onclick={() => (page = safePage + 1)}>Next rows →</button
		>
	</div>
	<p class="source-note">
		Source row is an added display label. The entry subject mean in the overview is derived; all
		fields in “All original fields” retain their source values. A dash represents an empty source
		cell. Entry scores and exit percentiles use different scales. “Unnamed: 9” is an empty column in
		the workbook.
	</p>
</section>
<dialog bind:this={dialog} onclose={() => (record = null)} aria-label="Complete source record">
	{#if record}<div class="record-header">
			<div>
				<p class="eyebrow">Original source row #{record.source.RECORD_ROW}</p>
				<h2>{record.source.UNIVERSITY}</h2>
				<p>{record.source.ACADEMIC_PROGRAM}</p>
			</div>
			<button aria-label="Close source record" onclick={() => dialog.close()}>×</button>
		</div>
		<dl>
			{#each sourceColumns as key}<div>
					<dt>{labels[key] ?? key}<small>{key}</small></dt>
					<dd>{record.source[key] === '' ? '— (empty source cell)' : record.source[key]}</dd>
				</div>{/each}
		</dl>{/if}
</dialog>

<style>
	.panel-head h2 {
		font-size: 1.15rem;
		font-weight: 550;
		margin: 5px 0 8px;
	}
	.eyebrow {
		font-size: 0.62rem;
		margin: 0;
	}
	.download {
		font-size: 0.72rem;
		white-space: nowrap;
	}
	.source-controls {
		display: flex;
		align-items: end;
		flex-wrap: wrap;
		gap: 14px;
		margin: 22px 0;
	}
	.source-controls label {
		display: grid;
		gap: 6px;
		font-size: 0.68rem;
		color: var(--text-2);
	}
	.source-controls select {
		font-size: 0.75rem;
	}
	.source-controls > span {
		font-size: 0.69rem;
		color: var(--text-3);
		max-width: 330px;
		line-height: 1.6;
		margin-left: auto;
	}
	.raw-scroll {
		overflow: auto;
		max-height: 640px;
		border: 1px solid var(--border);
		border-radius: 9px;
	}
	table {
		border-collapse: separate;
		border-spacing: 0;
		width: 100%;
		font-size: 0.72rem;
		font-variant-numeric: tabular-nums;
	}
	th {
		position: sticky;
		top: 0;
		background: var(--surface-2);
		text-align: left;
		z-index: 1;
		border-bottom: 1px solid var(--border);
		font-weight: 500;
	}
	th button {
		border: 0;
		background: none;
		border-radius: 0;
		padding: 12px;
		font-size: 0.68rem;
		text-align: left;
		min-width: 105px;
		line-height: 1.5;
	}
	th small {
		display: block;
		color: var(--text-3);
		font-size: 0.56rem;
		margin-top: 5px;
		font-weight: 400;
	}
	td {
		padding: 13px 12px;
		border-bottom: 1px solid var(--border);
		min-width: 90px;
		max-width: 230px;
		line-height: 1.65;
		vertical-align: top;
	}
	tbody tr:nth-child(even) {
		background: color-mix(in oklab, var(--surface-2) 50%, var(--surface));
	}
	tbody tr:hover {
		background: color-mix(in oklab, var(--accent) 6%, var(--surface));
	}
	.numeric {
		text-align: right;
	}
	.row-link {
		border: 0;
		padding: 0;
		background: none;
		color: var(--accent);
		font-size: 0.72rem;
	}
	.pagination {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		font-size: 0.72rem;
		margin: 20px 0 0;
	}
	.pagination button {
		font-size: 0.72rem;
	}
	.source-note {
		font-size: 0.65rem;
		color: var(--text-3);
		line-height: 1.7;
		margin: 18px 0 0;
	}
	dialog {
		position: fixed;
		inset: 0;
		margin: auto 20px auto auto;
		width: min(590px, calc(100vw - 40px));
		max-height: 85vh;
		border: 1px solid var(--border);
		border-radius: 16px;
		padding: 26px;
		color: var(--text);
		background: var(--surface);
		box-shadow: 0 30px 90px #1234;
	}
	dialog::backdrop {
		background: #122c3b55;
		backdrop-filter: blur(3px);
	}
	.record-header {
		display: flex;
		justify-content: space-between;
		align-items: start;
		gap: 15px;
		border-bottom: 1px solid var(--border);
		padding-bottom: 20px;
	}
	.record-header h2 {
		font-size: 1.1rem;
		line-height: 1.5;
		margin: 12px 0;
	}
	.record-header > button {
		font-size: 1.2rem;
		padding: 3px 10px;
	}
	.record-header p:last-child {
		font-size: 0.75rem;
		color: var(--text-2);
	}
	dl > div {
		display: grid;
		grid-template-columns: 1fr 1.2fr;
		gap: 18px;
		padding: 13px 0;
		border-bottom: 1px solid var(--border);
		font-size: 0.75rem;
		line-height: 1.7;
	}
	dt {
		color: var(--text-2);
	}
	dt small {
		display: block;
		font-size: 0.58rem;
		color: var(--text-3);
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	@media (max-width: 650px) {
		.panel-head {
			flex-wrap: wrap;
		}
		.source-controls > span {
			margin-left: 0;
		}
		.pagination {
			font-size: 0.63rem;
		}
		.pagination button {
			font-size: 0.64rem;
		}
		dialog {
			padding: 18px;
		}
	}
</style>
