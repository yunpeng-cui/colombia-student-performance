<script>
	/**
	 * Stand-in for a view that is designed but not built yet. Shows the draft image if there is one.
	 * @type {{ title: string, question: string, img?: string, note?: string }}
	 */
	let { title, question, img = '', note = 'Draft · coming in Prototype V2' } = $props();
</script>

<figure class="ph">
	<figcaption>
		<span class="tag">{note}</span>
		<strong>{title}</strong>
		<span class="q">{question}</span>
	</figcaption>
	{#if img}
		<img src={img} alt="Design draft: {title}" loading="lazy" />
	{:else}
		<div class="empty">Visualization placeholder</div>
	{/if}
</figure>

<style>
	.ph {
		margin: 0;
		border: 1.5px dashed var(--border);
		border-radius: 12px;
		padding: 16px;
		display: grid;
		gap: 12px;
		background: var(--surface);
	}
	figcaption {
		display: grid;
		gap: 2px;
	}
	.tag {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-3);
	}
	.q {
		color: var(--text-2);
		font-size: 0.92rem;
	}
	img {
		width: 100%;
		height: auto;
		border-radius: 8px;
		background: #fff;
	}
	.empty {
		display: grid;
		place-items: center;
		min-height: 220px;
		border-radius: 8px;
		background: var(--surface-2);
		color: var(--text-3);
		font-size: 0.9rem;
	}
</style>
