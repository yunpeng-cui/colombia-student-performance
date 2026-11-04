import * as d3 from 'd3';
// OLS with an intercept, continuous entry score and categorical housing stratum.
export function ols(rows, adjusted = false, strata = false) {
 const data = rows.filter(d => Number.isFinite(d.s11) && Number.isFinite(d.pro) && d.stratum >= 1 && d.stratum <= 6);
 const X = data.map(d => [1, ...(adjusted ? [d.s11 / 5] : []), ...(strata ? [2,3,4,5,6].map(s => +(d.stratum === s)) : [])]);
 const k = 1 + +adjusted + (strata ? 5 : 0);
 if(data.length <= k) return null;
 const a = Array.from({length:k}, (_, i) => [...Array.from({length:k}, (_, j) => d3.sum(X, x => x[i]*x[j])), d3.sum(X, (x,n) => x[i]*data[n].pro)]);
 for(let i=0;i<k;i++) {
  let pivot=i; for(let j=i+1;j<k;j++) if(Math.abs(a[j][i])>Math.abs(a[pivot][i])) pivot=j;
  [a[i],a[pivot]]=[a[pivot],a[i]];
  if(Math.abs(a[i][i])<1e-9) return null;
  const v=a[i][i]; a[i]=a[i].map(z=>z/v);
  for(let j=0;j<k;j++) if(j!==i) { const v=a[j][i]; a[j]=a[j].map((z,n)=>z-v*a[i][n]); }
 }
 const b=a.map(r=>r[k]); const mean=d3.mean(data,d=>d.pro);
 const sst=d3.sum(data,d=>(d.pro-mean)**2);
 const predict=d=>b[0]+(adjusted?b[1]*d.s11/5:0)+(strata&&d.stratum>1?b[+adjusted+d.stratum-1]:0);
 return {b, n:data.length, r2:1-d3.sum(data,d=>(d.pro-predict(d))**2)/sst, predict};
}
export function analysis(rows) {
 const data=rows.filter(d=>d.stratum>=1&&d.stratum<=6);
 const base=ols(data,true), full=ols(data,true,true);
 const groups=[1,2,3,4,5,6].map(s=>{const g=data.filter(d=>d.stratum===s);return {s,n:g.length,mean:d3.mean(g,d=>d.pro), adjusted:full?.predict({s11:d3.mean(data,d=>d.s11),stratum:s}), residual:d3.mean(g,d=>d.pro-base.predict(d))};});
 return {base,full,groups,extra:full&&base?(full.r2-base.r2)*100:null};
}
export function relativeProgress(rows, reference) {
 const mi=d3.mean(reference,d=>d.s11), si=d3.deviation(reference,d=>d.s11), mo=d3.mean(reference,d=>d.pro), so=d3.deviation(reference,d=>d.pro);
 return [1,2,3,4,5,6].map(s=>{const g=rows.filter(d=>d.stratum===s);return {s,n:g.length,change:d3.mean(g,d=>(d.pro-mo)/so-(d.s11-mi)/si)};});
}
