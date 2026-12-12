'use strict';
// Requires a disposable dedicated test database. Creates and deletes test user data.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
if(!process.env.MFS_TEST_DATABASE_URL)throw Error('Set MFS_TEST_DATABASE_URL to a disposable database; never staging or production.');
process.env.DATABASE_URL=process.env.MFS_TEST_DATABASE_URL;process.env.NODE_ENV='test';process.env.VERCEL_ENV='preview';process.env.STAGING_USER_AUTH='true';process.env.STAGING_FLOW='true';process.env.ADMIN_PASSWORD='test-only-admin-password';
const db=require('../lib/db').database(),handler=require('../api/[...route].js');
async function invoke(method,url,body,headers={}){let status,output,heads={};await handler({url,method,body,headers},{setHeader:(k,v)=>heads[k.toLowerCase()]=v,set statusCode(v){status=v},end:x=>{output=JSON.parse(x)}});return {status,body:output,headers:heads}}
(async()=>{let uid,adminSid;try{
 await db.query("DELETE FROM admin_login_throttle WHERE id IN ('global','staging-register-global')");
 const suffix=crypto.randomBytes(4).toString('hex');let r=await invoke('POST','/api/user/register',{name:'Synthetic User',username:'test'+suffix,email:'test'+suffix+'@example.invalid',phone:'013'+String(crypto.randomInt(0,1e8)).padStart(8,'0'),password:'synthetic-password-123',password2:'synthetic-password-123'});assert.equal(r.status,201);uid=r.body.user.id;const user={cookie:r.headers['set-cookie'].split(';')[0],'x-csrf-token':r.body.csrf};
 r=await invoke('POST','/api/login',{password:process.env.ADMIN_PASSWORD});assert.equal(r.status,200);adminSid=r.headers['set-cookie'].split(';')[0];const admin={cookie:adminSid,'x-csrf-token':r.body.csrf};
 r=await invoke('GET','/api/sandbox/balance',undefined,user);assert.equal(r.body.units,'0');
 r=await invoke('POST','/api/sandbox/requests',{kind:'deposit',units:-5,requestKey:crypto.randomUUID()},user);assert.equal(r.status,400);
 const key=crypto.randomUUID();r=await invoke('POST','/api/sandbox/requests',{kind:'deposit',units:100,requestKey:key},user);assert.equal(r.status,201);const id=r.body.request.id;
 r=await invoke('POST','/api/sandbox/requests',{kind:'deposit',units:100,requestKey:key},user);assert.equal(r.status,200);assert.equal(r.body.request.id,id);
 r=await invoke('POST','/api/sandbox/requests',{kind:'deposit',units:101,requestKey:key},user);assert.equal(r.status,409);
 r=await invoke('POST','/api/sandbox/admin/review',{id,decision:'approved'},user);assert.equal(r.status,401);
 const duplicateReviews=await Promise.all([invoke('POST','/api/sandbox/admin/review',{id,decision:'approved'},admin),invoke('POST','/api/sandbox/admin/review',{id,decision:'approved'},admin)]);assert.deepEqual(duplicateReviews.map(x=>x.status).sort(),[200,409]);
 r=await invoke('GET','/api/sandbox/balance',undefined,user);assert.equal(r.body.units,'100');
 const ids=[];for(let i=0;i<2;i++){r=await invoke('POST','/api/sandbox/requests',{kind:'withdraw',units:80,requestKey:crypto.randomUUID()},user);assert.equal(r.status,201);ids.push(r.body.request.id)}
 const results=await Promise.all(ids.map(id=>invoke('POST','/api/sandbox/admin/review',{id,decision:'approved'},admin)));assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
 r=await invoke('GET','/api/sandbox/balance',undefined,user);assert.equal(r.body.units,'20');
 const pending=ids.find((_,i)=>results[i].status===409);r=await invoke('POST','/api/sandbox/admin/review',{id:pending,decision:'rejected'},admin);assert.equal(r.status,200);
 r=await invoke('GET','/api/sandbox/requests',undefined,user);assert.equal(r.body.requests.length,3);
 process.env.VERCEL_ENV='production';r=await invoke('GET','/api/sandbox/balance',undefined,user);assert.equal(r.status,403);
 console.log('PASS: staging registration → synthetic deposit → admin approval → test balance → concurrent withdrawals → rejection; idempotency, CSRF, production gate.');
 }finally{if(uid)await db.query('DELETE FROM app_users WHERE id=$1',[uid]);if(adminSid){let hash=crypto.createHash('sha256').update(adminSid.slice(4)).digest('hex');await db.query('DELETE FROM admin_sessions WHERE id_hash=$1',[hash])}await db.query("DELETE FROM admin_login_throttle WHERE id IN ('global','staging-register-global')");await db.end()}})().catch(e=>{console.error(e);process.exitCode=1});
