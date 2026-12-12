'use strict';
// Run only against an expendable, dedicated test database. This script writes CMS content and login/session rows.
const assert=require('node:assert/strict');
if(!process.env.MFS_TEST_DATABASE_URL){console.error('Set MFS_TEST_DATABASE_URL to an isolated test database, never production.');process.exit(1)}
process.env.DATABASE_URL=process.env.MFS_TEST_DATABASE_URL;process.env.ADMIN_PASSWORD='test-only-password-123';process.env.SECURE_COOKIE='true';
const {database}=require('../lib/db'),handler=require('../api/[...route].js');
async function invoke(method,url,body,headers={}){let status,headersOut={},output;const res={setHeader:(k,v)=>headersOut[k.toLowerCase()]=v,set statusCode(v){status=v},end(s){output=JSON.parse(s)}};await handler({method,url,headers,body},res);return {status,headers:headersOut,body:output}}
(async()=>{const db=database();const original=await db.query('SELECT revision,content FROM site_content WHERE id=1');if(!original.rowCount)throw new Error('Run npm run db:init first against test database');try{
 await db.query('DELETE FROM admin_login_throttle');
 let r=await invoke('GET','/api/content');assert.equal(r.status,200);const originalContent=r.body;
 r=await invoke('POST','/api/login',{password:'wrong'});assert.equal(r.status,401);
 r=await invoke('POST','/api/login',{password:process.env.ADMIN_PASSWORD});assert.equal(r.status,200);assert.match(r.headers['set-cookie'],/; Secure/);const ck=r.headers['set-cookie'].split(';')[0],csrf=r.body.csrf,headers={cookie:ck,'x-csrf-token':csrf};
 r=await invoke('GET','/api/session',undefined,{cookie:ck});assert.equal(r.status,200);assert.equal(r.body.csrf,csrf);
 r=await invoke('PUT','/api/content',originalContent,{cookie:ck});assert.equal(r.status,403);
 r=await invoke('PUT','/api/content',{...originalContent,heroTitle:'PostgreSQL integration test'},headers);assert.equal(r.status,200);assert.equal(r.body.revision,originalContent.revision+1);
 r=await invoke('PUT','/api/content',originalContent,headers);assert.equal(r.status,409);
 r=await invoke('GET','/api/content');assert.equal(r.body.heroTitle,'PostgreSQL integration test');
 r=await invoke('POST','/api/logout',undefined,headers);assert.equal(r.status,200);r=await invoke('GET','/api/session',undefined,{cookie:ck});assert.equal(r.status,401);
 for(let i=0;i<5;i++){r=await invoke('POST','/api/login',{password:'wrong'});assert.equal(r.status,401)}r=await invoke('POST','/api/login',{password:'wrong'});assert.equal(r.status,429);
 console.log('PostgreSQL integration: content, login, session, CSRF, update, conflict, logout and throttle passed.');
 }finally{await db.query('UPDATE site_content SET revision=$1,content=$2::jsonb WHERE id=1',[original.rows[0].revision,JSON.stringify(original.rows[0].content)]);await db.query('DELETE FROM admin_login_throttle');await db.query('DELETE FROM admin_sessions');await db.end()}})().catch(e=>{console.error(e);process.exitCode=1});
