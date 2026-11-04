export const pathFilterDefaults = () => ({school:'All',stratum:'All',gender:'All',program:'All'});
// Keep the cohort's original quartile assignments when filters change.
export function filterPathStudents(students, filters) {
 return students.filter(d =>
  (filters.school==='All'||d.school===filters.school) &&
  (filters.stratum==='All'||(filters.stratum==='Unknown'?d.stratum==null:d.stratum===+filters.stratum)) &&
  (filters.gender==='All'||d.gender===filters.gender) &&
  (filters.program==='All'||d.program===filters.program));
}
