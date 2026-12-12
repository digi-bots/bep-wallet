'use strict';
// Staging-only demo accounts. No payment, KYC, verification or password recovery.
const crypto=require('node:crypto'),{promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const enabled=()=>process.env.STAGING_USER_AUTH==='true' && process.env.VERCEL_ENV!=='production' && (['preview','development'].includes(process.env.VERCEL_ENV)||process.env.NODE_ENV==='test');
const safe=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
const sid=req=>{const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>/^user_sid=[a-f0-9]{64}$/.test(x));return cookie?cookie.slice(9):null};
const cookie=(value,clear=false)=>`user_sid=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear?0:28800}${process.env.VERCEL==='1'||process.env.SECURE_COOKIE==='true'?'; Secure':''}`;
function sameOrigin(req){if(req.headers['sec-fetch-site']==='cross-site')return false;if(!req.headers.origin)return true;try{return new URL(req.headers.origin).host===req.headers.host}catch{return false}}
async function throttle(db,id,max){let r=await db.query("INSERT INTO admin_login_throttle(id,attempts,until_at) VALUES($1,1,now()+interval '15 minutes') ON CONFLICT(id) DO UPDATE SET attempts=CASE WHEN admin_login_throttle.until_at<=now() THEN 1 ELSE LEAST(admin_login_throttle.attempts+1,1000000) END,until_at=CASE WHEN admin_login_throttle.until_at<=now() THEN now()+interval '15 minutes' ELSE admin_login_throttle.until_at END RETURNING attempts,until_at",[id]);return r.rows[0].attempts<=max}
async function current(db,req){let token=sid(req);if(!token)return null;let r=await db.query("SELECT s.csrf,u.id,u.name,u.username,u.status FROM user_sessions s JOIN app_users u ON u.id=s.user_id WHERE s.id_hash=$1 AND s.expires_at>now() AND u.status='unverified'",[sha(token)]);return r.rows[0]||null}
async function createSession(db,userId){const token=crypto.randomBytes(32).toString('hex'),csrf=crypto.randomBytes(32).toString('hex');await db.query("INSERT INTO user_sessions(id_hash,user_id,csrf,expires_at) VALUES($1,$2,$3,now()+interval '8 hours')",[sha(token),userId,csrf]);return {token,csrf}}
function validate(body){const name=safe(body.name,81),username=safe(body.username,41).toLowerCase(),email=safe(body.email,255).toLowerCase(),phone=safe(body.phone,25),password=typeof body.password==='string'?body.password:'';
 if(name.length<2||name.length>80||!/^[a-z][a-z0-9_.]{2,39}$/.test(username)||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||!/^01[3-9]\d{8}$/.test(phone)||password.length<12||password.length>128||password!==body.password2)throw new Error('নাম, ইউজারনেম, ইমেইল, বাংলাদেশি ফোন ও অন্তত ১২ অক্ষরের মিল থাকা পাসওয়ার্ড দিন।');
 return {name,username,email,phone,password}}
async function handle(req,res,route,db,send,readBody){
 if(!enabled())return send(res,403,{error:'Staging account mode is disabled.'});
 if(req.method==='POST'&&!sameOrigin(req))return send(res,403,{error:'Forbidden'});
 if(req.method==='POST'&&route==='user/register'){
  const b=await readBody(req);let u;try{u=validate(b)}catch(e){return send(res,400,{error:e.message})}
  if(!await throttle(db,'staging-register-global',20))return send(res,429,{error:'Too many attempts; try later.'});
  const salt=crypto.randomBytes(16).toString('hex'),hash=(await scrypt(u.password,salt,64)).toString('hex'),id=crypto.randomUUID();
  try{await db.query('INSERT INTO app_users(id,name,username,email,phone,password_salt,password_hash) VALUES($1,$2,$3,$4,$5,$6,$7)',[id,u.name,u.username,u.email,u.phone,salt,hash])}catch(e){if(e.code==='23505')return send(res,409,{error:'এই অ্যাকাউন্ট তৈরি করা যাচ্ছে না। তথ্য যাচাই করুন।'});throw e}
  const session=await createSession(db,id);return send(res,201,{ok:true,csrf:session.csrf,user:{id,name:u.name,username:u.username,status:'unverified'}},{'Set-Cookie':cookie(session.token)});
 }
 if(req.method==='POST'&&route==='user/login'){
  const b=await readBody(req),identity=safe(b.identity,254).toLowerCase(),password=typeof b.password==='string'&&b.password.length<=128?b.password:'';
  if(!await throttle(db,'staging-login-global',10))return send(res,429,{error:'Too many attempts; try later.'});
  const type=identity.includes('@')?'email':/^01[3-9]\d{8}$/.test(identity)?'phone':'username';
  const result=await db.query(`SELECT id,name,username,status,password_salt,password_hash FROM app_users WHERE ${type}=$1`,[identity]);const u=result.rows[0];
  const salt=u?.password_salt||'00000000000000000000000000000000';const expected=u?Buffer.from(u.password_hash,'hex'):Buffer.alloc(64);const actual=await scrypt(password,salt,64);
  if(!u||u.status!=='unverified'||expected.length!==actual.length||!crypto.timingSafeEqual(expected,actual))return send(res,401,{error:'লগইন তথ্য সঠিক নয়।'});
  await db.query("DELETE FROM admin_login_throttle WHERE id='staging-login-global'");const session=await createSession(db,u.id);return send(res,200,{ok:true,csrf:session.csrf,user:{id:u.id,name:u.name,username:u.username,status:u.status}},{'Set-Cookie':cookie(session.token)});
 }
 if(req.method==='GET'&&route==='user/session'){const u=await current(db,req);return u?send(res,200,{csrf:u.csrf,user:{id:u.id,name:u.name,username:u.username,status:u.status}}):send(res,401,{error:'Login required'})}
 if(req.method==='POST'&&route==='user/logout'){const u=await current(db,req);if(!u||req.headers['x-csrf-token']!==u.csrf)return send(res,403,{error:'Forbidden'});await db.query('DELETE FROM user_sessions WHERE id_hash=$1',[sha(sid(req))]);return send(res,200,{ok:true},{'Set-Cookie':cookie('',true)})}
 return send(res,404,{error:'Not found'});
}
module.exports={enabled,handle,validate,current,sameOrigin};
