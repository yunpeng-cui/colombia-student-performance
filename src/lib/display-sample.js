import {quadtree} from 'd3';
// Partition the cohort into small groups without mixing quartile paths or housing strata.
// Each mark uses group-average coordinates and retains one real student as its example.
export function displaySample(students) {
 if (!students.length) return [];
 const target = Math.min(students.length, Math.max(1, Math.round(students.length / 10)));
 const buckets = new Map();
 for (const d of students) {
  const key = `${d.q11}-${d.qpro}-${d.stratum ?? 'unknown'}`;
  if (!buckets.has(key)) buckets.set(key, []);
  buckets.get(key).push(d);
 }
 const cells = [...buckets.values()].map(rows => ({rows, quota: rows.length * target / students.length, count: Math.max(1, Math.floor(rows.length * target / students.length))}));
 const total = Math.max(target, cells.length);
 let allocated = cells.reduce((n,c) => n+c.count, 0);
 while (allocated < total) {
  const c = cells.filter(c=>c.count<c.rows.length).sort((a,b)=>(b.quota-b.count)-(a.quota-a.count))[0];
  c.count++; allocated++;
 }
 while (allocated > total) {
  const c = cells.filter(c=>c.count>1).sort((a,b)=>(b.count-b.quota)-(a.count-a.quota))[0];
  c.count--; allocated--;
 }
 const dots = [];
 for (const {rows,count} of cells) {
  const ordered = [...rows].sort((a,b)=>a.pro-b.pro || a.s11-b.s11 || a.id-b.id);
  // Keep each group close on both exams so averages retain the shape of the scores.
  const tree = quadtree().x(d=>d.s11/400).y(d=>d.pro/200).addAll(ordered);
  const remaining = new Set(ordered.map(d=>d.id));
  let cursor=0;
  for (let i=0; i<count; i++) {
   const size = Math.floor((i+1)*rows.length/count)-Math.floor(i*rows.length/count);
   while (!remaining.has(ordered[cursor].id)) cursor++;
   const seed=ordered[cursor], members=[];
   for(let j=0;j<size;j++){
    const member=tree.find(seed.s11/400,seed.pro/200);
    members.push(member);tree.remove(member);remaining.delete(member.id);
   }
   const centerEntry=members.reduce((n,d)=>n+d.s11/400,0)/members.length;
   const centerExit=members.reduce((n,d)=>n+d.pro/200,0)/members.length;
   const example=[...members].sort((a,b)=>(a.s11/400-centerEntry)**2+(a.pro/200-centerExit)**2-((b.s11/400-centerEntry)**2+(b.pro/200-centerExit)**2))[0];
   dots.push({...example, groupSize:members.length, memberIds:members.map(d=>d.id), dotEntry:members.reduce((n,d)=>n+d.s11/5,0)/members.length, dotExit:members.reduce((n,d)=>n+d.pro,0)/members.length});
  }
 }
 return dots.sort((a,b)=>a.id-b.id);
}
