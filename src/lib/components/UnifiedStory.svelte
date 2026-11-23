<script>
 import {onMount,tick} from 'svelte';
 import * as d3 from 'd3';
 import FilterBar from '#lib/components/FilterBar.svelte';
 import TransitionHeatmap from '#lib/components/TransitionHeatmap.svelte';
 import {pathFilterDefaults,filterPathStudents} from '#lib/path-cohort.js';
 import {transitionCells,moveSummary,matches,sameSelection} from '#lib/transitions.js';
 import {movementColor} from '#lib/cohort-math.js';
 import {analysis} from '#lib/adjustment.js';
 import {displaySample} from '#lib/display-sample.js';
 import {preferences} from '#lib/preferences.svelte.js';
 const shapes=[d3.symbolCircle,d3.symbolSquare,d3.symbolTriangle,d3.symbolDiamond,d3.symbolCross,d3.symbolStar];
 const dotShape=(d)=>d3.symbol().type(preferences.colorblind?shapes[(d.stratum??1)-1]:d3.symbolCircle).size(26.4)();
 import {storyFlow,ribbonPath} from '#lib/story-flow.js';
 import IncomingClass from '#lib/story2/components/IncomingClass.svelte';
 import StrataStrings from '#lib/components/StrataStrings.svelte';
 let beadStep=$state(0);
 let guideOpen=$state(true);
 onMount(()=>{const media=window.matchMedia('(max-width:800px)');const sync=()=>guideOpen=!media.matches;sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync);});
 const beadTitles=[
  'Different strata arrive with different entrance scores.',
  'A graduation-score gap remains in the full cohort.',
  'Within entrance quartiles, graduation-score gaps are smaller.'
 ];
 const beadCopy=[
  'First, compare housing strata at entrance. Each exam is standardized separately, with its cohort average at zero.',
  'Now add graduation scores. The strings span the lowest and highest group means with at least 50 students.',
  'Split graduation scores by entrance quartile. The gaps shrink, but a shared quartile does not mean identical starting scores.'
 ];
 let {students,universities,onexplore,oninspect=()=>{},detailOpen=false}=$props();
 let pinnedFlow=$state(null),hoveredFlow=$state(null);
 let activeFlow=$derived(stage===0?(hoveredFlow??pinnedFlow):pinnedFlow);
 const flowKey=(from,to)=>`${from}-${to}`;
 function selectSelection(selection){pinnedFlow=sameSelection(pinnedFlow,selection)?null:selection;}
 function selectFlow(from,to){selectSelection({kind:'cell',from,to});}
 function matchesFlow(d){return matches(d.q11,d.qpro,activeFlow);}
 let pathFilters=$state(pathFilterDefaults());
 let pathRows=$derived(filterPathStudents(students,pathFilters));
 let matrix=$derived(transitionCells(pathRows));
 let movement=$derived(moveSummary(pathRows));
 let filterGroups=$derived([
  {key:'school',label:'School type',options:['All','Public','Private'].map(value=>({value,label:value}))},
  {key:'stratum',label:'Stratum',options:['All','1','2','3','4','5','6','Unknown'].map(value=>({value,label:value}))},
  {key:'gender',label:'Gender',options:[{value:'All',label:'All'},{value:'F',label:'Female'},{value:'M',label:'Male'}]},
  {key:'program',label:'Program',options:['All',...new Set(students.map(d=>d.program))].map(value=>({value,label:value}))}
 ]);
 function resetPaths(){pathFilters=pathFilterDefaults();pinnedFlow=null;hoveredFlow=null;}
 function selectionName(selection){
  if(!selection)return '';
  if(selection.kind==='cell')return `Q${selection.from} → Q${selection.to}`;
  if(selection.kind==='from')return `Entrance Q${selection.q}`;
  if(selection.kind==='to')return `Graduation Q${selection.q}`;
  return {up:'Moved up',same:'Stayed in the same quartile',down:'Moved down'}[selection.dir];
 }
 let highlightedCount=$derived((stage===0?pathRows:students).filter(d=>matches(d.q11,d.qpro,activeFlow)).length);
 let stage=$state(0),root,helpOpen=$state(false),sector=$state('By type'),adjusted=$state(false);
 let all=$derived(analysis(students));
 let rows=$derived(sector==='All'||sector==='By type'?students:students.filter(d=>d.school===sector));
 let local=$derived(analysis(rows));
 let split=$derived(['Public','Private'].map(name=>{const data=students.filter(d=>d.school===name);return {name,model:analysis(data),entry:d3.mean(data.filter(d=>d.stratum!=null),d=>d.s11/5)};}));
 let series=$derived(sector==='By type'?split:[{name:sector,model:local,entry:d3.mean(rows.filter(d=>d.stratum!=null),d=>d.s11/5)}]);
 function exitMean(series,g){return adjusted?g.adjusted+series.model.full.b[1]*(meanEntry-series.entry):g.mean;}
 function closeHelp(){helpOpen=false;root.querySelector('.help-button')?.focus();}
 function inspectStudent(d){helpOpen=false;oninspect({kind:'student',student:d});}
 function inspectGroup(g,set=null){helpOpen=false;const members=(set?students.filter(d=>set.name==='All'||d.school===set.name):students).filter(d=>d.stratum===g.s);oninspect({kind:'group',title:`Housing stratum ${g.s}`,subtitle:'Group average',fields:[{label:'Students',value:g.n.toLocaleString()},{label:'High school type',value:set?.name??'All'},{label:'Entrance average · SABER 11',value:`${d3.mean(members,d=>d.s11/5).toFixed(1)} /100`},{label:'University exit average · SABER PRO',value:`${g.mean.toFixed(1)} /300`},...((stage===3||(stage===5&&adjusted))&&all.full?[{label:'Adjusted exit average · SABER PRO',value:`${(set?exitMean(set,g):g.adjusted).toFixed(1)} /300`},{label:'Compared at entrance score',value:`${meanEntry.toFixed(1)} /100`}]:[])]});}
 function keyAction(e,fn){if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}}


 let flow=$derived(storyFlow(pathRows));
 let sample=$derived(displaySample(students));
 let meanEntry=$derived(d3.mean(students.filter(d=>d.stratum!=null),d=>d.s11/5));
 let stayed=$derived((d3.mean(pathRows,d=>+(d.q11===d.qpro))??0)*100);
 let titles=$derived([
 pathRows.length?`${stayed.toFixed(0)}% of students finish in the quartile they entered.`:'No students match these filters.',
 'At graduation, wealthier strata score higher.',
 'That gap was already there at the entrance exam.',
 'After accounting for entrance scores, the estimated gap is much smaller.',
 'Within entrance quartiles, graduation-score gaps are smaller.',
 'Public and private high schools show the same pattern.',
 'Start support before the first lecture.'
 ]);
 const labels=['Student paths','Exit scores','Entrance scores','Similar entrants','Bead strings','School sectors','Early support'];
 const score=d3.scaleLinear().domain([60,260]).range([100,600]);
 const entry=d3.scaleLinear().domain([20,100]).range([100,600]);
 const groupY=s=>s==null?395:65+(s-1)*55;
 const jitter=(id,salt=1)=>{let h=Math.imul((id+1)^Math.imul(salt,0x9e3779b9),0x85ebca6b);h^=h>>>16;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296;};
 function pos(d){
  return [stage===2?entry(d.dotEntry):score(stage===3?d.dotExit-all.full.b[1]*(d.dotEntry-meanEntry):d.dotExit),groupY(d.stratum)+(jitter(d.id,3)-.5)*(d.stratum==null?10:30)];
 }
 function readingLine(){
  if(window.innerWidth>800)return window.innerHeight*.55;
  const graphic=root.querySelector('.graphic');
  const bottom=(parseFloat(getComputedStyle(graphic).top)||0)+graphic.offsetHeight;
  return Math.min(window.innerHeight-50,bottom+(window.innerHeight-bottom)/2);
 }
 async function go(i,substep=0){
  stage=i;if(i===4)beadStep=substep;
  await tick();
  root.querySelector('.chart-content')?.scrollTo({top:0,behavior:'instant'});
  const target=root.querySelector(i===4?`[data-bead-step="${substep}"]`:`[data-step="${i}"]`);
  if(!target)return;
  const box=target.getBoundingClientRect();
  window.scrollTo({top:window.scrollY+box.top+box.height/2-readingLine(),behavior:'instant'});
 }
 function explain(){oninspect(null);helpOpen=!helpOpen;}
 const methods=[
 ['Filters update both views in chart 1.', 'Each row starts at entrance; columns show graduation. Percentages add to 100% across a row.', 'Hover to preview; click to keep a highlight. Press Esc to clear.', 'Wider bands mean more students.', 'Q1 = bottom quarter; Q4 = top quarter.', 'The two exams rank students separately. Moving up is not a direct measure of learning.'],
 ['Farther right = higher graduation score.', 'Outlined circles show each stratum’s average.', 'Stratum describes the neighborhood, not household income.'],
 ['The same groups now show their entrance scores.', 'Farther right = a higher starting score.', 'The entrance and graduation exams use different scales.'],
 ['Compare students with similar entrance scores.', 'Dots shift to account for different starting scores.', 'The remaining gap is small. This comparison does not prove cause and effect.'],
 ['Housing stratum 1 is the lowest income area, 6 the highest. Bead size shows how many students.', 'Scores are in standard deviations from the cohort average, so both exams share one axis.', 'Step 3 splits the exit beads by starting quarter: among students who started alike, the strings are short.', 'Hollow beads have fewer than 50 students and are left out of the gap.', 'Hover or click a bead to follow one stratum across every row.'],
 ['Each point is a group’s average graduation score.', 'Actual = scores as recorded. Adjusted = compare similar entrants.', 'Public and private refer to high schools.', 'Groups with fewer than 50 students are hidden.'],
 ['Choose a university, program and entrance quarter.', 'Each dot here is one student.', 'Use starting scores to plan support, not predict a student’s future.']
 ];
 onMount(()=>{let frame;const update=()=>{frame=0;if(!root?.getClientRects().length)return;let closest=null,dist=Infinity;root.querySelectorAll('[data-step]').forEach(e=>{const r=e.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-readingLine());if(d<dist){closest=e;dist=d;}});if(closest){if(stage!==+closest.dataset.step)root.querySelector('.chart-content')?.scrollTo({top:0,behavior:'instant'});stage=+closest.dataset.step;if(stage===4)beadStep=+closest.dataset.beadStep;}};const scroll=()=>{if(!frame)frame=requestAnimationFrame(update);};window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);update();return()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);cancelAnimationFrame(frame);};});
</script>
<svelte:window onkeydown={(e)=>{if(e.key==='Escape'&&!detailOpen){pinnedFlow=null;hoveredFlow=null;if(helpOpen)closeHelp();}}} />
<div class="journey" bind:this={root}>
 <div class="narrative">{#each titles as title,i}{#if i===4}{#each beadTitles as beadTitle,j}<article data-step="4" data-bead-step={j}><span class="step-number">05 · {j+1} / 3</span><h2>{beadTitle}</h2><p>{beadCopy[j]}</p></article>{/each}{:else}<article data-step={i}><span class="step-number">0{i+1}</span><h2>{title}</h2>{#if i===0}<p>Q1 is the bottom quarter of this cohort; Q4 is the top. Movement tracks relative rank, not learning gained between exams.</p><a href="#evidence" onclick={(e)=>{e.preventDefault();go(1);}}>Follow the students ↓</a>{/if}{#if i===3}<p>Comparisons at a common entrance score describe an association. They do not establish what caused the remaining gap.</p>{/if}{#if i===6}<button class="primary" onclick={()=>onexplore()}>Explore all students →</button>{/if}</article>{/if}{/each}</div>
 <div class="graphic-column"><div class="graphic" id="evidence">
 <header><span>{labels[stage]}</span><button class="help-button" onclick={explain} aria-label="How to read this chart" aria-expanded={helpOpen} aria-controls="chart-help">ⓘ How to read this</button></header>
 <nav aria-label="Story chapters">{#each labels as label,i}<button aria-label={label} aria-current={stage===i?'step':undefined} class:active={stage===i} onclick={()=>go(i)}>{i+1}</button>{/each}<span>{stage+1} / 7</span></nav>
 <div class="scope-note" aria-live="polite">{#if stage===0}<span>Showing: {pathRows.length.toLocaleString()} students · filters apply to this chapter only</span>{:else if stage<5}<span>Showing: full cohort · {students.length.toLocaleString()} students · chapter 1 filters do not apply</span>{:else if stage===5}<span>Showing: {sector==='By type'?'full cohort, split by high-school type':sector==='All'?'full cohort':sector.toLowerCase()+' high schools'} · {rows.length.toLocaleString()} students</span>{:else}<span>Showing: the university and program selected below</span>{/if}</div>
 {#if activeFlow&&stage<4}<div class="selection-note" aria-live="polite"><span>{hoveredFlow&&stage===0?'Preview':'Highlighted'}: <strong>{selectionName(activeFlow)}</strong> · {highlightedCount.toLocaleString()} students{stage>0?' · averages still use the full cohort':''}</span>{#if pinnedFlow}<button onclick={()=>{pinnedFlow=null;hoveredFlow=null;}} aria-label="Clear selected student flow">Clear ×</button>{/if}</div>{/if}
  {#if stage>0&&stage<4}<div class="chart-legend" aria-label="Chart legend"><span title="Each dot represents about 10 students. Click for one example."><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="4" fill="var(--chart-accent)"/></svg>1 dot ≈ 10 students</span>{#if stage>0}<span title="Average for everyone in this stratum"><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="5" fill="var(--surface)" stroke="var(--text)" stroke-width="1.5"/></svg>Average</span>{/if}<button class="sample-count" onclick={explain} title="About these dot groups">{sample.length.toLocaleString()} dots ⓘ</button></div>{/if}
 <div class="chart-content">
 {#if stage===0}<div class="path-controls"><FilterBar bind:filters={pathFilters} groups={filterGroups} onreset={resetPaths}/><span class="path-count" aria-live="polite">{pathRows.length.toLocaleString()} students</span></div>
 <div class="path-summary" aria-label="Quartile movement">{#each movement as m}<button class:muted={activeFlow?.kind==='dir'&&activeFlow.dir!==m.dir} aria-pressed={pinnedFlow?.kind==='dir'&&pinnedFlow.dir===m.dir} title="{m.n.toLocaleString()} students" onclick={()=>selectSelection({kind:'dir',dir:m.dir})} onmouseenter={()=>hoveredFlow={kind:'dir',dir:m.dir}} onmouseleave={()=>hoveredFlow=null}><i style:color={m.dir==='same'?'var(--text-2)':`var(--${m.dir})`}>{m.dir==='up'?'▲':m.dir==='down'?'▼':'='}</i> <strong>{(m.share*100).toFixed(0)}%</strong> {m.dir}</button>{/each}</div>{/if}
 <details class="reading-guide" bind:open={guideOpen}><summary>Interaction &amp; color guide</summary>
 <p class="interaction-hint">{stage===0?'Hover a cell or band to trace a path. Click to keep it highlighted; Esc clears it.':stage<4?'Click a dot for an example student, or an outlined mean for stratum details.':stage===4?'Scroll through the three comparisons, or use the step buttons. Select a stratum to follow it across rows.':stage===5?'Switch Actual / Adjusted to compare starting-score differences. Click a mean for details.':'Choose a university and program. Click a student for details, then continue with this selection in Explore.'}</p>
 {#if stage===0}<div class="movement-key" aria-label="Quartile movement color legend"><span>Rank change:</span>{#each [-3,-2,-1,0,1,2,3] as change}<span><i style:background={movementColor(4,4+change)}></i>{change>0?'+':''}{change}</span>{/each}</div><p class="encoding-note">Color = direction; deeper shade = more quartiles crossed. Cell numbers = % within each entrance row; band width = students.</p>{/if}
 </details>
 <div class="linked-charts" class:single={stage!==0}>
 {#if stage===0}<div class="path-matrix"><TransitionHeatmap {...matrix} active={activeFlow} pinned={pinnedFlow} onhover={selection=>hoveredFlow=selection} onselect={selectSelection}/></div>{/if}
 <!-- Keep these marks mounted: the same groups move between every scene. -->
 <svg class:concealed={stage>3} viewBox="0 0 680 460" role="img" aria-label={titles[Math.min(stage,3)]}>
 <g class="scene path-scene" class:shown={stage===0} aria-hidden={stage!==0}>
 <text x="100" y="22" text-anchor="middle">Entrance</text><text x="580" y="22" text-anchor="middle">University exit</text>
 {#each flow.ribbons as r}<g class="flow-control" role="button" tabindex={stage===0?0:-1} aria-pressed={sameSelection(pinnedFlow,{kind:'cell',from:r.from,to:r.to})} aria-label="Highlight Q{r.from} to Q{r.to}: {r.n.toLocaleString()} students" onmouseenter={()=>hoveredFlow={kind:'cell',from:r.from,to:r.to}} onmouseleave={()=>hoveredFlow=null} onmousedown={(e)=>e.preventDefault()} onclick={()=>selectFlow(r.from,r.to)} onkeydown={(e)=>keyAction(e,()=>selectFlow(r.from,r.to))}><path class="flow-ribbon" class:selected={!!activeFlow&&matches(r.from,r.to,activeFlow)} d={ribbonPath(r)} fill={movementColor(r.from,r.to)} opacity={activeFlow?(matches(r.from,r.to,activeFlow)?.85:.07):.5}><title>Q{r.from} → Q{r.to}: {r.n.toLocaleString()} students · {(r.shareOfRow*100).toFixed(1)}% of entrance Q{r.from}</title></path></g>{/each}
 {#each flow.left as n}<rect x="99" y={n.y} width="16" height={n.h} fill="var(--text-2)"/><text x="88" y={n.y+n.h/2+5} text-anchor="end">Q{n.q}</text>{/each}
 {#each flow.right as n}<text x="628" y={n.y+n.h/2+5}>Q{n.q}</text>{/each}

 </g>
 <g class="scene" class:shown={stage>0&&stage<4} aria-hidden={stage===0||stage>3}>
 {#each [1,2,3,4,5,6] as s}<text x="84" y={groupY(s)+5} text-anchor="end">Stratum {s}</text>{/each}
 <text x="84" y="400" text-anchor="end">Unknown</text>
 {#each (stage===2?[20,40,60,80,100]:[80,120,160,200,240]) as t}<text x={stage===2?entry(t):score(t)} y="415" text-anchor="middle">{t}</text>{/each}
 <text x="350" y="449" text-anchor="middle">{stage===2?'Entry · SABER 11 /100':stage===3?'Adjusted exit · SABER PRO /300':'Exit · SABER PRO /300'}</text>
 </g>
 {#if stage>0&&stage<4}{#each sample as d(d.id)}{@const v=pos(d)}<g class="student" style:transform="translate({v[0]}px,{v[1]}px)"  fill={d.stratum==null?'var(--chart-muted)':`var(--s${d.stratum})`} opacity={matchesFlow(d)?(preferences.colorblind?1:.8):.08} data-flow={flowKey(d.q11,d.qpro)} data-student-id={d.id} data-group-size={d.groupSize} role="button" tabindex="0" aria-label="Show example student S{String(d.id+1).padStart(5,'0')}" onclick={()=>inspectStudent(d)} onkeydown={(e)=>keyAction(e,()=>inspectStudent(d))}><path d={dotShape(d)}/><title>{d.groupSize} students · Average entry {d.dotEntry.toFixed(1)} /100 · graduation {d.dotExit.toFixed(1)} /300. Click for one example student.</title></g>{/each}{/if}
 <g class="scene" class:shown={stage>0&&stage<4} aria-hidden={stage===0||stage>3}>{#each all.groups as g}<circle class="group-mean" style:transform="translate({stage===2?entry(d3.mean(students.filter(d=>d.stratum===g.s),d=>d.s11/5)):score(stage===3?g.adjusted:g.mean)}px,{groupY(g.s)}px)" r="6" fill="var(--surface)" stroke="var(--text)" stroke-width="2" role="button" tabindex={stage>0&&stage<4?0:-1} aria-label="Inspect stratum {g.s} average" onclick={()=>inspectGroup(g)} onkeydown={(e)=>keyAction(e,()=>inspectGroup(g))}><title>Stratum {g.s} · {stage===2?'Entrance average':stage===3?'Adjusted university exit average':'University exit average'}: {(stage===2?d3.mean(students.filter(d=>d.stratum===g.s),d=>d.s11/5):stage===3?g.adjusted:g.mean).toFixed(1)} · {g.n} students</title></circle>{/each}</g>
 </svg>
 </div>
 {#if stage===0&&!pathRows.length}<p class="path-empty">No matches. Try another filter or reset.</p>{/if}
 {#if stage===4}<div class="bead-strings"><StrataStrings {students} bind:step={beadStep} onstepchange={value=>go(4,value)}/></div>
 {:else if stage===5}
 <label class="school-select">Select school type<select bind:value={sector} aria-label="Select school type"><option value="All">All schools</option><option value="Private">Private school only</option><option value="Public">Public school only</option><option value="By type">By school type</option></select></label>
 <div class="comparison" role="group" aria-label="Exit-score comparison"><button class:active={!adjusted} aria-pressed={!adjusted} onclick={()=>adjusted=false} title="Observed university exit-score averages">Actual</button><button class:active={adjusted} aria-pressed={adjusted} onclick={()=>adjusted=true} title="Average university exit scores adjusted to a common entrance score">Adjusted</button></div>
 {#if sector==='By type'}<div class="school-legend"><span><i class="public"></i>Public</span><span><i class="private"></i>Private</span><button class="sample-info" title="Small groups (under 50 students) are hidden." aria-label="Small groups: fewer than 50 students are hidden">ⓘ</button></div>{/if}

 <svg class="school-chart" viewBox="0 0 680 350" role="img" aria-label="Average university exit exam score by housing stratum">
 <text x="75" y="22">Average exit · SABER PRO /300</text>
 {#each [140,160,180,200] as t}<text x="55" y={270-(t-130)*3+5} text-anchor="end">{t}</text><line class="grid" x1="75" x2="620" y1={270-(t-130)*3} y2={270-(t-130)*3}/>{/each}
 {#each [1,2,3,4,5,6] as stratum}<text x={95+(stratum-1)*100} y="320" text-anchor="middle">Stratum {stratum}</text>{/each}
 {#each series as set (set.name)}{#each set.model.groups as g (g.s)}{#if g.n>=50&&set.model.full}
 <g class="sector-mean" role="button" tabindex="0" aria-label="Inspect {set.name} schools stratum {g.s} average" onclick={()=>inspectGroup(g,set)} onkeydown={(e)=>keyAction(e,()=>inspectGroup(g,set))} style:transform="translate({95+(g.s-1)*100+(sector==='By type'?(set.name==='Public'?-7:7):0)}px,{270-(exitMean(set,g)-130)*3}px)" fill={sector==='By type'?(set.name==='Public'?'var(--group-a)':'var(--group-b)'):'var(--chart-accent)'} stroke="var(--surface)" stroke-width="2">
 {#if sector==='By type'&&set.name==='Private'}<rect x="-7" y="-7" width="14" height="14" rx="1"/>{:else}<circle r="7"/>{/if}
 <title>{set.name==='All'?'All schools':set.name+' high schools'} · Stratum {g.s}: {adjusted?'Adjusted':'Actual'} average university exit score {exitMean(set,g).toFixed(1)} /300 · {g.n} students</title></g>
 {:else if sector!=='By type'}<text x={95+(g.s-1)*100} y="270" text-anchor="middle">n &lt; 50</text>{/if}{/each}{/each}

 </svg>
 {:else if stage===6}<IncomingClass {students} {universities} oninspect={inspectStudent} {onexplore}/>{/if}
 {#if stage===3}<div class="stat" title="Gap between strata 6 and 1, before and after comparing similar entrants."><strong>{(all.groups[5].mean-all.groups[0].mean).toFixed(1)} → {(all.groups[5].adjusted-all.groups[0].adjusted).toFixed(1)} points</strong><span>Stratum 6–1 · actual → adjusted</span></div>{/if}
 </div>
 </div></div>
</div>
{#if helpOpen}<aside class="help-panel" id="chart-help" aria-labelledby="chart-help-title"><div class="help-head"><h2 id="chart-help-title">{labels[stage]}</h2><button onclick={closeHelp} aria-label="Close chart help">Close ×</button></div><div class="help-body">{#if stage>0&&stage<4}<ul><li><strong>1 dot ≈ 10 students.</strong> {students.length.toLocaleString()} students are included.</li><li>A dot sits at its group’s average score. Click it to meet one example student.</li><li>Group sizes vary. Click a dot for its exact count.</li></ul>{/if}<ul>{#each methods[stage] as tip}<li>{tip}</li>{/each}</ul><details><summary>About the data</summary><ul><li>12,411 engineering students in Colombia.</li><li>14 students have no recorded stratum; they appear as “Unknown” and are left out of stratum averages.</li><li>These comparisons show patterns, not what caused them.</li></ul></details></div></aside>{/if}
<style>
.reading-guide{margin:0 0 10px}.reading-guide summary{font-size:.7rem;color:var(--accent);cursor:pointer;margin-bottom:8px}.reading-guide .interaction-hint{margin-top:0}.reading-guide:not([open]) summary{margin-bottom:0}

.scope-note,.selection-note{font-size:.71rem;line-height:1.5;color:var(--text-2);margin:0 0 8px}.selection-note{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-left:3px solid var(--accent);background:var(--surface-2)}.selection-note button{font-size:.7rem;white-space:nowrap;padding:3px 6px}.interaction-hint,.encoding-note{font-size:.72rem;line-height:1.5;color:var(--text-2);margin:0 0 10px}.movement-key{display:flex;align-items:center;flex-wrap:wrap;gap:9px;font-size:.69rem;color:var(--text-2);margin:0 0 6px}.movement-key span{display:inline-flex;align-items:center;gap:4px}.movement-key i{width:13px;height:13px;border-radius:2px}.movement-key span:first-child{margin-right:4px}
.path-controls{display:flex;align-items:end;gap:12px;margin:0 0 10px;flex-wrap:wrap}.path-controls :global(.bar){gap:8px 12px}.path-controls :global(label){font-size:.7rem;max-width:145px}.path-controls :global(select),.path-controls :global(button){font-size:.72rem;max-width:145px;padding:4px 7px;min-height:30px}.path-count{margin-left:auto;font-size:.7rem;color:var(--text-2);white-space:nowrap;padding-bottom:7px}.path-summary{display:flex;gap:18px;margin-bottom:10px}.path-summary button{border:0;padding:0;background:transparent;color:var(--text-2);font-size:.74rem}.path-summary button[aria-pressed='true']{text-decoration:underline;text-underline-offset:4px}.path-summary strong{font-size:1.05rem;color:var(--text)}.path-summary i{font-style:normal}.path-summary .muted{opacity:.3}.linked-charts{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:12px;align-items:center}.linked-charts.single{display:block}.linked-charts>svg{min-width:0}.path-matrix{min-width:0}.path-scene text{font-size:20px}.path-matrix :global(svg){max-height:none}.path-empty{font-size:.8rem;color:var(--text-2)}
@media(max-width:800px){.path-controls{margin-bottom:5px}.path-controls :global(.bar){gap:5px 8px}.path-controls :global(label){font-size:.62rem;max-width:95px}.path-controls :global(select){max-width:95px;min-height:26px;font-size:.65rem}.path-summary{gap:12px;margin-bottom:5px}.path-summary strong{font-size:.85rem}.path-summary button{font-size:.65rem}.path-count{font-size:.6rem;padding:0}.linked-charts{gap:3px}.path-matrix :global(svg){max-height:30vh}}

.chart-legend{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;flex-shrink:0;margin:0 0 8px;color:var(--text-2);font-size:.72rem}.chart-legend>span{display:flex;align-items:center;gap:5px}.chart-legend svg{width:16px;height:16px;flex-shrink:0}.sample-count{margin-left:auto;border:0;background:transparent;color:var(--text-2);font-size:.7rem;padding:4px 0;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:3px}

.journey{display:grid;grid-template-columns:minmax(230px,.72fr) minmax(0,1.4fr);gap:clamp(30px,5vw,80px)}article{min-height:80vh;display:flex;flex-direction:column;justify-content:center;padding:65px 0}.step-number{font-size:.75rem;color:var(--accent)}h2{font:400 clamp(1.8rem,3vw,2.8rem)/1.13 Georgia,serif;letter-spacing:-.025em;margin:18px 0}.narrative article:last-child{min-height:100vh}article p{font-size:1rem;line-height:1.7;color:var(--text-2)}article a{font-size:.8rem;color:var(--accent)}article button{align-self:start}.graphic-column{min-width:0}.graphic{position:sticky;top:calc(var(--site-header-height) + 8px);margin-top:0;padding:16px 0;background:var(--surface);max-height:calc(100dvh - 100px);display:flex;flex-direction:column}.chart-content{overflow-y:auto;overscroll-behavior:contain;min-height:0;padding:0 2px 8px}.graphic header{display:flex;justify-content:space-between;align-items:center;gap:12px;color:var(--text-2);font-size:.78rem;border-bottom:1px solid var(--border);padding-bottom:12px}.help-button{font-size:.73rem;padding:6px 8px;border:0;background:var(--surface-2)}svg{width:100%;display:block;max-height:calc(100dvh - 330px)}svg text{fill:var(--text-2);font-size:15px}.concealed{display:none}.scene{opacity:0;pointer-events:none;transition:opacity .45s}.scene.shown{opacity:1;pointer-events:auto}.grid{stroke:var(--border);stroke-width:.6}.flow-control{cursor:pointer;outline:none!important;box-shadow:none!important}.flow-control:focus{outline:none!important;box-shadow:none!important}.flow-ribbon{stroke:transparent;stroke-width:1.5;transition:opacity .15s}.flow-ribbon.selected,.flow-control:focus-visible .flow-ribbon{stroke:var(--chart-accent)}.student,.group-mean,.sector-mean{pointer-events:auto;cursor:pointer}.student:focus{outline:none!important}.student:focus-visible path,.group-mean:focus-visible{outline:none!important;stroke:var(--text);stroke-width:1.5}.student,.group-mean,.sector-mean{transition:opacity .2s,transform 1.15s cubic-bezier(.22,.68,.23,1),fill .7s}.student{animation:dot-in .6s ease-out}@keyframes dot-in{from{opacity:0}}.key{font-size:.78rem;color:var(--text-2);margin:10px 0 12px}.stat{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--border)}.stat strong{font-size:1.3rem;color:var(--accent)}.stat span{font-size:.75rem;color:var(--text-2)}nav{display:flex;align-items:center;gap:8px;margin:12px 0}nav span{margin-left:auto;font-size:.7rem;color:var(--text-2)}nav button{border:0;font-size:.72rem;padding:6px 10px;color:var(--text-2);background:var(--surface-2)}nav button.active,.comparison button.active{background:var(--accent);color:var(--on-accent)}.bead-strings{padding-top:8px}.bead-strings :global(svg){max-height:calc(100dvh - 400px)}.school-chart{max-height:calc(100dvh - 430px)}.school-chart text{font-size:18px}.school-select{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin:8px 0 14px;font-size:.76rem;color:var(--text-2)}.school-select select{font-size:.78rem;min-width:190px}.sample-info{font-size:.82rem;padding:0 5px;border:0;background:transparent;color:var(--text-2)}.school-legend{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:.74rem;color:var(--text-2);margin:10px 0}.school-legend i{display:inline-block;width:9px;height:9px;margin-right:6px}.school-legend .public{background:var(--group-a);border-radius:50%}.school-legend .private{background:var(--group-b)}.comparison{display:flex;gap:8px;margin:12px 0}.comparison button{font-size:.73rem;padding:7px 10px}.help-panel{position:fixed;left:max(20px,calc((100vw - 1180px)/2));top:100px;bottom:24px;z-index:25;color:var(--text);background:var(--surface);border:1px solid var(--border);border-radius:16px;width:min(33vw,400px);max-height:calc(100dvh - 124px);padding:0;overflow:auto;box-shadow:0 20px 90px #0005}.help-head{position:sticky;top:0;background:var(--surface);display:flex;align-items:center;justify-content:space-between;padding:16px 24px;border-bottom:1px solid var(--border);gap:16px}.help-head h2{font:500 1.2rem/1.3 var(--font);margin:0}.help-head button{white-space:nowrap;font-size:.8rem}.help-body ul{padding-left:20px;margin:8px 0 16px}.help-body li{margin:8px 0}.help-body summary{cursor:pointer;color:var(--accent)}.help-body{padding:12px 24px 24px;line-height:1.75;font-size:.88rem;color:var(--text-2)}
@media(max-width:800px){.help-panel{left:12px;top:auto;bottom:8px;width:calc(100vw - 24px);height:calc(47dvh - 96px);max-height:40dvh}.help-head{padding:10px 16px}.help-body ul{padding-left:20px;margin:8px 0 16px}.help-body li{margin:8px 0}.help-body summary{cursor:pointer;color:var(--accent)}.help-body{padding:8px 16px 16px}.school-select select{font-size:.7rem;min-width:150px}.journey{display:flex;flex-direction:column;gap:0}.graphic-column{display:contents}.graphic{order:-1;top:var(--site-header-height);z-index:4;margin:0;padding:10px 0;max-height:calc(60dvh - (var(--site-header-height) - 78px));border-bottom:1px solid var(--border)}.graphic svg{max-height:30vh}.graphic :global(.insight-card .plot svg){max-height:20vh}.graphic :global(.insight-card .detail){min-height:0}article{min-height:75vh;padding:30px 0}h2{font-size:1.9rem}.key{font-size:.7rem;margin:6px 0}nav{margin:8px 0}.stat{padding:6px 0}.stat strong{font-size:1rem}}
</style>
