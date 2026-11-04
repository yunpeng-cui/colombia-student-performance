import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {csvParse,autoType} from 'd3';
import {filterPathStudents,pathFilterDefaults} from '../src/lib/path-cohort.js';
import {transitionCells,moveSummary,matches} from '../src/lib/transitions.js';
import {storyFlow} from '../src/lib/story-flow.js';
import {displaySample} from '../src/lib/display-sample.js';
const students=csvParse(readFileSync(new URL('../static/data/students.csv',import.meta.url),'utf8'),autoType).map((d,id)=>({...d,id}));

test('path filters keep original quartiles and reconcile matrix, ribbons and dot counts',()=>{
 const filters={...pathFilterDefaults(),school:'Public'};
 const rows=filterPathStudents(students,filters);
 assert.equal(rows.length,5846);
 assert.ok(rows.every(d=>d===students[d.id]));
 const matrix=transitionCells(rows),flow=storyFlow(rows),dots=displaySample(rows);
 assert.equal(matrix.cells.reduce((n,c)=>n+c.n,0),5846);
 assert.equal(dots.reduce((n,d)=>n+d.groupSize,0),5846);
 for(const c of matrix.cells){
  assert.equal(flow.byKey.get(`${c.from}-${c.to}`)?.n??0,c.n);
  const selection={kind:'cell',from:c.from,to:c.to};
  assert.equal(dots.filter(d=>matches(d.q11,d.qpro,selection)).reduce((n,d)=>n+d.groupSize,0),c.n);
 }
 assert.equal(moveSummary(rows).reduce((n,s)=>n+s.n,0),5846);
});

test('combined and empty filters are supported, and reset restores the full cohort',()=>{
 const filters={school:'Private',stratum:'6',gender:'F',program:'Chemical'};
 const expected=students.filter(d=>d.school==='Private'&&d.stratum===6&&d.gender==='F'&&d.program==='Chemical');
 assert.deepEqual(filterPathStudents(students,filters),expected);
 assert.equal(filterPathStudents(students,{...pathFilterDefaults(),stratum:'Unknown'}).length,14);
 assert.equal(filterPathStudents(students,{...filters,program:'No such program'}).length,0);
 assert.equal(filterPathStudents(students,pathFilterDefaults()).length,12411);
});
