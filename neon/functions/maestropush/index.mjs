import {neon} from "@neondatabase/serverless";
import {parseTriggerDelivery,isScheduleTriggerInvocation} from "@neon/functions/triggers";
import {createECDH,createPrivateKey,createCipheriv,createHmac,randomBytes,generateKeyPairSync,sign} from "node:crypto";
const base64=b=>Buffer.from(b).toString("base64url");
const decode=s=>Buffer.from(s,"base64url");
const info=s=>Buffer.from(s,"utf8");
const hmac=(k,v)=>createHmac("sha256",k).update(v).digest();
const expand=(prk,context,n)=>hmac(prk,Buffer.concat([context,Buffer.from([1])])).subarray(0,n);
let client;
function safeDbError(error){
 const code=String(error?.code||error?.sourceError?.code||"");
 if(/^[A-Z0-9_]{3,30}$/.test(code))return code;
 const message=String(error?.message||"");
 const http=message.match(/(?:HTTP status|status code)\s*[:]?\s*(\d{3})/i);
 if(http)return "http_"+http[1];
 if(/certificate|ssl|channel binding/i.test(message))return "tls";
 if(/authentication|password/i.test(message))return "auth";
 if(/timeout|aborted/i.test(message))return "timeout";
 if(/fetch|network|socket/i.test(message))return "network";
 return "unknown";
}
async function sql(query,params=[]){
 if(!client){
  const databaseUrl=process.env.DATABASE_URL;
  if(!databaseUrl)throw Error("database_url_missing");
  const conn=new URL(databaseUrl);
  conn.pathname="/maestro";
  client=neon(conn.toString(),{arrayMode:false,fullResults:false});
 }
 try{return await client.query(query,params,{fetchOptions:{signal:AbortSignal.timeout(12000)}})}
 catch(e){throw Error("database_"+safeDbError(e))}
}
const parse=v=>typeof v==="string"?JSON.parse(v):v;
async function keys(){
 let k=(await sql("SELECT public_key,private_jwk FROM private.maestro_push_keys WHERE id"))[0];
 if(k)return k;
 const pair=generateKeyPairSync("ec",{namedCurve:"prime256v1"}),jwk=pair.privateKey.export({format:"jwk"});
 const pub=base64(Buffer.concat([Buffer.from([4]),decode(jwk.x),decode(jwk.y)]));
 await sql("INSERT INTO private.maestro_push_keys(id,public_key,private_jwk) VALUES(true,$1,$2::jsonb) ON CONFLICT(id) DO NOTHING",[pub,JSON.stringify(jwk)]);
 return (await sql("SELECT public_key,private_jwk FROM private.maestro_push_keys WHERE id"))[0];
}
const hosts=new Set(["fcm.googleapis.com","updates.push.services.mozilla.com","push.services.mozilla.com","web.push.apple.com"]);
function endpoint(s){const u=new URL(s);if(u.protocol!=="https:"||u.port||u.username||u.password||u.hash||!(hosts.has(u.hostname)||/^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname)))throw Error("invalid_endpoint");return u}
function encrypt(payload,p256dh,auth){
 const client=decode(p256dh),secret=decode(auth);
 if(client.length!==65||client[0]!==4||secret.length!==16)throw Error("invalid_keys");
 const ecdh=createECDH("prime256v1");ecdh.generateKeys();const sender=ecdh.getPublicKey(),shared=ecdh.computeSecret(client),salt=randomBytes(16);
 const ikm=expand(hmac(secret,shared),Buffer.concat([info("WebPush: info\0"),client,sender]),32);
 const prk=hmac(salt,ikm),cek=expand(prk,info("Content-Encoding: aes128gcm\0"),16),nonce=expand(prk,info("Content-Encoding: nonce\0"),12);
 const cipher=createCipheriv("aes-128-gcm",cek,nonce),data=Buffer.concat([Buffer.from(payload),Buffer.from([2])]);
 const encrypted=Buffer.concat([cipher.update(data),cipher.final(),cipher.getAuthTag()]);
 const header=Buffer.alloc(5);header.writeUInt32BE(4096,0);header[4]=sender.length;
 return Buffer.concat([salt,header,sender,encrypted]);
}
async function push(device,payload,k){
 const u=endpoint(device.endpoint);const jwtHead=base64(info(JSON.stringify({typ:"JWT",alg:"ES256"})));
 const jwtBody=base64(info(JSON.stringify({aud:u.origin,exp:Math.floor(Date.now()/1000)+3600,sub:"https://maestro-seguimientos.vercel.app"})));
 const unsigned=jwtHead+"."+jwtBody,key=createPrivateKey({key:parse(k.private_jwk),format:"jwk"});
 const jwt=unsigned+"."+base64(sign("sha256",info(unsigned),{key,dsaEncoding:"ieee-p1363"}));
 const body=encrypt(JSON.stringify(payload),device.p256dh,device.auth_secret);
 const res=await fetch(u,{method:"POST",headers:{Authorization:"vapid t="+jwt+", k="+k.public_key,"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",TTL:"3600",Urgency:"normal"},body,redirect:"manual",signal:AbortSignal.timeout(8000)});
 return res.status;
}
const urls={hub:"/seguimientos/index.html#sistemas",backup:"/seguimientos/index.html#datos",settings:"/seguimientos/index.html#configuracion",maestro:"/seguimientos/maestro-original.html",biblia:"/seguimientos/biblia-original.html",raiz:"/seguimientos/raiz-original.html",caracter:"/seguimientos/caracter-original.html",carrera:"/carrera",metas:"/micro-metas",neuro:"/seguimientos/neuro-original.html",neuro2:"/seguimientos/neuro2-original.html"};
function clock(ms){const d=new Date(ms-5*3600000);return {day:d.toISOString().slice(0,10),time:d.toISOString().slice(11,16),weekday:d.getUTCDay()}}
function valid(r){return r&&typeof r.id==="string"&&/^[a-zA-Z0-9-]{1,90}$/.test(r.id)&&typeof r.title==="string"&&r.title.length<=150&&typeof r.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&typeof r.time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)&&["once","daily","weekdays","weekly"].includes(r.repeat)&&r.on===true}
function matches(r,d){return d.day>=r.day&&(r.repeat==="daily"||r.repeat==="once"&&d.day===r.day||r.repeat==="weekdays"&&d.weekday!==0&&d.weekday!==6||r.repeat==="weekly"&&d.weekday===new Date(r.day+"T12:00:00Z").getUTCDay())}
function quiet(q,t){return q?.on===true&&typeof q.from==="string"&&typeof q.to==="string"&&q.from!==q.to&&(q.from<q.to?t>=q.from&&t<q.to:t>=q.from||t<q.to)}
async function dispatch(){
 const k=await keys(),now=Date.now(),local=clock(now),before=clock(now-45*60000);
 const devices=await sql("SELECT id,endpoint,p256dh,auth_secret,schedules,quiet,updated_at FROM private.maestro_push_devices WHERE enabled ORDER BY id LIMIT 100");
 let processed=0,failed=0;
 for(const dev of devices){const schedule=parse(dev.schedules),q=parse(dev.quiet);if(quiet(q,local.time)||!Array.isArray(schedule))continue;
 for(const r of schedule){if(!valid(r))continue;
 for(const day of [...new Set([before.day,local.day])]){const at=Date.parse(day+"T"+r.time+":00-05:00");if(!Number.isFinite(at)||at>now||at<now-45*60000||at<Date.parse(dev.updated_at)-60000||!matches(r,clock(at))||quiet(q,r.time))continue;
 const occurrence=r.id+"|"+day+"|"+r.time;
 // Claim before sending, with bounded retry for transient failures and concurrent trigger protection.
 const claim=await sql("INSERT INTO private.maestro_push_deliveries(device_id,occurrence,state) VALUES($1::uuid,$2,'sending') ON CONFLICT(device_id,occurrence) DO UPDATE SET state='sending',attempted_at=now() WHERE private.maestro_push_deliveries.state='retry' AND private.maestro_push_deliveries.attempted_at<now()-interval '10 minutes' RETURNING occurrence",[dev.id,occurrence]);if(!claim.length)continue;
 let state="retry",result="temporary_error",sent=false;try{const status=await push(dev,{title:"Maestro · "+r.title,body:String(r.message||"Es hora de continuar tu seguimiento.").slice(0,200),tag:occurrence,url:urls[r.section]||urls.hub},k);sent=status>=200&&status<300;state=sent?"sent":status===429||status>=500?"retry":"failed";result=sent?"accepted":("push_http_"+status);if(status===404||status===410)await sql("UPDATE private.maestro_push_devices SET enabled=false WHERE id=$1::uuid",[dev.id])}catch(e){result="delivery_error"}
 await sql("UPDATE private.maestro_push_deliveries SET state=$3 WHERE device_id=$1::uuid AND occurrence=$2",[dev.id,occurrence,state]);
 await sql("UPDATE private.maestro_push_devices SET last_result=$2,last_sent_at=CASE WHEN $3::boolean THEN now() ELSE last_sent_at END WHERE id=$1::uuid",[dev.id,result,sent]);
 processed++;if(!sent)failed++;
 if(processed>=100)break;
 }if(processed>=100)break;
 }if(processed>=100)break;
 }
 await sql("INSERT INTO private.maestro_push_health(id,checked_at,processed,result) VALUES(true,now(),$1::integer,$2) ON CONFLICT(id) DO UPDATE SET checked_at=now(),processed=excluded.processed,result=excluded.result",[processed,failed?"delivery_errors":"ok"]);
 return {processed,failed};
}
export default {async fetch(request){
 const path=new URL(request.url).pathname;
 if(request.method==="GET"&&path==="/health"){try{const r=await sql("SELECT checked_at,result FROM private.maestro_push_health WHERE id");return Response.json({ok:true,scheduler:r[0]||null},{headers:{"Cache-Control":"no-store","X-Maestro-Push-Revision":"http-driver-1"}})}catch(e){console.error("maestro_push_health",String(e.message).slice(0,80));return Response.json({ok:false},{status:503,headers:{"Cache-Control":"no-store","X-Maestro-Push-Revision":"http-driver-1"}})}}
 if(request.method!=="POST"||path!=="/cron")return new Response("Not found",{status:404});
 const delivery=await parseTriggerDelivery(request);
 if(!delivery.ok||!isScheduleTriggerInvocation(delivery.invocation)||delivery.invocation.trigger.name!=="maestro-push-quarter-hour")return new Response("Unauthorized",{status:401});
 try{return Response.json({ok:true,...await dispatch()})}catch(e){console.error("maestro_push_dispatch",String(e.message).slice(0,80));return Response.json({ok:false},{status:500})}
}};

