'use strict';
// Dedicated disposable PostgreSQL only. This inserts/removes test user records and clears auth throttle rows.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
if(!process.env.MFS_TEST_DATABASE_URL){console.error('Set MFS_TEST_DATABASE_URL to a disposable test database, never production.');process.exit(1)}
process.env.DATABASE_URL=process.env.MFS_TEST_DATABASE_URL;process.env.STAGING_USER_AUTH='true';process.env.NODE_ENV='test';process.env.VERCEL_ENV='preview';process.env.SECURE_COOKIE='true';
const db=require('../lib/db').database(),handler=require('../api/[...route].js');
async function invoke(method,url,body,headers={}){let status,output,heads={};await handler({url,method,body,headers},{setHeader:(k,v)=>heads[k.toLowerCase()]=v,set statusCode(v){status=v},end:x=>{output=JSON.parse(x)}});return {status,body:output,headers:heads}}
(async()=>{let userId;const suffix=crypto.randomBytes(4).toString('hex'),user={name:'Test User',username:'test'+suffix,email:'test'+suffix+'@example.invalid',phone:'013'+String(crypto.randomInt(0,1e8)).padStart(8,'0'),password:'synthetic-password-123',password2:'synthetic-password-123'};try{
 await db.query("DELETE FROM admin_login_throttle WHERE id IN ('staging-login-global','staging-register-global')");
 let r=await invoke('GET','/api/user/config');assert.equal(r.body.enabled,true);
 r=await invoke('POST','/api/user/register',{...user,password:'short'});assert.equal(r.status,400);
 r=await invoke('POST','/api/user/register',user,{'sec-fetch-site':'cross-site'});assert.equal(r.status,403);
 r=await invoke('POST','/api/user/register',user);assert.equal(r.status,201);userId=r.body.user.id;assert.match(r.headers['set-cookie'],/HttpOnly/);assert.match(r.headers['set-cookie'],/; Secure/);const ck=r.headers['set-cookie'].split(';')[0],csrf=r.body.csrf;
 let record=await db.query('SELECT password_salt,password_hash FROM app_users WHERE id=$1',[userId]);assert.ok(record.rows[0].password_salt);assert.notEqual(record.rows[0].password_hash,user.password);
 r=await invoke('GET','/api/user/session',undefined,{cookie:ck});assert.equal(r.status,200);assert.equal(r.body.user.username,user.username);
 r=await invoke('POST','/api/user/logout',undefined,{cookie:ck});assert.equal(r.status,403);
 r=await invoke('POST','/api/user/logout',undefined,{cookie:ck,'x-csrf-token':csrf});assert.equal(r.status,200);
 r=await invoke('GET','/api/user/session',undefined,{cookie:ck});assert.equal(r.status,401);
 r=await invoke('POST','/api/user/login',{identity:user.username,password:'wrong-password'});assert.equal(r.status,401);
 r=await invoke('POST','/api/user/login',{identity:user.email,password:user.password});assert.equal(r.status,200);
 r=await invoke('POST','/api/user/register',user);assert.equal(r.status,409);
 process.env.VERCEL_ENV='production';r=await invoke('GET','/api/user/config');assert.equal(r.body.enabled,false);r=await invoke('POST','/api/user/login',{identity:user.username,password:user.password});assert.equal(r.status,403);
 console.log('PostgreSQL staging accounts: signup, password hashing, CSRF, login, duplicate, logout and production gate passed.');
}finally{if(userId)await db.query('DELETE FROM app_users WHERE id=$1',[userId]);await db.query("DELETE FROM admin_login_throttle WHERE id IN ('staging-login-global','staging-register-global')");await db.end()}})().catch(e=>{console.error(e);process.exitCode=1});
