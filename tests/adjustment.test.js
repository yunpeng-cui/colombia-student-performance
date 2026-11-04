import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as d3 from 'd3';
import {ols,analysis,relativeProgress} from '../src/lib/adjustment.js';
test('OLS recovers known entry and categorical effects',()=>{
 const rows=Array.from({length:120},(_,i)=>({s11:200+(i%10)*7,stratum:1+Math.floor(i/20),pro:0})).map(d=>({...d,pro:30+2*d.s11/5+3*(d.stratum-1)}));
 const model=ols(rows,true,true);assert.ok(Math.abs(model.b[1]-2)<1e-8);assert.ok(Math.abs(model.b[6]-15)<1e-8);assert.ok(Math.abs(model.r2-1)<1e-10);
});
test('cohort adjustment reproduces verified gap and incremental R squared',()=>{
 const rows=d3.csvParse(fs.readFileSync(new URL('../static/data/students.csv',import.meta.url),'utf8'),d3.autoType),a=analysis(rows);
 assert.equal(a.base.n,12397);assert.ok(Math.abs(a.extra-.09134935)<1e-6);
 assert.ok(Math.abs(a.groups[5].adjusted-a.groups[0].adjusted-1.6418296)<1e-5);
 const progress=relativeProgress(rows,rows);assert.ok(progress[0].change>0);assert.ok(progress[5].change<0);
});

test('opening flow preserves all students and quartile totals',async()=>{
 const {storyFlow}=await import('../src/lib/story-flow.js');
 const rows=d3.csvParse(fs.readFileSync(new URL('../static/data/students.csv',import.meta.url),'utf8'),d3.autoType),flow=storyFlow(rows);
 assert.equal(d3.sum(flow.ribbons,r=>r.n),rows.length);
 for(const node of flow.left){const ribbons=flow.ribbons.filter(r=>r.from===node.q);assert.ok(Math.abs(d3.sum(ribbons,r=>r.h)-node.dataHeight)<1e-8);assert.ok(ribbons.every(r=>r.y0>=node.y-1e-8&&r.y0+r.h<=node.y+node.h+1e-8));}
 for(const node of flow.right){const ribbons=flow.ribbons.filter(r=>r.to===node.q);assert.ok(Math.abs(d3.sum(ribbons,r=>r.h)-node.dataHeight)<1e-8);assert.ok(ribbons.every(r=>r.y1>=node.y-1e-8&&r.y1+r.h<=node.y+node.h+1e-8));}
});

test('exit dots belong to their selected origin/destination band',async()=>{
 const {storyFlow,terminalDots}=await import('../src/lib/story-flow.js');
 const rows=d3.csvParse(fs.readFileSync(new URL('../static/data/students.csv',import.meta.url),'utf8'),d3.autoType).map((d,id)=>({...d,id})),flow=storyFlow(rows),sample=rows.filter((d,i)=>i%16===0),points=terminalDots(sample,flow);
 assert.equal(points.size,sample.length);
 for(const d of sample){const point=points.get(d.id),ribbon=flow.byKey.get(d.q11+'-'+d.qpro);assert.ok(point[0]>510&&point[0]<600);assert.ok(point[1]>=ribbon.y1&&point[1]<=ribbon.y1+ribbon.h);}
 const ratios=flow.ribbons.map(r=>r.h/r.n);assert.ok(Math.max(...ratios)-Math.min(...ratios)<1e-10);
});
