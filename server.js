'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const {promisify} = require('node:util');
const scryptAsync=promisify(crypto.scrypt);
const ROOT=__dirname, PUBLIC=path.join(ROOT,'public'), DATA=process.env.DATA_DIR || path.join(ROOT,'data');
fs.mkdirSync(DATA,{recursive:true}); const db=path.join(DATA,'content.json'), defaults=path.join(ROOT,'data','default.json');
if(!fs.existsSync(db)) fs.copyFileSync(defaults,db);
const password=process.env.ADMIN_PASSWORD;
if(!password || password.length<12 || password.length>512){console.error('Set ADMIN_PASSWORD to 12–512 characters before starting.');process.exit(1)}
const salt=crypto.randomBytes(32), passHash=crypto.scryptSync(password,salt,64), sessions=new Map(), attempts=new Map();
const WINDOW_MS=15*60*1000, MAX_ATTEMPTS=5, MAX_TRACKED_IPS=10000, MAX_SESSIONS=5000, MAX_HASHES=4;
let activeHashes=0;
function purgeExpired(){const now=Date.now();for(const [k,s] of sessions)if(s.expires<=now)sessions.delete(k);for(const [k,t] of attempts)if(t.until<=now)attempts.delete(k)}
setInterval(purgeExpired,60*1000).unref();
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
function json(res,status,obj,extra={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra});res.end(JSON.stringify(obj))}
function body(req){return new Promise((resolve,reject)=>{let n=0,buf='';req.on('data',c=>{n+=c.length;if(n>150000){reject(Error('Too large'));req.destroy()}else buf+=c});req.on('end',()=>{try{resolve(JSON.parse(buf||'{}'))}catch{reject(Error('Invalid JSON'))}});req.on('error',reject)})}
function session(req){const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('sid='));const key=raw&&raw.slice(4),s=key&&sessions.get(key);if(!s)return null;if(s.expires<=Date.now()){sessions.delete(key);return null}return s}
function clean(input){if(!input || typeof input!=='object')throw Error('Invalid data');const out={};for(const k of ['heroTitle','heroDescription','ctaTitle','ctaDescription','footerDescription']){if(typeof input[k]!=='string'||input[k].length>1000)throw Error('Invalid field '+k);out[k]=input[k].trim()}
for(const k of ['services','partners']){if(!Array.isArray(input[k])||input[k].length>100)throw Error('Invalid '+k);out[k]=input[k].map(x=>{if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>100)throw Error('Invalid item name');let o={name:x.name.trim(),image:typeof x.image==='string'?x.image.trim():'',color:typeof x.color==='string'?x.color:'#7c3aed'}; if(o.image && !/^(uploads|assets)\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|svg)$/i.test(o.image))throw Error('Image must be a local assets/ or uploads/ path');if(o.image.includes('..'))throw Error('Invalid image path');if(!/^#[0-9a-fA-F]{6}$/.test(o.color))throw Error('Invalid color');if(k==='services'){o.description=typeof x.description==='string'?x.description.slice(0,200):'';o.icon=/^fa-[a-z0-9-]+$/.test(x.icon||'')?x.icon:'fa-circle'}return o})}return out}
http.createServer(async(req,res)=>{try{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');const u=new URL(req.url,'http://local');const pathname=decodeURIComponent(u.pathname);
if(pathname.startsWith('/api/')){
 if(req.method==='GET'&&pathname==='/api/content')return json(res,200,JSON.parse(fs.readFileSync(db,'utf8')));
 if(req.method==='POST'&&pathname==='/api/login'){
  const b=await body(req), ip=req.socket.remoteAddress||'unknown', now=Date.now();
  let t=attempts.get(ip);
  if(t&&t.until<=now){attempts.delete(ip);t=null}
  if(!t){if(attempts.size>=MAX_TRACKED_IPS){purgeExpired();if(attempts.size>=MAX_TRACKED_IPS)return json(res,503,{error:'Login temporarily unavailable'})}t={n:0,until:now+WINDOW_MS};attempts.set(ip,t)}
  if(t.n>=MAX_ATTEMPTS)return json(res,429,{error:'Too many attempts. Try again later.'},{'Retry-After':String(Math.max(1,Math.ceil((t.until-now)/1000)))});
  if(activeHashes>=MAX_HASHES)return json(res,503,{error:'Login temporarily busy. Try again.'},{'Retry-After':'2'});
  // Reserve the attempt before the asynchronous hash; concurrent requests cannot bypass the limit.
  t.n++;activeHashes++;
  let hash;try{hash=await scryptAsync(typeof b.password==='string'?b.password.slice(0,512):'',salt,64)}finally{activeHashes--}
  if(!crypto.timingSafeEqual(hash,passHash))return json(res,401,{error:'Invalid password'});
  if(attempts.get(ip)===t)attempts.delete(ip);
  if(sessions.size>=MAX_SESSIONS){purgeExpired();if(sessions.size>=MAX_SESSIONS)return json(res,503,{error:'Login temporarily unavailable'})}
  const sid=crypto.randomBytes(32).toString('hex'), csrf=crypto.randomBytes(32).toString('hex');sessions.set(sid,{csrf,expires:Date.now()+8*3600e3});
  return json(res,200,{csrf},{'Set-Cookie':`sid=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.SECURE_COOKIE==='true'?'; Secure':''}`})
 }
 if(req.method==='GET'&&pathname==='/api/session'){const s=session(req);return s?json(res,200,{csrf:s.csrf}):json(res,401,{error:'Login required'})}
 if(req.method==='POST'&&pathname==='/api/logout'){const s=session(req);if(!s||req.headers['x-csrf-token']!==s.csrf)return json(res,403,{error:'Forbidden'});for(const [key,val] of sessions)if(val===s)sessions.delete(key);return json(res,200,{ok:true},{'Set-Cookie':'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'})}
 if(req.method==='PUT'&&pathname==='/api/content'){const s=session(req);if(!s||req.headers['x-csrf-token']!==s.csrf)return json(res,403,{error:'Login required'});const b=await body(req), current=JSON.parse(fs.readFileSync(db,'utf8'));if(b.revision!==current.revision)return json(res,409,{error:'Server content changed; export your draft and reload before retrying.',revision:current.revision});const next=clean(b);next.revision=current.revision+1;fs.writeFileSync(db+'.tmp',JSON.stringify(next,null,2));fs.renameSync(db+'.tmp',db);return json(res,200,next)}
 return json(res,404,{error:'Not found'});
}
if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
const viewRoutes=['deposit','withdraw','gateway','vip','transactions','insight','leaderboard','account','support','settings','referrals','statement','notifications','kyc','rules'];const view=pathname.endsWith('.php')?pathname.slice(1,-4):'';if(viewRoutes.includes(view)){const q=new URLSearchParams(u.searchParams);q.set('view',view);res.writeHead(302,{Location:'/dashboard.php?'+q.toString(),'Cache-Control':'no-store'});return res.end()}
const aliases={'/dashboard.php':'dashboard.html','/dashboard':'dashboard.html','/login.php':'login.html','/register.php':'register.html','/forgot-password.php':'forgot-password.html'};const name=pathname==='/'?(u.searchParams.get('lang')==='en'?'index-en.html':'index.html'):pathname==='/admin'||pathname==='/admin/'?'admin.html':aliases[pathname]||pathname.slice(1);const file=path.resolve(PUBLIC,name);if(!file.startsWith(PUBLIC+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end('Not found')};res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});if(req.method==='HEAD')return res.end();fs.createReadStream(file).pipe(res);
}catch(e){if(!res.headersSent)json(res,400,{error:e.message||'Bad request'});else res.end()}}).listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('Website listening on port '+(process.env.PORT||3000)));
