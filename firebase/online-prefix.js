"use strict";
const localHelp=$("help").onclick;
const statusLine=s=>$("netStatus").textContent=s;
function panel(id){
 for(const key of ["browse","waiting"])$(key).hidden=id!==key;
 if(!$("lobby").open)$("lobby").showModal();
 statusLine("");
}
for(let i=0;i<2;i++){
 $("away"+i).oninput=()=>{if(net?.seat===i)sendOnline("name",{name:$("away"+i).value})}
}
for(const tm of TEAMS)$("onlineTeam").add(new Option(tm.name,$("onlineTeam").length));
let pending=false,listing=false;
async function listRooms(){
 if(net||pending||listing||!$("lobby").open||$("browse").hidden)return;
 listing=true;
 try{
  const codes=await (await FirebaseGame.connect()).listRooms();
  if(net||pending||!$("lobby").open)return;
  $("rooms").replaceChildren(...codes.map(code=>{
   const b=document.createElement("button");b.textContent="Join "+code;b.onclick=()=>enter(code);return b
  }));
  statusLine(codes.length?"":"No open rooms yet.");
 }catch{statusLine("Room service unavailable. Try again on an approved network.")}
 finally{listing=false}
}
setInterval(listRooms,3000);
$("openRooms").onclick=()=>{panel("browse");statusLine("Connecting…");listRooms()};
$("createRoom").onclick=()=>enter();
$("codeForm").onsubmit=e=>{e.preventDefault();enter($("code").value)};
$("exitRoom").onclick=()=>{if(net)leaveRoom();$("lobby").close()};
$("lobby").oncancel=()=>{if(net)leaveRoom()};
async function enter(code){
 if(net||pending)return;
 pending=true;statusLine("Connecting…");
 let session;
 try{
  const service=await FirebaseGame.connect();
  session=await (code?service.join(code):service.create());
  if(!$("lobby").open||$("browse").hidden){session.close();return}
  const n=net={code:session.code,seat:session.seat,session,tick:-1,held:new Set(),seats:[]};
  panel("waiting");$("roomLabel").textContent="Room "+n.code;$("seatLabel").textContent="You are P"+(n.seat+1);
  for(let i=0;i<2;i++){$("away"+i).value="";$("away"+i).disabled=true}
  $("exitRoom").textContent="Leave";
  $("onlineTeam").disabled=$("readyUp").disabled=true;
  session.start(msg=>{if(net===n)receive(n,msg)},()=>disconnect(n));
 }catch(e){session?.close();if(net?.session===session)net=null;statusLine(e.message||"Unable to join")}
 finally{pending=false}
}
function sendOnline(type,fields={}){net?.session.send(type,fields)}
function leaveRoom(){
 const n=net;if(!n)return;
 net=null;n.session.close();goMenu();$("exitRoom").textContent="Back";
 for(let t=0;t<2;t++)$("scoreTeam"+t).classList.remove("locked")
}
function disconnect(n){
 if(net!==n)return;
 leaveRoom();panel("browse");statusLine("Room closed or connection lost. Create or join a new room.")
}
$("onlineTeam").onchange=()=>sendOnline("team",{team:Number($("onlineTeam").value)});
$("readyUp").onclick=()=>sendOnline("ready");
