<script>
 import {preferences} from '#lib/preferences.svelte.js';
</script>
<div class="chart-settings" role="group" aria-label="Chart display">
 <label><input type="checkbox" bind:checked={preferences.colorblind}/>Clear colors</label>
 <label><input type="checkbox" bind:checked={preferences.reducedMotion}/>Less motion</label>
</div>
<style>
.chart-settings{display:flex;align-items:center;gap:12px;color:var(--text-2);font-size:.73rem}label{display:flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer}input{margin:0;accent-color:var(--accent);width:14px;height:14px}
</style>
