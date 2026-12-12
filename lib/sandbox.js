'use strict';
// Synthetic unit simulation for staging ONLY. NOT a money/payment/production ledger.
const crypto=require('node:crypto'),auth=require('./user-auth');
const enabled=()=>auth.enabled()&&process.env.STAGING_FLOW==='true';
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
async function handle(req,res,route,db,send,readBody,getAdmin){
 if(!enabled())return send(res,403,{error:'Sandbox flow disabled'});
 if(req.method==='POST'&&!auth.sameOrigin(req))return send(res,403,{error:'Forbidden'});
 const isAdmin=route.startsWith('sandbox/admin/');const principal=isAdmin?await getAdmin(db,req):await auth.current(db,req);
 if(!principal)return send(res,401,{error:'Login required'});
 if(req.method==='POST'&&req.headers['x-csrf-token']!==principal.csrf)return send(res,403,{error:'Forbidden'});
 if(req.method==='GET'&&route==='sandbox/balance'){
  const r=await db.query('SELECT COALESCE(SUM(delta),0)::text AS units FROM sandbox_entries WHERE user_id=$1',[principal.id]);return send(res,200,{units:r.rows[0].units,unit:'TEST_UNITS'});
 }
 if(req.method==='GET'&&route==='sandbox/requests'){
  const r=await db.query('SELECT id,kind,units,status,created_at,reviewed_at FROM sandbox_requests WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',[principal.id]);return send(res,200,{requests:r.rows});
 }
 if(req.method==='POST'&&route==='sandbox/requests'){
  const b=await readBody(req);if(!b||!['deposit','withdraw'].includes(b.kind)||!Number.isInteger(b.units)||b.units<1||b.units>1000000||!uuid(b.requestKey))return send(res,400,{error:'Invalid test request'});
  const r=await db.query('INSERT INTO sandbox_requests(id,user_id,request_key,kind,units) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id,request_key) DO NOTHING RETURNING id,kind,units,status',[crypto.randomUUID(),principal.id,b.requestKey,b.kind,b.units]);
  if(!r.rowCount){const prior=await db.query('SELECT id,kind,units,status FROM sandbox_requests WHERE user_id=$1 AND request_key=$2',[principal.id,b.requestKey]);if(!prior.rowCount||prior.rows[0].kind!==b.kind||prior.rows[0].units!==b.units)return send(res,409,{error:'Request key already used with different details'});return send(res,200,{request:prior.rows[0],duplicate:true})}
  return send(res,201,{request:r.rows[0],duplicate:false});
 }
 if(req.method==='GET'&&route==='sandbox/admin/requests'){
  const r=await db.query("SELECT r.id,r.kind,r.units,r.status,r.created_at,u.username FROM sandbox_requests r JOIN app_users u ON u.id=r.user_id WHERE r.status='pending' ORDER BY r.created_at ASC LIMIT 100");return send(res,200,{requests:r.rows});
 }
 if(req.method==='POST'&&route==='sandbox/admin/review'){
  const b=await readBody(req);if(!b||!uuid(b.id)||!['approved','rejected'].includes(b.decision))return send(res,400,{error:'Invalid review'});
  const client=await db.connect();try{
   await client.query('BEGIN');const rr=await client.query('SELECT * FROM sandbox_requests WHERE id=$1 FOR UPDATE',[b.id]);if(!rr.rowCount){await client.query('ROLLBACK');return send(res,404,{error:'Request not found'})}const row=rr.rows[0];
   if(row.status!=='pending'){await client.query('ROLLBACK');return send(res,409,{error:'Request already reviewed'})}
   // Serialize reviews affecting the same user, even when the requests differ.
   await client.query('SELECT id FROM app_users WHERE id=$1 FOR UPDATE',[row.user_id]);
   if(b.decision==='approved'){
    const bal=await client.query('SELECT COALESCE(SUM(delta),0)::bigint AS units FROM sandbox_entries WHERE user_id=$1',[row.user_id]);
    if(row.kind==='withdraw'&&BigInt(bal.rows[0].units)<BigInt(row.units)){await client.query('ROLLBACK');return send(res,409,{error:'Insufficient test units'})}
    await client.query('INSERT INTO sandbox_entries(id,request_id,user_id,delta) VALUES($1,$2,$3,$4)',[crypto.randomUUID(),row.id,row.user_id,row.kind==='deposit'?row.units:-row.units]);
   }
   await client.query('UPDATE sandbox_requests SET status=$1,reviewed_at=now() WHERE id=$2',[b.decision,row.id]);await client.query('COMMIT');return send(res,200,{id:row.id,status:b.decision});
  }catch(e){try{await client.query('ROLLBACK')}catch{}throw e}finally{client.release()}
 }
 return send(res,404,{error:'Not found'});
}
module.exports={enabled,handle};
