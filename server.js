"use strict";
const http=require("node:http"),fs=require("node:fs"),crypto=require("node:crypto");
const match=require("./engine");
const rooms=new Map(),sessions=new Map(),files=new Map();
for(const [url,file] of [["/","index.html"],["/online.js","online.js"],["/showdown.webp","showdown.webp"]])
 files.set(url,fs.readFileSync(__dirname+"/"+file));
const clean=s=>String(s??"").replace(/[^A-Za-z0-9 ._='-]/g,"").trim().slice(0,20);
const valid=i=>Number.isInteger(i)&&i>=0&&i<32;
function join(r){
 const seat=r.players.length;
 const p={r,seat,token:crypto.randomBytes(24).toString("hex"),team:seat?1:0,name:"",ready:false,
  last:Date.now(),seq:0,rate:0};
 if(seat&&p.team===r.players[0].team)p.team=0;
 r.players.push(p);sessions.set(p.token,p);return {code:r.code,token:p.token,seat}
}
function closeRoom(r){
 rooms.delete(r.code);
 for(const p of r.players){
  sessions.delete(p.token);p.reply?.({closed:true});
  if(p.ws){p.ws.send('{"closed":true}');p.ws.close()}
 }
}
function start(r){
 r.sim=match(r.players.map(p=>p.team),r.players.map(p=>p.name));r.round++;r.pause=false;r.players.forEach(p=>p.ready=false)
}
function processMessage(p,m){
 const r=p.r,sim=r.sim;
 if(!Number.isSafeInteger(m.seq)||m.seq<=p.seq||++p.rate>120)return;
 p.seq=m.seq;
 if(m.type==="leave")return closeRoom(r);
 if(m.type==="release"){sim?.input(p.seat,"release");return}
 if(m.type==="name"){if(!sim&&!p.ready)p.name=clean(m.name);return}
 if(!sim){
  if(m.type==="team"&&valid(m.team)&&!r.players.some(q=>q!==p&&q.team===m.team)){
   p.team=m.team;p.ready=false
  }
  if(m.type==="ready"){p.ready=!p.ready;if(r.players.length===2&&r.players.every(q=>q.ready))start(r)}
  return
 }
 if(m.type==="pause"&&!sim.stopped&&!r.pause){
  r.pause=true;sim.clear();r.players.forEach(q=>q.ready=false);return
 }
 if(sim.stopped||r.pause){
  if(m.type==="ready"){
   p.ready=true;
   if(r.players.every(q=>q.ready)){
    if(sim.finished)start(r);
    else{r.pause=false;sim.resume();r.players.forEach(q=>q.ready=false)}
   }
  }
  return
 }
 if(m.type==="keys"&&Array.isArray(m.changes)){
  for(const e of m.changes.slice(0,24))if(Array.isArray(e)&&typeof e[1]==="boolean")sim.input(p.seat,e[0],e[1])
 }
}
function packet(p){
 const r=p.r;
 return {code:r.code,seat:p.seat,round:r.round,tick:r.tick,pause:r.pause,
  seats:r.players.map(({team,name,ready})=>({team,name,ready})),state:r.sim?.snapshot(p.seat)}
}
function send(res,data,status=200){
 if(res.writableEnded||res.destroyed)return;
 res.writeHead(status,{"Content-Type":"application/json","Cache-Control":"no-store"});
 res.end(JSON.stringify(data,(k,v)=>typeof v==="number"?Math.round(v*1000)/1000:v))
}
function allowed(req){
 return !req.headers.origin||new URL(req.headers.origin).host===req.headers.host
}
const server=http.createServer(async(req,res)=>{
 try{
  const u=req.url;
  if(req.method==="GET"&&files.has(u)){
   res.writeHead(200,{"Content-Type":u==="/"?"text/html; charset=utf-8":u==="/showdown.webp"?"image/webp":"text/javascript","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});return res.end(files.get(u))
  }
  if(req.method==="GET"&&u==="/rooms")return send(res,[...rooms.values()].filter(r=>r.players.length===1&&Date.now()-r.players[0].last<6000).map(r=>r.code));
  if(req.method!=="POST"||!allowed(req)||req.headers["content-type"]!=="application/json")return send(res,{error:"Invalid request"},400);
  let body="";
  for await(const buf of req){body+=buf;if(body.length>4096)return send(res,{},413)}
  const m=JSON.parse(body);
  if(u==="/create"){
   if(rooms.size>=64)return send(res,{error:"Server full"},503);
   let code;do{code=String(crypto.randomInt(1000,10000))}while(rooms.has(code));
   const room={code,players:[],tick:0,round:0,pause:false};rooms.set(code,room);return send(res,join(room))
  }
  if(u==="/join"){
   const r=rooms.get(m.code);
   if(!r||r.players.length!==1)return send(res,{error:"Room unavailable"},409);
   return send(res,join(r))
  }
  const p=sessions.get(m.token);
  if(!p)return send(res,{closed:true},410);
  p.last=Date.now();
  if(u==="/input"){processMessage(p,m);return send(res,{ok:true})}
  if(u==="/poll"){
   if(p.ws){p.ws.close();p.ws=null}
   p.reply?.({retry:true});p.reply=data=>send(res,data);
   res.on("close",()=>{if(p.pending===res)p.reply=null});p.pending=res;return
  }
  send(res,{},404)
 }catch{send(res,{error:"Bad request"},400)}
});
// Polling is also usable with only the Node standard library.
let WS;
try{WS=require("ws").WebSocketServer}catch{console.warn("WebSocket module unavailable. HTTP polling only.")}
if(WS){
 const sockets=new WS({server,path:"/play",maxPayload:4096});
 sockets.on("connection",(ws,req)=>{
  try{if(!allowed(req))return ws.close()}catch{return ws.close()}
  let p;
  const timer=setTimeout(()=>{if(!p)ws.close()},4000);
  ws.on("error",()=>ws.terminate());
  ws.on("close",()=>{clearTimeout(timer);if(p?.ws===ws)p.ws=null});
  ws.on("message",buf=>{
   try{
    const msg=JSON.parse(buf);
    if(!p){
     p=sessions.get(msg.token);if(!p)return ws.close();
     p.ws?.close();p.ws=ws;p.last=Date.now();return
    }
    if(p.ws!==ws)return ws.close();
    p.last=Date.now();processMessage(p,msg)
   }catch{ws.close()}
  })
 })
}
let last=performance.now(),debt=0;
setInterval(()=>{
 const now=performance.now();debt+=Math.min(100,now-last);last=now;
 while(debt>=1000/60){
  debt-=1000/60;
  for(const r of rooms.values()){
   const age=Math.max(...r.players.map(p=>Date.now()-p.last));
   if(age>30000){closeRoom(r);continue}
   if(age>4000&&r.sim&&!r.pause&&!r.sim.stopped){r.pause=true;r.sim.clear();r.players.forEach(p=>p.ready=false)}
   if(r.sim&&!r.pause)r.sim.tick();
   r.tick++;
   if(r.tick%60===0)for(const p of r.players)p.rate=0;
   if(r.tick%(r.sim&&!r.pause&&!r.sim.stopped?2:10))continue;
   for(const p of r.players){
    if(p.ws?.readyState===1&&p.ws.bufferedAmount<24000)p.ws.send(JSON.stringify(packet(p),(k,v)=>typeof v==="number"?Math.round(v*1000)/1000:v));
    if(p.reply){p.reply(packet(p));p.reply=null}
   }
  }
 }
},8).unref();
server.listen(process.env.PORT||3000,"0.0.0.0",()=>console.log("Gridiron Rivals listening on",server.address().port));
