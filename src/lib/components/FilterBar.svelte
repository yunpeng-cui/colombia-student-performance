<script>
	/**
	 * Shared filters (FILTERING: non matching students are removed and every view recomputes).
	 * filters is bound from the page, so changing a control updates page state directly.
	 * @type {{ filters: Record<string, string>, groups: { key: string, label: string, options: { value: string, label: string }[] }[], onreset?: () => void }}
	 */
	let { filters = $bindable(), groups, onreset = () => {} } = $props();
</script>

<div class="bar" role="group" aria-label="Filter students">
	{#each groups as g (g.key)}
		<label>
			<span>{g.label}</span>
			<select bind:value={filters[g.key]}>
				{#each g.options as o (o.value)}
					<option value={o.value}>{o.label}</option>
				{/each}
			</select>
		</label>
	{/each}
	<button type="button" onclick={onreset}>Reset all</button>
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 16px;
		align-items: end;
	}
	label {
		display: grid;
		gap: 3px;
		font-size: 0.78rem;
		color: var(--text-2);
	}
	select,
	button {
		font: inherit;
		font-size: 0.9rem;
		color: var(--text);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: 6px;
		padding: 5px 8px;
		min-height: 32px;
	}
	button {
		cursor: pointer;
		color: var(--text-2);
	}
	button:hover,
	select:hover {
		border-color: var(--focus);
	}
</style>
