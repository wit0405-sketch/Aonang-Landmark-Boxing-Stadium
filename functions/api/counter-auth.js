const H={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:H});
const admin=(r,e)=>Boolean(e.FIGHTS_ADMIN_TOKEN&&r.headers.get('Authorization')===`Bearer ${e.FIGHTS_ADMIN_TOKEN}`);
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function digest(s){return hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))}
async function passwordHash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:120000,hash:'SHA-256'},key,256);return hex(bits)}
async function session(request,env){const token=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(!token)return null;const row=await env.SEAT_LOCKS_DB.prepare('SELECT s.counter_id,s.expires_at,u.company_name,u.username,u.active FROM counter_sessions s JOIN counter_users u ON u.id=s.counter_id WHERE s.token_hash=?').bind(await digest(token)).first();if(!row||!row.active||row.expires_at<Date.now())return null;return row}
export async function onRequestPost({request,env}){
 let p;try{p=await request.json()}catch{return json({error:'Invalid request'},400)}
 if(!env.SEAT_LOCKS_DB)return json({error:'D1 binding SEAT_LOCKS_DB missing'},503);
 if(p.action==='logout'){const t=(request.headers.get('Authorization')||'').replace(/^Bearer /,'');if(t)await env.SEAT_LOCKS_DB.prepare('DELETE FROM counter_sessions WHERE token_hash=?').bind(await digest(t)).run();return json({ok:true})}
 if(typeof p.username!=='string'||typeof p.password!=='string'||p.username.length>100||p.password.length>200)return json({error:'Username and password are required'},400);
 try{const u=await env.SEAT_LOCKS_DB.prepare('SELECT * FROM counter_users WHERE username=? COLLATE NOCASE').bind(p.username.trim()).first();if(!u||!u.active)return json({error:'Invalid username or password'},401);const [salt,stored]=u.password_hash.split(':');if(!salt||await passwordHash(p.password,salt)!==stored)return json({error:'Invalid username or password'},401);
 const token=hex(crypto.getRandomValues(new Uint8Array(32)));const expires=Date.now()+12*60*60*1000;await env.SEAT_LOCKS_DB.prepare('INSERT INTO counter_sessions(token_hash,counter_id,expires_at,created_at) VALUES(?,?,?,?)').bind(await digest(token),u.id,expires,new Date().toISOString()).run();return json({ok:true,token,expiresAt:expires,counter:{id:u.id,name:u.company_name,username:u.username}});
 }catch(e){return json({error:'Counter login service unavailable'},503)}
}
export async function onRequestGet({request,env}){const u=await session(request,env);if(!u)return json({error:'Counter login required'},401);return json({ok:true,counter:{id:u.counter_id,name:u.company_name,username:u.username},expiresAt:u.expires_at})}
export {session as getCounterSession,admin as isSalesAdmin,passwordHash};
