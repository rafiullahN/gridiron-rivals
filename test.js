"use strict";
const assert=require("node:assert/strict"),{fork}=require("node:child_process");
const match=require("./engine");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function testPlaybook(){
 const start=require("node:fs").readFileSync(__dirname+"/engine.js","utf8");
 const client=require("node:fs").readFileSync(__dirname+"/index.html","utf8");
 for(const [from,to] of [["const ratingKeys","const KEYMAP"],["function pursue(","function fatigueFactor"],["function fumbleOdds","function nearestSkill"]]){
  const block=src=>src.slice(src.indexOf(from),src.indexOf(to,src.indexOf(from)));
  assert(block(start).length>0);
  assert.equal(block(start),block(client),"Local and server rules differ: "+from);
 }
}
function season(){
 const m=match([4,9]);
 let seen=false,finished=false;
 const press=(seat,b)=>{m.input(seat,b,true);m.input(seat,b,false)};
 for(let tick=0;tick<40000;tick++){
  if(tick%6===0){
   const s=m.snapshot(0),t=s.possession;
   if(s.ended){finished=true;break}
   if(s.halfBreak){
    m.resume();const h=m.snapshot(1);
    assert.equal(h.kick.team,1-t);assert.equal(h.kick.receiver,t);
    assert.equal(h.ball.x,h.kick.team===0?75:45);seen=true
   }else if(s.phase==="kick")press(s.kick.team,"action");
   else if(s.phase==="call"){
    const offense=m.snapshot(t),defense=m.snapshot(1-t);
    assert(!defense.attack&&!offense.cover&&!('offChoice' in defense));
    assert.equal(offense.attack.length,4);assert.equal(defense.cover.length,4);
    press(t,"left");press(1-t,"up");press(t,"action")
   }else if(s.phase==="live"&&s.playTime>.65&&s.playTime<.76&&!s.returnPlay&&!s.flight)press(t,"action")
  }
  m.tick()
 }
 assert(seen&&finished);
}
async function network(){
 const child=fork(__dirname+"/server.js",[],{silent:true,env:{...process.env,PORT:"0"}});
 child.stderr.pipe(process.stderr);
 try{
  const port=await new Promise((ok,no)=>{child.stdout.once("data",b=>ok(String(b).trim().split(" ").pop()));child.once("exit",()=>no(Error("Server exited")))});
  const base="http://127.0.0.1:"+port;
  const post=async(path,obj)=>await (await fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(obj)})).json();
  const rooms=async()=>await (await fetch(base+"/rooms")).json();
  const a=await post("/create",{});assert.match(a.code,/^[1-9][0-9]{3}$/);assert((await rooms()).includes(a.code));
  const b=await post("/join",{code:a.code});assert.equal(b.seat,1);assert(!(await rooms()).includes(a.code));assert((await post("/join",{code:a.code})).error);
  const poll=()=>post("/poll",{token:b.token});
  let last,seq=0;
  const ws=new WebSocket(base.replace("http","ws")+"/play");
  const send=(type,extra={})=>ws.send(JSON.stringify({type,seq:++seq,...extra}));
  ws.onopen=()=>ws.send(JSON.stringify({token:a.token}));
  ws.onmessage=e=>last=JSON.parse(e.data);
  for(let i=0;i<60&&!last;i++)await sleep(25);
  assert(last,"Install ws before running the WebSocket test");
  send("name",{name:"Ravens"});send("ready");
  await post("/input",{token:b.token,seq:1,type:"ready"});
  let s=await poll();if(!s.state)s=await poll();await sleep(100);
  send("name",{name:"Midgame"});await sleep(100);assert.equal((await poll()).seats[0].name,"Ravens");
  assert.equal(s.seats[0].name,"Ravens");assert.equal(last.state.kick.team,s.state.kick.team);
  assert.deepEqual(last.state.score,s.state.score);
  const kick={changes:[["action",true],["action",false]]};
  if(s.state.kick.team===0)send("keys",kick);else await post("/input",{token:b.token,seq:2,type:"keys",...kick});
  await sleep(150);s=await poll();assert.equal(last.state.phase,s.state.phase);assert.notEqual(s.state.phase,"kick");
  send("pause");await sleep(150);assert((await poll()).pause);
  send("ready");await post("/input",{token:b.token,seq:3,type:"ready"});await sleep(140);assert(!(await poll()).pause);
  ws.close();assert.equal((await post("/poll",{token:a.token})).seat,0);
  await post("/input",{token:b.token,seq:4,type:"leave"});assert((await post("/poll",{token:a.token})).closed)
 }finally{child.kill()}
}
(async()=>{testPlaybook();for(let i=0;i<4;i++)season();await network();console.log("Full matches, halftime, rooms, WebSocket + polling, pause and reconnection passed.")})().catch(e=>{console.error(e);process.exitCode=1});
