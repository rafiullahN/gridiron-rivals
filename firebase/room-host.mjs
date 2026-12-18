// Host-side simulation for authenticated, two-seat private multiplayer rooms.
import match from "./engine.cjs";
const clean=s=>String(s??"").replace(/[^A-Za-z0-9 ._='-]/g,"").trim().slice(0,20);
const valid=i=>Number.isInteger(i)&&i>=0&&i<32;
export function createRoomHost() {
 const r={players:[],tick:0,round:0,pause:false,closed:false,sim:null};
 const seat=uid=>{
  if(r.closed||r.players.length>=2||r.players.some(p=>p.uid===uid))throw Error("Room unavailable");
  const p={uid,r,seat:r.players.length,team:r.players.length?1:0,name:"",ready:false,last:Date.now(),seq:0,rate:0};
  if(p.seat&&p.team===r.players[0].team)p.team=0;
  r.players.push(p);return p;
 };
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
 function closeRoom(r){r.closed=true;r.sim?.clear()}
 return {
  join:seat,
  get seats(){return r.players.map(({uid,team,name,ready})=>({uid,team,name,ready}))},
  get closed(){return r.closed},
  close(){closeRoom(r)},
  receive(uid,m,now=Date.now()){
   const p=r.players.find(p=>p.uid===uid);
   if(!p||r.closed||!m||typeof m!=="object")return false;
   p.last=now;processMessage(p,m);return true
  },
  advance(now=Date.now()){
   if(r.closed)return;
   const age=Math.max(0,...r.players.map(p=>now-p.last));
   if(age>30000){closeRoom(r);return}
   if(age>4000&&r.sim&&!r.pause&&!r.sim.stopped){
    r.pause=true;r.sim.clear();r.players.forEach(p=>p.ready=false)
   }
   if(r.sim&&!r.pause)r.sim.tick();
   r.tick++;
   if(r.tick%60===0)for(const p of r.players)p.rate=0;
  },
  snapshot(uid){
   const p=r.players.find(p=>p.uid===uid);
   if(r.closed||!p)return {closed:true};
   return JSON.parse(JSON.stringify({seat:p.seat,round:r.round,tick:r.tick,pause:r.pause,
    seats:r.players.map(({team,name,ready})=>({team,name,ready})),state:r.sim?.snapshot(p.seat)},
    (_,v)=>typeof v==="number"?Math.round(v*1000)/1000:v));
  },
 };
}
