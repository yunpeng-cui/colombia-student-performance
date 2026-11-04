<script>
 import {readStudentRecord} from '#lib/student-records.js';
 import {recordLabels} from '#lib/record-labels.js';
 import {universityName} from '#lib/cohort-math.js';
 let {detail=null,universities=[],onclose=()=>{}}=$props();
 let record=$state(null),error=$state('');
 let student=$derived(detail?.kind==='student'?detail.student:null);
 $effect(()=>{const d=student;record=null;error='';if(!d)return;let current=true;readStudentRecord(d).then(value=>{if(current)record=value;}).catch(()=>{if(current)error='Could not load more details.';});return()=>{current=false;};});
 const label=key=>recordLabels[key]??key.replaceAll('_',' ');
</script>
<svelte:window onkeydown={(e)=>{if(e.key==='Escape'&&detail)onclose();}}/>
{#if detail}<aside class="mark-details" aria-labelledby="mark-details-title">
 <header><h2 id="mark-details-title">{student?`Student S${String(student.id+1).padStart(5,'0')}`:detail.title}</h2><button aria-label="Close point details" onclick={onclose}>Close ×</button></header>
 <div class="body">
 {#if student}
 {#if student.groupSize}<ul class="example-note"><li><strong>One example from {student.groupSize} students.</strong></li><li>These details belong to this student only.</li></ul>{/if}
 <p class="university">{record?.UNIVERSITY??universityName(universities,student.uni)}</p><p>{record?.ACADEMIC_PROGRAM??student.program}</p>
 <dl><div><dt>Entrance score</dt><dd>{(student.s11/5).toFixed(1)} /100 · Q{student.q11}</dd></div><div><dt>Graduation score</dt><dd>{student.pro} /300 · Q{student.qpro}</dd></div><div><dt>Housing stratum</dt><dd>{student.stratum??'Unknown'}</dd></div><div><dt>High school type</dt><dd>{student.school}</dd></div><div><dt>Gender</dt><dd>{student.gender==='F'?'Female':student.gender==='M'?'Male':student.gender}</dd></div></dl>
 {#if record}<details><summary>More details</summary><dl>{#each Object.entries(record) as [key,value]}<div><dt>{label(key)}</dt><dd>{value||'—'}</dd></div>{/each}</dl></details>
 {:else}<p role="status">{error||'Loading details…'}</p>{/if}
 {:else}<p>{detail.subtitle??'Group average'}</p><dl>{#each detail.fields as field}<div><dt>{field.label}</dt><dd>{field.value}</dd></div>{/each}</dl>{/if}
 </div>
</aside>{/if}
<style>
.mark-details{position:fixed;z-index:26;left:max(20px,calc((100vw - 1180px)/2));top:100px;bottom:24px;width:min(33vw,400px);background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:14px;overflow:auto;box-shadow:0 14px 55px #0003}header{position:sticky;top:0;display:flex;gap:12px;align-items:center;justify-content:space-between;background:var(--surface);padding:16px 20px;border-bottom:1px solid var(--border)}h2{font-size:1rem;margin:0;font-weight:600}header button{white-space:nowrap;font-size:.74rem;padding:7px}.body{padding:4px 20px 22px;font-size:.83rem;line-height:1.6;color:var(--text-2)}.example-note{padding-left:18px;margin:16px 0}.example-note li{margin:6px 0}.university{font-weight:600;color:var(--text)}dl{margin:16px 0}dl>div{display:grid;grid-template-columns:1fr 1.2fr;gap:12px;padding:9px 0;border-bottom:1px solid var(--border)}dt{font-size:.73rem;color:var(--text-2)}dd{margin:0;color:var(--text);overflow-wrap:anywhere}summary{cursor:pointer;color:var(--accent);padding:12px 0}@media(max-width:800px){.mark-details{left:12px;top:auto;bottom:8px;width:calc(100vw - 24px);height:calc(47dvh - 96px)}header{padding:10px 16px}.body{padding:4px 16px 16px}}
</style>
