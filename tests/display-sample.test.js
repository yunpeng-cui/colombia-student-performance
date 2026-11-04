import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvParse, autoType } from 'd3';
import { displaySample } from '../src/lib/display-sample.js';

const students = csvParse(readFileSync(new URL('../static/data/students.csv', import.meta.url), 'utf8'), autoType).map((d,id)=>({...d,id}));
const raw = csvParse(readFileSync(new URL('../static/data/source-records.csv', import.meta.url), 'utf8'));

test('1,241 dots cover every student exactly once and keep each quartile path and stratum intact', () => {
 const dots = displaySample(students);
 assert.equal(dots.length, 1241);
 const ids = dots.flatMap(d=>d.memberIds);
 assert.equal(ids.length,12411);
 assert.equal(new Set(ids).size,12411);
 assert.deepEqual([...ids].sort((a,b)=>a-b),students.map(d=>d.id));
 for(const d of dots){
  assert.equal(d.groupSize,d.memberIds.length);
  assert.ok(d.memberIds.includes(d.id));
  assert.equal(+raw[d.id].G_SC,d.pro);
  const members=d.memberIds.map(id=>students[id]);
  for(const member of members){
   assert.equal(member.q11,d.q11);
   assert.equal(member.qpro,d.qpro);
   assert.equal(member.stratum,d.stratum);
  }
  assert.ok(Math.abs(d.dotEntry-members.reduce((n,s)=>n+s.s11/5,0)/members.length)<1e-9);
  assert.ok(Math.abs(d.dotExit-members.reduce((n,s)=>n+s.pro,0)/members.length)<1e-9);
 }
 const mean=(rows,field,weight)=>rows.reduce((n,d)=>n+d[field]*(weight?d[weight]:1),0)/(weight?12411:rows.length);
 assert.ok(Math.abs(mean(dots,'dotExit','groupSize')-mean(students,'pro'))<1e-9);
 assert.deepEqual(displaySample(students),dots);
});

test('small and empty selections retain all records without empty groups',()=>{
 assert.deepEqual(displaySample([]),[]);
 const rows=students.slice(0,17);
 const dots=displaySample(rows);
 assert.equal(dots.reduce((n,d)=>n+d.groupSize,0),rows.length);
 assert.ok(dots.every(d=>d.groupSize>0));
});
