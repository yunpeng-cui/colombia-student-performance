<main>
	<p class="eyebrow">CS1710 Final Project · Yunpeng Cui &amp; Zhuoying Li</p>
	<h1>From SABER 11 to SABER PRO</h1>
	<p class="lede">
		How do 12,411 Colombian engineering students move between the high school exit exam and
		the university exit exam? Prototypes for coordinated views.
	</p>

	<ul class="cards">
		<li>
			<a href="/prototype-1">
				<strong>Prototype 1 · Quartile mobility</strong>
				<span>Linked transition heatmap and quartile belt (Q3.1.3)</span>
			</a>
		</li>
		<li>
			<a href="/prototype-2">
				<strong>Prototype 2 · Compare two groups</strong>
				<span>Two belts side by side, linked through a difference heatmap</span>
			</a>
		</li>
	</ul>

	<p class="source">
		Data: Delahoz-Dominguez, Zuluaga &amp; Fontalvo-Herrera (2020), <em>Dataset of academic
		performance evolution for engineering students</em>, Data in Brief 30, 105537.
	</p>
</main>

<style>
	main {
		max-width: 760px;
		margin: 0 auto;
		padding: 48px 16px;
	}
	.eyebrow {
		color: var(--text-3);
		font-size: 0.85rem;
		margin: 0;
	}
	h1 {
		margin: 4px 0 8px;
	}
	.lede {
		color: var(--text-2);
	}
	.cards {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 12px;
		margin: 28px 0;
	}
	.cards a {
		display: grid;
		gap: 2px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: 10px;
		text-decoration: none;
		color: var(--text);
	}
	.cards a:hover {
		border-color: var(--focus);
	}
	.cards span {
		color: var(--text-2);
		font-size: 0.92rem;
	}
	.source {
		font-size: 0.8rem;
		color: var(--text-3);
	}
</style>
