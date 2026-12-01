import {put,list} from '@vercel/blob';
import {createHandler} from '../lib/consultation-handler.js';
import {sendLeadEmail} from '../lib/lead-email.js';
import {createPgStore} from '../lib/marketing/store-pg.js';
export default createHandler({
 ready:()=>Boolean(process.env.BLOB_READ_WRITE_TOKEN),
 count:async prefix=>(await list({prefix,limit:3})).blobs.length,
 save:async(pathname,record)=>put(pathname,JSON.stringify(record,null,2),{access:'private',addRandomSuffix:false,contentType:'application/json'}),
 notify:async record=>{
  const result=await sendLeadEmail(record,{apiKey:process.env.RESEND_API_KEY,to:process.env.LEAD_NOTIFY_TO,from:process.env.LEAD_NOTIFY_FROM});
  if(result.skipped)console.warn('Lead email skipped:',result.skipped);
 },
 // Counts the lead against the marketing video it came from (shown on the dashboard).
 track:async record=>{if(process.env.DATABASE_URL)await createPgStore(process.env.DATABASE_URL).addLead(record.source_video,record.reference);}
});
