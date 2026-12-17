// Assets are served by Cloudflare. All room APIs use the same origin.
import match from "./engine.js";
const paths=new Set(["/rooms","/create","/join","/play","/input","/poll"]);
const encode=data=>JSON.stringify(data,(_,v)=>typeof v==="number"?Math.round(v*1000)/1000:v);
const reply=(data,status=200)=>new Response(encode(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export default {
 fetch(request,env){
  const url=new URL(request.url);
  if(!paths.has(url.pathname))return reply({error:"Unknown path"},404);
  const origin=request.headers.get("Origin");
  if(origin&&origin!==url.origin)return reply({error:"Wrong origin"},403);
  return env.LEAGUE.get(env.LEAGUE.idFromName("classroom-v1")).fetch(request);
 }
};

// One small shared lobby prevents duplicate room codes. Matches live in memory.
export class League {
 constructor(){
  this.handle=createLobby();
 }
 fetch(request){return this.handle(request)}
}
function createLobby(){
 const rooms=new Map(),sessions=new Map();
 let timer,last,debt;
const clean=s=>String(s??"").replace(/[^A-Za-z0-9 ._='-]/g,"").trim().slice(0,20);
const valid=i=>Number.isInteger(i)&&i>=0&&i<32;
function join(r){
 const seat=r.players.length;
 const p={r,seat,token:crypto.randomUUID(),team:seat?1:0,name:"",ready:false,
  last:Date.now(),seq:0,rate:0};
 if(seat&&p.team===r.players[0].team)p.team=0;
 r.players.push(p);sessions.set(p.token,p);return {code:r.code,token:p.token,seat}
}
function closeRoom(r){
 rooms.delete(r.code);
 for(const p of r.players){
  sessions.delete(p.token);p.reply?.({closed:true});
  if(p.ws)try{p.ws.send(JSON.stringify({closed:true}));p.ws.close(1000)}catch{}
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
 function socket(){
  const [client,ws]=Object.values(new WebSocketPair());
  ws.accept();
  let player;
  const auth=setTimeout(()=>{if(!player)ws.close(1008,"Session required")},4000);
  const detach=()=>{
   clearTimeout(auth);
   if(player?.ws===ws)player.ws=null;
  };
  ws.addEventListener("close",()=>{detach();try{ws.close(1000)}catch{}});
  ws.addEventListener("error",detach);
  ws.addEventListener("message",event=>{
   try{
    if(typeof event.data!=="string"||event.data.length>4096)return ws.close(1009);
    const msg=JSON.parse(event.data);
    if(!player){
     player=sessions.get(msg.token);
     if(!player)return ws.close(1008,"Invalid session");
     clearTimeout(auth);
     player.ws?.close(1000);
     player.ws=ws;player.last=Date.now();
     return;
    }
    if(player.ws!==ws||!sessions.has(player.token))return ws.close(1008);
    player.last=Date.now();
    processMessage(player,msg);
   }catch{ws.close(1008)}
  });
  return new Response(null,{status:101,webSocket:client});
 }
 function advance(){
  const now=Date.now();
  debt+=Math.min(100,Math.max(0,now-last));last=now;
  while(debt>=1000/60){
   debt-=1000/60;
   for(const r of rooms.values()){
    const age=Math.max(...r.players.map(p=>now-p.last));
    if(age>30000){closeRoom(r);continue}
    if(age>4000&&r.sim&&!r.pause&&!r.sim.stopped){
     r.pause=true;r.sim.clear();r.players.forEach(p=>p.ready=false);
    }
    if(r.sim&&!r.pause)r.sim.tick();
    r.tick++;
    if(r.tick%60===0)for(const p of r.players)p.rate=0;
    if(r.tick%(r.sim&&!r.pause&&!r.sim.stopped?2:10))continue;
    for(const p of r.players){
     if(p.ws?.readyState===1&&(p.ws.bufferedAmount??0)<24000){
      try{p.ws.send(encode(packet(p)))}catch{p.ws=null}
     }
     if(p.reply){p.reply(packet(p));p.reply=null}
    }
   }
  }
  if(!rooms.size){clearInterval(timer);timer=null}
 }
 return async request=>{
  const path=new URL(request.url).pathname;
  if(path==="/rooms"&&request.method==="GET"){
   return reply([...rooms.values()].filter(r=>r.players.length===1&&Date.now()-r.players[0].last<6000).map(r=>r.code));
  }
  if(path==="/play"&&request.headers.get("Upgrade")?.toLowerCase()==="websocket")return socket();
  if(request.method!=="POST"||request.headers.get("Content-Type")!=="application/json")return reply({},400);
  if(Number(request.headers.get("Content-Length"))>4096)return reply({},413);
  let m;
  try{
   const body=await request.text();
   if(body.length>4096)return reply({},413);
   m=JSON.parse(body);
   if(!m||typeof m!=="object")throw Error();
  }catch{return reply({error:"Bad request"},400)}
  if(path==="/create"){
   if(rooms.size>=16)return reply({error:"Server full"},503);
   let code;
   do{code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000)}while(rooms.has(code));
   const room={code,players:[],tick:0,round:0,pause:false};
   rooms.set(code,room);
   if(timer==null){last=Date.now();debt=0;timer=setInterval(advance,16)}
   return reply(join(room));
  }
  if(path==="/join"){
   const r=rooms.get(m.code);
   if(!r||r.players.length!==1)return reply({error:"Room unavailable"},409);
   return reply(join(r));
  }
  const p=sessions.get(m.token);
  if(!p)return reply({closed:true},410);
  p.last=Date.now();
  if(path==="/input"){processMessage(p,m);return reply({ok:true})}
  if(path==="/poll"){
   if(p.ws){p.ws.close(1000);p.ws=null}
   p.reply?.({retry:true});
   const data=await new Promise(resolve=>{p.reply=resolve});
   return reply(data);
  }
  return reply({},404);
 };
}
