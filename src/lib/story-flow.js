import {transitionCells} from './transitions.js';
export function storyFlow(students) {
 const matrix=transitionCells(students), scale=252/(students.length||1), gap=14, flowGap=4, order=[4,3,2,1];
 const occupied=matrix.cells.filter(c=>c.n>0);
 const nodes=(totals,side)=>{let y=55;return order.map(q=>{const dataHeight=(totals.get(q)||0)*scale, count=occupied.filter(c=>c[side]===q).length, h=dataHeight+Math.max(0,count-1)*flowGap;const n={q,y,h,dataHeight};y+=h+gap;return n;});};
 const left=nodes(matrix.fromTotals,'from'),right=nodes(matrix.toTotals,'to');
 const out=new Map(left.map(n=>[n.q,n.y])),into=new Map(right.map(n=>[n.q,n.y]));
 const ribbons=[...occupied].sort((a,b)=>b.from-a.from||b.to-a.to).map(c=>{const h=c.n*scale,y0=out.get(c.from);out.set(c.from,y0+h+flowGap);return {...c,h,y0};});
 for(const to of order)for(const r of ribbons.filter(r=>r.to===to).sort((a,b)=>b.from-a.from)){r.y1=into.get(to);into.set(to,r.y1+r.h+flowGap);}
 return {left,right,ribbons,byKey:new Map(ribbons.map(r=>[r.from+'-'+r.to,r])),flowGap};
}
export function ribbonPath(r){return `M115,${r.y0} C340,${r.y0} 340,${r.y1} 600,${r.y1} L600,${r.y1+r.h} C340,${r.y1+r.h} 340,${r.y0+r.h} 115,${r.y0+r.h} Z`;}

// Each origin/destination flow gets its own neatly spaced patch of dots inside its exit band.
export function terminalDots(sample, flow) {
 const positions=new Map();
 for(const ribbon of flow.ribbons){
  const members=sample.filter(d=>d.q11===ribbon.from&&d.qpro===ribbon.to);
  const rows=Math.max(1,Math.min(members.length,Math.floor(ribbon.h/5))), columns=Math.max(1,Math.ceil(members.length/rows));
  const pitch=Math.min(5.2,88/columns);
  members.forEach((d,i)=>{const column=Math.floor(i/rows),inColumn=Math.min(rows,members.length-column*rows),row=i%rows;positions.set(d.id,[600-(columns-column-.5)*pitch,ribbon.y1+(row+.5)*ribbon.h/inColumn]);});
 }
 return positions;
}
