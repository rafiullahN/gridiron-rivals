"use strict";
// The original local loop stays in index.html. Online, paint server snapshots only.
const cleanName=s=>s.replace(/[^A-Za-z0-9 ._'-]/g,"").trim().slice(0,20);
const localHelp=$("help").onclick;
const statusLine=s=>$("netStatus").textContent=s;
function panel(id){
 for(const key of ["browse","waiting","localNames"])$(key).hidden=id!==key;
 if(!$("lobby").open)$("lobby").showModal();
 statusLine("")
}
async function post(url,data,timeout=5000){
 const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),signal:AbortSignal.timeout(timeout)});
 const result=await r.json();
 if(!r.ok&&!result.closed)throw Error(result.error||"Request failed");
 return result
}
$("editLocal").onclick=()=>{
 panel("localNames");
 for(let t=0;t<2;t++){
  const field=$("nick"+t);field.value=aliases[t];field.placeholder=TEAMS[+$("team"+t).value].name
 }
};
$("saveNames").onclick=()=>{
 for(let t=0;t<2;t++)aliases[t]=cleanName($("nick"+t).value);
 $("lobby").close()
};
for(let t=0;t<2;t++){
 const corner=$("scoreTeam"+t);
 corner.title="Click to rename your team";
 corner.onclick=()=>{
  if(!game||net&&net.seat!==t)return;
  const name=prompt("Team name (blank resets to "+game.teams[t].name+")",$("name"+t).textContent);
  if(name===null)return;
  if(net)sendOnline("name",{name:cleanName(name)});
  else{aliases[t]=cleanName(name);resetScoreUI()}
 }
}
for(const tm of TEAMS)$("onlineTeam").add(new Option(tm.name,$("onlineTeam").length));
async function listRooms(){
 if(location.protocol==="file:"){statusLine("Online rooms require the hosted game. See README.md in the server package.");return}
 if(net||!$("lobby").open||$("browse").hidden)return;
 try{
  const r=await fetch("/rooms",{cache:"no-store",signal:AbortSignal.timeout(4000)});
  const codes=await r.json();
  if(net)return;
  $("rooms").replaceChildren(...codes.map(code=>{
   const b=document.createElement("button");b.textContent="Join "+code;b.onclick=()=>enter(code);return b
  }))
 }catch{statusLine("Room service unavailable. Check the hosting instructions.")}
}
setInterval(listRooms,2500);
$("openRooms").onclick=()=>{panel("browse");listRooms()};
$("createRoom").onclick=()=>enter();
$("codeForm").onsubmit=e=>{e.preventDefault();enter($("code").value)};
$("exitRoom").onclick=()=>{if(net)leaveRoom();$("lobby").close()};
$("lobby").oncancel=()=>{if(net)leaveRoom()};
let pending=false;
async function enter(code){
 if(location.protocol==="file:"){statusLine("Online rooms require the hosted game. See README.md in the server package.");return}
 if(net||pending)return;
 pending=true;statusLine("Connecting…");
 try{
  const info=await post(code?"/join":"/create",{code});
  if(!$("lobby").open||$("browse").hidden){post("/input",{token:info.token,seq:1,type:"leave"}).catch(()=>{});return}
  net={...info,last:Date.now(),seq:0,tick:-1,held:new Set(),seats:[],queue:Promise.resolve()};
  panel("waiting");$("roomLabel").textContent="Room "+info.code;
  $("seatLabel").textContent="You are P"+(info.seat+1);
  $("alias").value="";$("exitRoom").textContent="Leave";
  $("onlineTeam").disabled=$("readyUp").disabled=true;
  connect(net)
 }catch(e){statusLine(e.message)}
 finally{pending=false}
}
function connect(n){
 statusLine("Connecting…");
 try{
  const ws=n.ws=new WebSocket((location.protocol==="https:"?"wss://":"ws://")+location.host+"/play");
  ws.onopen=()=>ws.send(JSON.stringify({token:n.token}));
  ws.onmessage=e=>{if(net===n&&!n.polling){n.live=true;receive(n,JSON.parse(e.data))}};
  ws.onclose=()=>fallback(n);
  setTimeout(()=>{if(!n.live)fallback(n)},2600)
 }catch{fallback(n)}
}
async function fallback(n){
 if(net!==n||n.polling)return;
 n.polling=true;n.ws?.close();n.held.clear();
 sendOnline("release");
 while(net===n){
  try{const data=await post("/poll",{token:n.token},3500);if(n===net&&!data.retry)receive(n,data)}
  catch{if(Date.now()-n.last>14000){disconnect(n);return}await new Promise(r=>setTimeout(r,550))}
 }
}
function sendOnline(type,fields={}){
 const n=net;if(!n)return;
 const msg={type,...fields,seq:++n.seq};
 if(n.live&&!n.polling&&n.ws.readyState===1){n.ws.send(JSON.stringify(msg));return}
 n.queue=n.queue.then(()=>post("/input",{...msg,token:n.token},2500)).catch(()=>{n.held.clear();if(net===n&&type!=="release")sendOnline("release")})
}
setInterval(()=>{
 if(!net)return;
 const n=net;
 if(Date.now()-n.last>5000&&!n.polling)fallback(n);
 if(!n.polling&&n.live)sendOnline("ping");
 if(Date.now()-n.last>3200){
  statusLine("Reconnecting…");
  if(game)$("banner").textContent="Reconnecting…"
 }
},1200);
function leaveRoom(notify=true){
 const n=net;if(!n)return;
 if(notify)sendOnline("leave");
 net=null;n.ws?.close();goMenu();$("exitRoom").textContent="Back";
 for(let t=0;t<2;t++)$("scoreTeam"+t).classList.remove("locked")
}
function disconnect(n){
 if(net!==n)return;
 leaveRoom(false);panel("browse");statusLine("Room closed or connection lost. Create or join a new room.");listRooms()
}
$("onlineTeam").onchange=()=>sendOnline("team",{team:Number($("onlineTeam").value)});
$("alias").oninput=()=>sendOnline("name",{name:$("alias").value});
$("readyUp").onclick=()=>sendOnline("ready");
function waiting(n){
 const me=n.seats[n.seat],friend=n.seats[1-n.seat];
 $("onlineTeam").disabled=me.ready;$("readyUp").disabled=false;
 if(document.activeElement!==$("onlineTeam"))$("onlineTeam").value=me.team;
 for(const o of $("onlineTeam").options)o.disabled=Number(o.value)===friend?.team;
 $("alias").placeholder=TEAMS[me.team].name;
 $("matchup").textContent=friend?"Opponent • "+(friend.name||TEAMS[friend.team].name)+(friend.ready?" • Ready":" • Choosing"):"Waiting for a friend to join…";
 $("readyUp").textContent=me.ready?"Ready ✓  ·  Undo":"Ready";
 statusLine((n.polling?"HTTP polling":"WebSocket")+" connected · Both players must be ready")
}
function receive(n,msg){
 if(msg.closed)return disconnect(n);
 n.last=Date.now();if(msg.tick<=n.tick)return;
 n.tick=msg.tick;n.seats=msg.seats;
 if(!msg.state)return waiting(n);
 const s=msg.state,now=performance.now(),dt=now-s.stamp;
 const fresh=n.round!==msg.round;
 if(fresh){
  n.round=msg.round;n.sound=0;n.view=null;n.stop="";n.held.clear();poseCache.clear();
  $("lobby").close();$("menu").classList.remove("active");$("gameScreen").classList.add("active");
  $("scoreTeam"+(1-n.seat)).classList.add("locked");closeModal()
 }
 if(s.sound&&s.sound[0]>n.sound){n.sound=s.sound[0];tone(s.sound[1],s.sound[2])}
 for(const p of s.players)for(const k of ["fallAt","blockAt","catchAt","celebrateAt","shedAt","throwAt","tipAt"])if(p[k]!=null)p[k]+=dt;
 if(s.impact)s.impact.start+=dt;
 s.teams=s.ids.map(i=>TEAMS[i]);
 s.carrier=s.players.find(p=>p.id===s.carrier)||null;
 s.control=s.control.map(id=>s.players.find(p=>p.id===id)||null);
 // Smooth between actual snapshots without predicting possession or collisions.
 const old=game,steps=[];
 function tween(a,b,fields){
  if(!a||!b)return;
  for(const key of fields)if(Number.isFinite(a[key])&&Number.isFinite(b[key]))steps.push([b,key,a[key],b[key]])
 }
 if(!fresh&&old&&old.phase===s.phase&&old.half===s.half){
  for(const p of s.players)tween(old.players.find(v=>v.id===p.id),p,["x","y"]);
  tween(old.ball,s.ball,["x","y","z"]);tween(old,s,["camera"]);tween(old.flight,s.flight,["elapsed"])
 }
 n.tween={steps,now,duration:Math.min(95,Math.max(20,now-(n.arrival||now)))};n.arrival=now;
 game=s;
 const label=n.seats.map(v=>v.name).join("|");
 if(fresh||n.label!==label){n.label=label;resetScoreUI()}
 const view=[s.phase,s.possession,s.ready.join(),s.half,s.down,s.kick?.type].join("/");
 if(view!==n.view){n.view=view;updateCallUI()}
 if(s.phase==="kick")$("meterNeedle").style.left=s.kick.power*100+"%";
 const stop=s.ended?"final":s.halfBreak?"half":msg.pause?"pause":"";
 if(stop!==n.stop){
  n.stop=stop;n.held.clear();
  if(!stop)closeModal();
  else onlineModal(stop)
 }
 if(stop)$("netResume").textContent=n.seats[n.seat].ready?"Waiting for opponent…":stop==="final"?"Rematch":stop==="half"?"Start second half":"Resume";
}
function paintOnline(now){
 if(!net.tween)return;
 const a=clamp((now-net.tween.now)/net.tween.duration,0,1);
 for(const [obj,k,from,to] of net.tween.steps)obj[k]=from+(to-from)*a
}
function onlineModal(mode){
 const title=mode==="half"?"Halftime":mode==="final"?"Final score":"Match paused";
 const desc=mode==="half"?"Switch ends. P"+(other(game.possession)+1)+" kicks off.":mode==="final"?"Both players can vote for a rematch.":"WASD or arrows · G/L action · H sprint · Q switch. Both players must resume.";
 const stats=mode==="final"?'<div class="results">'+game.stats.map((s,i)=>'<div>P'+(i+1)+' · '+game.score[i]+' points<br>Pass '+s.completions+'/'+s.attempts+' · '+s.passYds+' yd<br>Rush '+s.rushYds+' yd<br>TD '+s.td+' · Tackles '+s.tackles+'<br>Fumbles '+s.fumbles+' · Turnovers '+s.turnovers+'</div>').join("")+'</div>':"";
 showModal('<div class="eyebrow">Room '+net.code+' · P'+(net.seat+1)+'</div><h2>'+title+' · '+game.score.join(" – ")+'</h2><p>'+desc+'</p>'+stats+'<div class="actions"><button id="netResume" class="primary">Ready</button><button class="secondary" id="netLeave">Leave room</button></div>');
 $("netResume").onclick=()=>sendOnline("ready");$("netLeave").onclick=()=>leaveRoom()
}
$("pause").onclick=()=>net?sendOnline("pause"):pauseGame();
$("help").onclick=()=>net?sendOnline("pause"):localHelp();
const mapKeys={KeyW:"up",ArrowUp:"up",KeyS:"down",ArrowDown:"down",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",KeyG:"action",KeyF:"action",KeyL:"action",Enter:"action",KeyQ:"switch",KeyP:"switch",ShiftRight:"switch",KeyH:"sprint",Slash:"sprint"};
for(const event of ["keydown","keyup"])window.addEventListener(event,e=>{
 if(!net||!game||net.stop)return;
 if(e.code==="Escape"){if(event==="keydown"&&!e.repeat)sendOnline("pause");return}
 const b=mapKeys[e.code];if(!b)return;
 e.preventDefault();if(e.repeat)return;
 const down=event==="keydown";
 if(down===net.held.has(b))return;
 if(down)net.held.add(b);else net.held.delete(b);
 sendOnline("keys",{changes:[[b,down]]})
});
window.addEventListener("blur",()=>{if(net&&game){net.held.clear();sendOnline("release")}});
