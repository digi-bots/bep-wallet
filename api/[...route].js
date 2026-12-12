'use strict';
// Staging CMS and gated test accounts. No wallet or real payment API.
const crypto=require('node:crypto'),{promisify}=require('node:util'),{database}=require('../lib/db'),{cleanContent}=require('../lib/validate');
const userAuth=require('../lib/user-auth');
const sandbox=require('../lib/sandbox');
const scrypt=promisify(crypto.scrypt),HASH_SALT='mfs-freelance-admin-verification-v1';
const h=s=>crypto.createHash('sha256').update(s).digest('hex');
function send(res,status,body,headers={}){for(const [key,value] of Object.entries({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'SAMEORIGIN','Referrer-Policy':'same-origin',...headers}))res.setHeader(key,value);res.statusCode=status;res.end(JSON.stringify(body))}
function cookies(req){const match=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>/^sid=[0-9a-f]{64}$/.test(x));return match?match.slice(4):null}
function readBody(req){if(req.body!==undefined){if(typeof req.body==='object'&&req.body!==null){if(Buffer.byteLength(JSON.stringify(req.body))>150000)return Promise.reject(new Error('Request too large'));return Promise.resolve(req.body)}try{return Promise.resolve(JSON.parse(req.body||'{}'))}catch{return Promise.reject(new Error('Invalid JSON'))}}return new Promise((resolve,reject)=>{let buf='',n=0;req.on('data',c=>{n+=c.length;if(n>150000){reject(new Error('Request too large'));req.destroy()}else buf+=c});req.on('end',()=>{try{resolve(JSON.parse(buf||'{}'))}catch{reject(new Error('Invalid JSON'))}});req.on('error',reject)})}
async function getSession(db,req){const sid=cookies(req);if(!sid)return null;const r=await db.query('SELECT csrf FROM admin_sessions WHERE id_hash=$1 AND expires_at>now()',[h(sid)]);return r.rows[0]||null}
function cfgPassword(){const value=process.env.ADMIN_PASSWORD;if(typeof value!=='string'||value.length<12||value.length>512)throw new Error('ADMIN_PASSWORD must be 12–512 characters');return value}
function secure(){return process.env.VERCEL==='1'||process.env.SECURE_COOKIE==='true'}
async function handler(req,res){
 try{
  const u=new URL(req.url,'http://localhost'),parts=u.pathname.split('/').filter(Boolean),route=parts.slice(1).join('/');
  if(req.method==='GET'&&route==='user/config')return send(res,200,{enabled:userAuth.enabled(),sandbox:sandbox.enabled(),staging:true});
  const db=database();
  if(route.startsWith('user/'))return await userAuth.handle(req,res,route,db,send,readBody);
  if(route.startsWith('sandbox/'))return await sandbox.handle(req,res,route,db,send,readBody,getSession);
  if(req.method==='GET'&&route==='content'){const result=await db.query('SELECT revision,content FROM site_content WHERE id=1');if(!result.rowCount)return send(res,503,{error:'CMS is not initialized'});return send(res,200,{...result.rows[0].content,revision:result.rows[0].revision})}
  if(req.method==='POST'&&route==='login'){
   const password=cfgPassword(),b=await readBody(req);
   // A global per-database throttle provides a conservative limit without trusting spoofable forwarded IP headers.
   const rate=await db.query("INSERT INTO admin_login_throttle(id,attempts,until_at) VALUES('global',1,now()+interval '15 minutes') ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN admin_login_throttle.until_at<=now() THEN 1 ELSE LEAST(admin_login_throttle.attempts+1,1000000) END, until_at=CASE WHEN admin_login_throttle.until_at<=now() THEN now()+interval '15 minutes' ELSE admin_login_throttle.until_at END RETURNING attempts,until_at");
   if(rate.rows[0].attempts>5){const delay=Math.max(1,Math.ceil((new Date(rate.rows[0].until_at)-Date.now())/1000));return send(res,429,{error:'Too many attempts. Try again later.'},{'Retry-After':String(delay)})}
   const candidate=typeof b.password==='string'?b.password.slice(0,512):'';const [expected,actual]=await Promise.all([scrypt(password,HASH_SALT,64),scrypt(candidate,HASH_SALT,64)]);
   if(!crypto.timingSafeEqual(expected,actual))return send(res,401,{error:'Invalid password'});
   const sid=crypto.randomBytes(32).toString('hex'),csrf=crypto.randomBytes(32).toString('hex');
   await db.query('INSERT INTO admin_sessions(id_hash,csrf,expires_at) VALUES($1,$2,now()+interval \'8 hours\')',[h(sid),csrf]);
   await db.query("DELETE FROM admin_login_throttle WHERE id='global'");
   // Opportunistic cleanup only; operators should also schedule database maintenance.
   await db.query('DELETE FROM admin_sessions WHERE expires_at<=now()');
   return send(res,200,{csrf},{'Set-Cookie':`sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure()?'; Secure':''}`});
  }
  if(req.method==='GET'&&route==='session'){const session=await getSession(db,req);return session?send(res,200,{csrf:session.csrf}):send(res,401,{error:'Login required'})}
  if(req.method==='POST'&&route==='logout'){const session=await getSession(db,req);if(!session||req.headers['x-csrf-token']!==session.csrf)return send(res,403,{error:'Forbidden'});await db.query('DELETE FROM admin_sessions WHERE id_hash=$1',[h(cookies(req))]);return send(res,200,{ok:true},{'Set-Cookie':`sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure()?'; Secure':''}`})}
  if(req.method==='PUT'&&route==='content'){
   const session=await getSession(db,req);if(!session||req.headers['x-csrf-token']!==session.csrf)return send(res,403,{error:'Login required'});
   const body=await readBody(req);let clean;try{clean=cleanContent(body)}catch(e){return send(res,400,{error:e.message})}if(!Number.isSafeInteger(body.revision)||body.revision<1)return send(res,400,{error:'Invalid revision'});
   const r=await db.query('UPDATE site_content SET content=$1::jsonb,revision=revision+1,updated_at=now() WHERE id=1 AND revision=$2 RETURNING revision,content',[JSON.stringify(clean),body.revision]);
   if(!r.rowCount){const current=await db.query('SELECT revision FROM site_content WHERE id=1');return send(res,409,{error:'Server content changed; export your draft and reload before retrying.',revision:current.rows[0]?.revision??null})}
   return send(res,200,{...r.rows[0].content,revision:r.rows[0].revision});
  }
  return send(res,404,{error:'Not found'});
 }catch(e){console.error('CMS API error:',e.message);return send(res,503,{error:'Service unavailable. Check server configuration.'})}
}
module.exports=handler;
