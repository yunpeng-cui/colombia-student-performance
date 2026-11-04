import {csv} from 'd3';
let request;
export async function readStudentRecord(student){
 if(!request)request=csv('/data/source-records.csv').catch(error=>{request=null;throw error;});
 const rows=await request,record=rows[student.id];
 if(!record||+record.G_SC!==student.pro)throw Error('The source record could not be matched.');
 return record;
}
