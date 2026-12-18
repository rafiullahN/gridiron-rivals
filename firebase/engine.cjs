// Match rules from Gridiron Rivals Coverage. Each room has its own closure.
module.exports=function match(ids,names=[]){
let halfBreak=false,sound=null,serial=0;
function tone(freq,len){sound=[++serial,freq,len]}
function updateCallUI(){
 if(game.phase==="call"&&game.ready.every(Boolean))flash("P"+(game.possession+1)+" · G OR L TO SNAP",999)
}
function checkHalf(){
 if(game.time>1e-8)return false;
 // Continue the drive once. The current play and any conversion finish normally.
 if(game.half===2&&!game.overtime&&game.score[0]===game.score[1]){
  game.overtime=true;game.time=60;keys.clear();
  flash("Overtime · 1:00",2);
  return false
 }
 keys.clear();
 if(game.half===1){halfBreak=true;game.half=2;game.time=game.halfLen}
 else{game.ended=true;game.phase="end"}
 return true
}
const W=1440,H=720,FIELD={length:120,width:53.33,leftGoal:10,rightGoal:110,view:56};
const CFG={step:1/60,walkSpeed:8.6,sprintMultiplier:1.24,accel:32,tackleRange:1.85,diveRange:3.05, catchRange:1.9,maxLive:22,jumpDuration:.50,stiffDuration:.33};
const TEAMS=[
 {name:"Bay City Breakers",short:"BC",color:"#137fc0",trim:"#fbc46b",speed:85,pass:88,def:80},
 {name:"Desert Vipers",short:"DV",color:"#cf5831",trim:"#ffe3a6",speed:89,pass:79,def:83},
 {name:"Metro Meteors",short:"MM",color:"#835ad8",trim:"#d9d3fa",speed:82,pass:92,def:80},
 {name:"Iron Valley Bulls",short:"IV",color:"#b72e4e",trim:"#e7d4c9",speed:79,pass:83,def:91},
 {name:"North Coast Wolves",short:"NC",color:"#167c6a",trim:"#b8f3df",speed:84,pass:82,def:89},
 {name:"Capital Comets",short:"CC",color:"#c09529",trim:"#ecf0fc",speed:88,pass:84,def:79},
 {name:"Lakeview Falcons",short:"LF",color:"#a63a48",trim:"#fce0cd",speed:86,pass:83,def:83},
 {name:"Atlantic Tide",short:"AT",color:"#087e86",trim:"#ffbd83",speed:91,pass:80,def:81},
 {name:"Canyon Mustangs",short:"CM",color:"#c55b24",trim:"#f7c988",speed:90,pass:81,def:80},
 {name:"Summit Yaks",short:"SY",color:"#32479c",trim:"#aed9fc",speed:80,pass:86,def:89},
 {name:"Prairie Bison",short:"PB",color:"#7a4b2f",trim:"#ffdb83",speed:79,pass:83,def:91},
 {name:"Harbor Seals",short:"HS",color:"#367381",trim:"#d3eee8",speed:83,pass:87,def:85},
 {name:"Thunder Plains",short:"TP",color:"#5a579a",trim:"#e9e6ff",speed:85,pass:83,def:87},
 {name:"Cedar City Owls",short:"CO",color:"#39613b",trim:"#ffd87d",speed:81,pass:89,def:85},
 {name:"Silver State Scorpions",short:"SS",color:"#434a54",trim:"#f7d077",speed:88,pass:81,def:85},
 {name:"Rust Belt Riveters",short:"RR",color:"#aa5d41",trim:"#dce4ef",speed:80,pass:82,def:92},
 {name:"Pacific Storm",short:"PS",color:"#21608e",trim:"#caf4ef",speed:89,pass:85,def:80},
 {name:"Gulf Pelicans",short:"GP",color:"#674972",trim:"#f3c16b",speed:84,pass:90,def:81},
 {name:"Redwood Giants",short:"RG",color:"#a93151",trim:"#dfd9a6",speed:79,pass:86,def:90},
 {name:"Sun Coast Rays",short:"SR",color:"#e29134",trim:"#eef5db",speed:91,pass:81,def:80},
 {name:"Glacier Foxes",short:"GF",color:"#5084a8",trim:"#e0f3ff",speed:89,pass:87,def:79},
 {name:"Great Lakes Stags",short:"GL",color:"#4b6474",trim:"#ffca65",speed:82,pass:84,def:89},
 {name:"Highland Rams",short:"HR",color:"#9f424f",trim:"#f8d17e",speed:81,pass:84,def:90},
 {name:"Delta Kings",short:"DK",color:"#6840a0",trim:"#f5d77e",speed:84,pass:91,def:79},
 {name:"Mountain Pumas",short:"MP",color:"#336969",trim:"#c7f2c9",speed:90,pass:83,def:80},
 {name:"Midwest Monarchs",short:"MW",color:"#5d3f8e",trim:"#e6c45d",speed:83,pass:88,def:84},
 {name:"Golden Coast Suns",short:"GS",color:"#d07d30",trim:"#f9e3ac",speed:87,pass:86,def:81},
 {name:"River City Rapids",short:"RC",color:"#244fd2",trim:"#a6e7ed",speed:90,pass:85,def:79},
 {name:"Lone Mesa Hawks",short:"LM",color:"#9b3b31",trim:"#f3c89a",speed:86,pass:82,def:87},
 {name:"Steel City Sparks",short:"SC",color:"#4d5056",trim:"#ffcb6d",speed:81,pass:85,def:90},
 {name:"Arctic Whales",short:"AW",color:"#255c7d",trim:"#e2f3ff",speed:80,pass:86,def:90},
 {name:"Twin Valley Lynx",short:"TV",color:"#408155",trim:"#f3eee0",speed:90,pass:82,def:82},

];
// Balance first. Defense affects several positions, so one defense point costs
// three points. QB running and each WR speed cost two, other categories one.
function baseRoster(t,i){
 const speed=t.speed-84,aim=t.pass-84;
 const split=[-3,2,4,-2,1,-4,3,-1][i%8];
 const pace=Math.round(-(2*speed+aim)/6);
 const hands=Math.round(-(speed+2*aim)/4);
 const defense=Math.round((t.def-84)*.55);
 // Match quicker receivers with less reliable hands.
 const r={speed:t.speed,pass:t.pass,wr1:84+pace+split,wr2:84+pace-split,
 hands1:84+hands-split,hands2:84+hands+split,def:84+defense};
 const rest=-(2*speed+aim+4*pace+2*hands+3*defense);
 r.line=84+Math.round(rest*.56)+(i*5%7)-3;r.leg=168+rest-r.line;
 return r
}
const balanced=TEAMS.map(baseRoster);
balanced.forEach((r,i)=>Object.assign(TEAMS[i],r));
// Only after equalizing the base rosters, distribute small specialty bonuses.
// Ten teams receive three weighted points. The Seals get six instead.
const specialties={
 BC:{pass:1,hands1:1,hands2:1},MM:{speed:1,pass:1},NC:{def:1},
 AT:{speed:1,line:1},SY:{def:1},CO:{hands1:1,hands2:1,line:1},
 PS:{wr1:1,hands1:1},GF:{speed:1,pass:1},RC:{wr2:1,hands2:1},
 SC:{def:1},HS:{def:1,pass:1,hands1:1,hands2:1}
};
for(const team of TEAMS){
 for(const [key,n] of Object.entries(specialties[team.short]||{}))team[key]+=n
}
// Copy the selected team so a nickname never changes the base roster.
const ratingKeys=["speed","pass","wr1","wr2","hands1","hands2","leg","line","def"];
function matchTeam(id,name){
 const team={...TEAMS[id]};
 if(name==="Goat=Rafi")for(const key of ratingKeys)team[key]=100;
 return team
}
// Every route point is [yards past the line, lateral yards from midfield].
// Rendering and movement use the same coordinates for both directions.
const OFF_PLAYS=[
 {id:"slant",name:"Quick Slants",type:"Pass",routes:[[[3,-13],[10,-4],[23,-4]],[[3,13],[10,4],[23,4]]]},
 {id:"deep",name:"Deep Corners",type:"Pass",routes:[[[9,-13],[19,-21],[26,-21]],[[9,13],[19,21],[26,21]]]},
 {id:"inside",name:"Run Middle",type:"Run",lane:0},
 {id:"sweep",name:"Run Bottom",type:"Run",lane:1},
 {id:"fly",name:"Double Fly",type:"Pass",routes:[[[26,-13]],[[26,13]]]},
 {id:"cross",name:"Double Cross",type:"Pass",routes:[[[4,-13],[11,13],[21,13]],[[8,13],[15,-13],[24,-13]]]},
 {id:"draw",name:"Run Top",type:"Run",lane:-1},
 {id:"post",name:"Post & Out",type:"Pass",routes:[[[9,-13],[22,1]],[[6,13],[6,22]]]},
 {id:"wheel",name:"Out & Up",type:"Pass",routes:[[[4,-13],[5,-21],[23,-21]],[[6,13],[14,4],[24,4]]]},
 {id:"hook",name:"Curl & Go",type:"Pass",routes:[[[24,-13]],[[11,13],[8,17]]]},
 {id:"flat",name:"Short Outs",type:"Pass",routes:[[[4,-13],[4,-22]],[[4,13],[4,22]]]},
 {id:"seam",name:"Split Seams",type:"Pass",routes:[[[5,-5],[24,-5]],[[5,5],[24,5]]]}
];
function offenseCards(n){
 const ids=[
  ["inside","slant","cross","fly"],
  ["draw","flat","hook","deep"],
  ["sweep","slant","post","wheel"],
  ["inside","flat","cross","seam"],
  ["sweep","slant","hook","deep"],
  ["draw","flat","post","fly"]
 ][n%6];
 return ids.map(id=>OFF_PLAYS.find(p=>p.id===id))
}
// Corner assignments are ordered by starting sideline, independent of possession direction.
// The middle defender stays available for the human player.
const DEF_PLAYS=[
 {id:"top",name:"Top Blitz",jobs:["rush","man"]},
 {id:"bottom",name:"Bottom Blitz",jobs:["man","rush"]},
 {id:"double",name:"Double Blitz",jobs:["rush","rush"]},
 {id:"man",name:"Man Coverage",jobs:["man","man"]},
 {id:"press",name:"Press Coverage",jobs:["press","press"]},
 {id:"mid",name:"Mid Zone",jobs:["mid","mid"]},
 {id:"two",name:"Cover 2",jobs:["half","half"]},
 {id:"prevent",name:"Prevent",jobs:["deep","deep"]},
 {id:"robber",name:"Robber",jobs:["inside","inside"]},
 {id:"swap",name:"CB Swap",jobs:["cross","cross"]},
 {id:"zoneRush",name:"Zone Blitz",jobs:["half","rush"]}
];
function defenseCards(n){
 const find=id=>DEF_PLAYS.find(play=>play.id===id);
 const covers=["man","mid","press","two","swap","prevent","robber"];
 const list=[find(n%2?"bottom":"top"),find(covers[n%7]),find("double"),
             find(n%4===3?"zoneRush":covers[(n+3)%7])];
 return list
}
function assignCoverage(){
 const corners=game.players.filter(v=>v.role==="CB").sort((a,b)=>a.spawnY-b.spawnY);
 const wide=passReceivers();
 const play=DEF_PLAYS[game.defChoice];
 corners.forEach((cb,i)=>{
  cb.lane=i===0?-1:1;
  cb.job=play.jobs[i];
  cb.mark=wide[cb.job==="cross"?1-i:i]?.id
 })
}
function cornerVelocity(p,qb,d){
 const mid=FIELD.width/2,job=p.job,side=p.lane;
 const mark=game.players.find(v=>v.id===p.mark&&!v.knocked);
 const go=(x,y,m=1)=>toward(p,{x:clamp(x,.4,119.6),y:clamp(y,1,FIELD.width-1)},p.speed*m);
 if(job==="rush"){
  // Attack from outside the three blockers, then turn upfield to the QB.
  if((p.x-game.los)*d>.4&&Math.abs(p.y-mid)>5)
   return go(game.los-d*1.6,mid+side*4.8);
  return go(qb.x+qb.vx*.14,qb.y+qb.vy*.14)
 }
 if(job==="mid"||job==="half"||job==="deep"){
  const depth=job==="mid"?6:job==="half"?12:19;
  const center=mid+side*(job==="mid"?7:13);
  // Only react to players actually entering this half, never read their routes.
  const threats=receivers().filter(r=>!r.knocked&&(r.y-mid)*side>=0);
  const threat=threats.sort((a,b)=>d*(b.x-a.x)||Math.abs(a.y-center)-Math.abs(b.y-center))[0];
  let x=game.los+d*depth,y=center;
  if(threat){
   y+=clamp((threat.y-center)*.75,-7,7);
   if(job!=="mid"&&(threat.x-x)*d>-3)x=threat.x+d*2.8;
   if(job==="mid"&&Math.abs(threat.x-x)<5){y=threat.y;x=threat.x+d*1.5}
  }
  return go(x,y,.97)
 }
 if(!mark)return go(game.los+d*7,p.spawnY);
 // Keep one fixed assignment through crosses. Press closes the gap at the snap.
 const cushion=job==="press"?(game.playTime<.72?.25:1.3):job==="inside"?1.6:2.2;
 const shade=job==="inside"?clamp(mid-mark.y,-4,4):0;
 // Stagger the two crossing paths until both corners clear the middle.
 const stagger=job==="cross"&&(p.y-mid)*side>-2?side*2.1:0;
 const x=mark.x+d*(cushion+stagger)+mark.vx*.12,y=mark.y+mark.vy*.16+shade;
 return go(x,y,job==="press"||dist(p,mark)>4?1:.94)
}
const KEYMAP=[
 {up:"KeyW",down:"KeyS",left:"KeyA",right:"KeyD",action:["KeyG","KeyF"],switch:["KeyQ"],jump:[],sprint:["KeyH"],plays:["KeyW","KeyA","KeyS","KeyD"]},
 {up:"ArrowUp",down:"ArrowDown",left:"ArrowLeft",right:"ArrowRight",action:["KeyL","Enter","KeyK","NumpadEnter"],switch:["ShiftRight","KeyP"],jump:[],sprint:["Slash","KeyO"],plays:["ArrowUp","ArrowLeft","ArrowDown","ArrowRight"]}
];
const keys=new Set();
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sideDir=t=>t===(game?.half===2?1:0)?1:-1;
const other=t=>1-t;
const ord=n=>["","1st","2nd","3rd","4th"][n]||n+"th";
const ownSpot=(t,y=25)=>sideDir(t)>0?10+y:110-y;
const yardsToGoal=(t,x)=>sideDir(t)>0?110-x:x-10;
const yardLabel=x=>{let a=clamp(Math.round(x-10),0,100);return a===50?"50-yard line":a<50?"Left "+a:"Right "+(100-a)};
let game=null, paused=false, nextId=1, lastTime=0, accum=0, audio=null;
function newMatch(){

 const teams=ids.map((id,i)=>matchTeam(id,names[i]));
 game={teams,score:[0,0],stats:[newStats(),newStats()],half:1,halfLen:120,time:120,
 possession:0,los:35,first:45,down:1,phase:"kick",kick:null,players:[],control:[null,null],ready:[false,false],offChoice:0,defChoice:0,special:null,
 carrier:null,ball:null,flight:null,target:0,playTime:0,playType:"",completedPass:false,camera:60,banner:"",bannerUntil:0,feedback:"",returnPlay:false,stamina:[100,100],ended:false,paused:false};
 nextId=1;keys.clear();paused=false;
 game.openingKicker=Math.random()<.5?0:1;kickoff(game.openingKicker,other(game.openingKicker));tone(360,.15);
}
function newStats(){return{plays:0,attempts:0,completions:0,passYds:0,rushYds:0,td:0,fumbles:0,turnovers:0,tackles:0}}
function flash(text,seconds=2.1){
 // Keep major events readable through immediate contact. Scores take priority.
 const score=/touchdown|safety|two points|field goal|extra point/i.test(text);
 const takeaway=/interception|fumble|turnover/i.test(text);
 const snap=text.includes("TO SNAP");
 if(game.bigEvent&&game.bannerUntil>0&&!score&&!takeaway&&!snap&&game.phase!=="kick")return;
 if(/^(SNAP · LIVE|RETURN · LIVE|KICK AWAY|PASS TO|STIFF ARM)| possession$/.test(text)||game.phase==="kick"){
  game.banner="";game.bannerUntil=0;game.bigEvent=false;return
 }
 game.bigEvent=score||takeaway;
 game.banner=text.replace("Field goal is good!","Field goal +3").replace("Extra point is good!","Extra point +1")
  .replace("Touchback · possession at own 25","Touchback").replace(" · Return ends","").replace("Tackle by #","Tackle #").replace("Incomplete pass","Incomplete");
 game.bannerUntil=takeaway?1.35:seconds
}
function setPhase(phase){game.phase=phase;updateCallUI()}
function choosePlay(t,i){
 if(game.phase!=="call"||game.ready[t]||i<0||i>3)return;
 if(t===game.possession){
  const pick=game.attack[i];game.special=pick.kick||null;
  game.offChoice=Math.max(0,OFF_PLAYS.indexOf(pick));
 }else{
  if(!game.ready[game.possession])return;
  game.defChoice=DEF_PLAYS.indexOf(game.cover[i]);
 }
 game.ready[t]=true;game.revealed=true;tone(490,.04);updateCallUI();
 if(t===game.possession){const e=other(t),held=KEYMAP[e].plays.findIndex(code=>keys.has(code));if(held>=0)choosePlay(e,held);}
 if(game.ready.every(Boolean))keys.clear();
}
function player(team,role,x,y,num,speed=1){let tm=game.teams[team];
 const rating=role==="WR"?(num===81?tm.wr1:tm.wr2):role==="OL"?tm.line:["DL","LB","CB","S"].includes(role)?tm.def:tm.speed;
 return{id:nextId++,team,role,x,y,vx:0,vy:0,number:num,speed:role==="RET"?8:(CFG.walkSpeed*(.9+(rating-80)*.012))*speed,route:[],routeIndex:0,spawnX:x,spawnY:y,face:sideDir(team),dive:0,stumble:0,jump:0,stiff:0,stiffHit:false}}
function setupFormation(){
 game.loose=null;game.secure=0;
 let t=game.possession,d=sideDir(t),e=other(t),x=game.los,y=FIELD.width/2;
 let p=[
 player(t,"QB",x-d*3.8,y,12,.9),player(t,"OL",x-d*.6,y,64,.72),
 player(t,"WR",x-d*1.5,y-13,81,1.08),player(t,"WR",x-d*1.5,y+13,88,1.08),
 player(t,"OL",x-d*0.6,y-2.8,66,.72),player(t,"OL",x-d*.6,y+2.8,72,.72),
 player(e,"DL",x+d*2.5,y-2.8,91,.83),player(e,"DL",x+d*2.5,y+2.8,95,.83),
 player(e,"CB",x+d*5,y-12,21,1.20),player(e,"CB",x+d*5,y+12,23,1.20),
 player(e,"LB",x+d*8,y,52,.94),player(e,"DL",x+d*2.5,y,93,.83)];
 p.forEach(v=>{v.x=clamp(v.x,.8,119.2);v.y=clamp(v.y,1,52.3)});
 game.players=p;game.control[t]=p[0];game.control[e]=p[10];game.carrier=p[0];game.ball={x:p[0].x,y:p[0].y,z:0};game.flight=null;game.target=0;game.returnPlay=false;game.completedPass=false;game.stamina=[100,100];
 game.ready=[false,false];game.revealed=false;
 game.attack=offenseCards(game.stats[t].plays);
 game.cover=defenseCards(game.stats[t].plays);
 if(game.down===4)game.attack[3]=yardsToGoal(t,x)<=50?{id:"kick",name:"Field Goal",kick:"fieldGoal"}:{id:"kick",name:"Punt",kick:"punt"};
 if(game.tryPoint)game.attack=[OFF_PLAYS[2],OFF_PLAYS[0],OFF_PLAYS[1],{id:"kick",name:"Kick +1",kick:"extra"}];
 game.camera=clampCamera(x);
}
function beginDrive(t,x){
 game.possession=t;game.los=clamp(x,10.5,109.5);game.down=1;game.first=clamp(game.los+sideDir(t)*20,10,110);game.special=null;game.offChoice=0;game.defChoice=0;game.playTime=0;
 setupFormation();setPhase("call");flash(game.teams[t].short+" possession");
}
function receivers(){return game.players.filter(p=>p.team===game.possession&&(p.role==="WR"||p.role==="RB"))}
function passReceivers(){return receivers().filter(p=>!p.knocked).sort((a,b)=>a.spawnY-b.spawnY)}
function currentReceiver(){let r=passReceivers();return r[clamp(game.target,0,r.length-1)]||null}
function canPass(){return game.carrier&&game.carrier.role==="QB"&&!game.returnPlay&&(game.carrier.x-game.los)*sideDir(game.possession)<.15&&game.playType!=="run"}
function startPlay(){
 if(game.phase!=="call")return;
 if(game.special){startKick(game.special,game.possession,other(game.possession));return}
 const t=game.possession,d=sideDir(t),chosen=OFF_PLAYS[game.offChoice],p=game.players, x=game.los,y=FIELD.width/2;
 game.keepQB=true;game.playType=chosen.type==="Run"?"run":"pass";game.completedPass=false;game.playTime=0;game.returnPlay=false;game.stats[t].plays++;
 assignCoverage();
 let wr=receivers().filter(q=>q.role==="WR");
 wr.forEach((r,i)=>{
  r.route=(chosen.routes?.[i]||[]).map(([dx,dy])=>({x:clamp(x+d*dx,1,119),y:clamp(y+dy,1,FIELD.width-1)}))
 });
 game.carrier=p[0];game.control[t]=p[0];game.control[other(t)]=p[10];game.flight=null;
 setPhase("live");flash("SNAP · LIVE",.8);tone(600,.07);
}

/* Kickoffs, punts and field goals. */
function kickoff(kicker,receiver){
 game.possession=receiver;game.players=[];game.carrier=null;game.flight=null;game.los=ownSpot(receiver,25);game.camera=clampCamera(game.los);
 startKick("kickoff",kicker,receiver);
}
function startKick(type,team,receiver){
 game.loose=null;game.secure=0;
 let label={kickoff:"Kickoff",punt:"Punt",fieldGoal:"Field goal",extra:"Extra point"}[type];
 game.kick={type,team,receiver,label,elapsed:0,power:0};
 if(type==="kickoff"){
  game.players=[];game.control=[null,null];game.returnPlay=false;
  for(let i=0;i<6;i++){
   game.players.push(player(team,i<3?"DL":i===3?"LB":"CB",ownSpot(team,29-(i%2)*4),5+i*8.5,10+i,i<3?.83:i===3?.94:1.20));
   game.players.push(player(receiver,"CB",ownSpot(receiver,44-(i%2)*4),5+i*8.5,21+i));
  }
 game.carrier=null;game.ball={x:ownSpot(team,35),y:FIELD.width/2,z:0};game.camera=clampCamera(game.ball.x)}
 if(type==="extra"){game.tryPoint=false;game.carrier=null;game.ball={x:sideDir(team)>0?100:20,y:FIELD.width/2,z:0};game.camera=clampCamera(game.ball.x)}
 if(type==="punt"||type==="fieldGoal"){game.ball={x:game.los-sideDir(team)*6,y:FIELD.width/2,z:0};game.carrier=null}
 setPhase("kick");flash(label+" · P"+(team+1));
}
function finishKick(){
 let k=game.kick,p=k.power,t=k.team,e=k.receiver,d=sideDir(t);tone(330,.2);
 if(k.type==="fieldGoal"||k.type==="extra"){
   let distance=k.type==="extra"?33:yardsToGoal(t,game.los)+17;
   let accuracy=1-Math.abs(p-.5)*2;
   let range=27+accuracy*42+(game.teams[t].leg-83)*.45,good=Math.abs(p-.5)<=.10&&range>=distance;
   if(good){game.score[t]+=k.type==="extra"?1:3;game.feedback=k.type==="extra"?"Extra point is good!":"Field goal is good!"}
   else game.feedback=k.type==="extra"?"Extra point missed":"Field goal missed";
   let text=game.feedback;
   transition(text,()=>{if(checkHalf())return;if(k.type==="extra"||good)kickoff(t,other(t));else beginDrive(other(t),clamp(game.los,15,105))},1.2);return;
 }
 let landing=k.type==="kickoff"?ownSpot(e,clamp(32-p*30,3,32)):clamp(game.los+d*(22+p*34),1,119);
 // A very long kick is a touchback, otherwise the receiving player can return it.
 if(yardsToGoal(other(e),landing)<=0){transition("Touchback · possession at own 25",()=>{if(!checkHalf())beginDrive(e,ownSpot(e,25))},1.0);return}
 const from=game.ball.x;
 game.airKick={from,landing,elapsed:0,duration:Math.max(.65,Math.abs(from-landing)/32)};
 game.control=[null,null];game.carrier=null;
 game.players.push(player(e,"RET",landing,FIELD.width/2,19));
 setPhase("airKick");flash("KICK AWAY",.5);
}
function setupReturn(t,x){
 game.possession=t;game.returnPlay=true;game.playType="return";game.completedPass=false;game.playTime=0;game.flight=null;game.special=null;game.stamina=[100,100];
 let d=sideDir(t),e=other(t),y=FIELD.width/2;
 let p=[player(t,"RET",x,y,19,1.08)];
 for(let i=0;i<5;i++)p.push(player(t,"OL",clamp(x+d*(5+(i%2)*2),1,119),5+i*10,40+i,.86));
 for(let i=0;i<6;i++)p.push(player(e,i===2?"LB":"CB",clamp(x+d*(20+(i%2)*3),1,119),4+i*9,20+i,.97));
 game.players=p;game.carrier=p[0];game.control[t]=p[0];game.control[e]=p[8];game.ball={x,y,z:0};game.camera=clampCamera(x);setPhase("live");flash("RETURN · LIVE",1.2);
}

function switchPlayer(t){
 if(!game||game.loose||game.phase!=="live")return;
 if(t===game.possession){return}
 else{
  let target=game.carrier||game.ball,arr=game.players.filter(p=>p.team===t&&!["DL","OL"].includes(p.role)).sort((a,b)=>dist(a,target)-dist(b,target));
  let i=arr.indexOf(game.control[t]);game.control[t]=arr[(i+1)%Math.min(3,arr.length)]||arr[0];tone(450,.045)
 }
}
function action(t){
 if(!game||game.loose)return;
 
 if(game.phase==="call"){if(t===game.possession){if(game.ready.every(Boolean))startPlay();else flash("Both players must choose a play",1.1)}return}
 if(game.phase==="kick"){if(t===game.kick.team)finishKick();return}
 if(game.phase!=="live")return;
 if(t===game.possession&&canPass()){throwPass();return}
 if(t===game.possession&&game.carrier){if(stiffTargets(game.carrier,2.9).length)stiffArm(game.carrier);else jumpPlayer(t);return}
 if(t!==game.possession){
  let defender=game.control[t],carrier=game.carrier;if(!defender||defender.stumble>0||game.secure>0)return;
  // During a pass, a legal dive can knock a receiver out of the catch.
  if(game.flight){
   let r=game.players.filter(p=>p.team!==t&&!p.knocked&&["WR","RB"].includes(p.role)).sort((a,b)=>dist(a,defender)-dist(b,defender))[0];
   if(!r)return;
   defender.dive=.24;
   let d=dist(r,defender);
   if(d<=CFG.diveRange){r.knocked=true;r.jump=0;defender.vx=defender.vy=0;tone(145,.06)}
   else {defender.vx=13*(r.x-defender.x)/d;defender.vy=13*(r.y-defender.y)/d}
   return;
  }
  if(carrier&&carrier.stiff>0&&!carrier.stiffHit)resolveStiffArm(carrier);
  let defenseFactor=1+(game.teams[t].def-85)*.009;
  if(carrier&&dist(defender,carrier)<CFG.diveRange*defenseFactor*(carrier.jump>0?.86:1)){if(!evadesTackle(carrier)){tackle(defender);return} defender.missedCarrier=carrier.id;}
  defender.dive=.24;
  if(carrier){let dx=carrier.x-defender.x,dy=carrier.y-defender.y,m=Math.hypot(dx,dy)||1;defender.vx=dx/m*13;defender.vy=dy/m*13}
  tone(180,.045);
 }
}
// Jump is a short arcade leap, repeatable on landing; it is not invulnerability.
// A shared 1.5 second window prevents alternating moves from bypassing fatigue.
function recordMove(p){
 p.repeatCount=p.recovery>0?Math.min(3,p.repeatCount+1):0;
 p.recovery=1.5
}
function jumpPlayer(t){
 if(!game||game.phase!=="live")return;
 const p=game.control[t];if(!p||p.jump>0||p.knocked)return;
 recordMove(p);p.jump=CFG.jumpDuration;
 tone(540,.06);
}
function jumpHeight(p){
 return p&&p.jump>0?Math.sin(Math.PI*(1-p.jump/CFG.jumpDuration))*24:0
}
function stiffTargets(p,range){
 const k=KEYMAP[p.team],dx=Number(keys.has(k.right))-Number(keys.has(k.left));
 const facing=p.stiff>0?p.stiffFace:(dx||p.face||sideDir(p.team));
 return game.players.filter(q=>q.team!==p.team&&!q.knocked&&(q.x-p.x)*facing>0.05&&Math.abs(q.y-p.y)<=1.9&&dist(p,q)<range).sort((a,b)=>dist(a,p)-dist(b,p));
}
function stiffArm(p){
 recordMove(p);
 const k=KEYMAP[p.team];p.stiffFace=Number(keys.has(k.right))-Number(keys.has(k.left))||p.face||sideDir(p.team);
 p.stiff=CFG.stiffDuration;p.stiffHit=false;
 flash("STIFF ARM",.5);tone(245,.06);
}
function resolveStiffArm(p){
 if(!p||p.stiff<=0||p.stiffHit)return;
 let enemy=stiffTargets(p,2.9)[0];
 if(!enemy)return;
 let dx=enemy.x-p.x,dy=enemy.y-p.y,m=Math.hypot(dx,dy)||1;
 enemy.x=clamp(enemy.x+dx/m*1.8,.3,119.7);enemy.y=clamp(enemy.y+dy/m*1.8,0,FIELD.width);
 enemy.vx=dx/m*5;enemy.vy=dy/m*5;enemy.stumble=.38;enemy.shedAt=performance.now();p.stiffHit=true;impactShake(4,105);flash("DEFENDER SHED",.65);tone(310,.07);
}
function throwPass(){
 let q=game.carrier,r=currentReceiver();if(!q||!r)return;
 let t=game.possession,d=sideDir(t),lead=clamp(dist(q,r)/20,.20,.95);
 let tx=clamp(r.x+r.vx*lead+d*.6,0,120),ty=clamp(r.y+r.vy*lead,0,FIELD.width);
 let distance=Math.hypot(tx-q.x,ty-q.y),duration=clamp(distance/24,.28,1.35);
 // Team accuracy and pressure affect catch location modestly, not a hidden instant miss.
 let nearest=Math.min(...game.players.filter(v=>v.team!==t).map(v=>dist(v,q)));
 let spread=(100-game.teams[t].pass)/45+(nearest<3?.9:0);
 tx=clamp(tx+(Math.random()-.5)*spread,0,120);ty=clamp(ty+(Math.random()-.5)*spread,0,FIELD.width);
 q.throwAt=performance.now();game.stats[t].attempts++;game.flight={from:{x:q.x,y:q.y},to:{x:tx,y:ty},elapsed:0,duration,target:r.id,origin:game.los};
 game.ball={x:q.x,y:q.y,z:0};game.carrier=null;game.control[t]=null;flash("PASS TO #"+r.number,1);tone(720,.1);
}

/* Physics and AI: fixed timestep keeps movement independent of frame rate. */
function humanVelocity(p,dt){
 const k=KEYMAP[p.team];let vx=Number(keys.has(k.right))-Number(keys.has(k.left)),vy=Number(keys.has(k.down))-Number(keys.has(k.up));

 let m=Math.hypot(vx,vy);if(m){vx/=m;vy/=m}
 // An intended receiver follows the pass landing point unless the player overrides movement.
 if(!m&&game.flight&&game.flight.target===p.id)return toward(p,game.flight.to,p.speed*1.03);
 let sprint=k.sprint.some(x=>keys.has(x))&&game.stamina[p.team]>1&&m>0;
 if(sprint)game.stamina[p.team]=Math.max(0,game.stamina[p.team]-dt*25);else game.stamina[p.team]=Math.min(100,game.stamina[p.team]+dt*17);
 return [vx*p.speed*(sprint?CFG.sprintMultiplier:1),vy*p.speed*(sprint?CFG.sprintMultiplier:1)]
}
function toward(p,pt,speed=p.speed){let dx=pt.x-p.x,dy=pt.y-p.y,m=Math.hypot(dx,dy);return m>.22?[dx/m*speed,dy/m*speed]:[0,0]}
// Anticipate a runner's path without seeing any future user input.
function pursue(p,c){
 const gap=dist(p,c);
 const lead=clamp((gap-2)/Math.max(1,p.speed)*.46,0,.52);
 return toward(p,{x:clamp(c.x+c.vx*lead,0,120),y:clamp(c.y+c.vy*lead,0,FIELD.width)},p.speed*(p.role==="CB"?1.04:1))
}
function runRoute(p){
 const last=p.route.length-1;
 let target=p.route[p.routeIndex];
 if(!target)return [0,0];
 // Advance on reaching a cut or passing it, even when bumped sideways.
 while(p.routeIndex<last){
  const from=p.routeIndex?p.route[p.routeIndex-1]:{x:p.spawnX,y:p.spawnY};
  const past=(p.x-target.x)*(target.x-from.x)+(p.y-target.y)*(target.y-from.y)>=0;
  if(dist(p,target)>.85&&!past)break;
  target=p.route[++p.routeIndex]
 }
 return toward(p,target)
}
function aiVelocity(p){
 const t=game.possession,d=sideDir(t),c=game.carrier,off=p.team===t;
 if(game.returnPlay&&!off)return pursue(p,c||game.ball);
 if(off){
  if(game.flight&&p.id===game.flight.target)return toward(p,game.flight.to,p.speed*1.06);
  const run=game.playType==="run"&&c?.role==="QB";
  if(c&&p!==c&&(game.returnPlay||c.role!=="QB"||run&&p.role==="WR"||run&&game.playTime>1.15)){
   const lane=run?(OFF_PLAYS[game.offChoice].lane||0):0;
   const anchor={x:c.x+3*d,y:clamp(c.y+lane*7,1,FIELD.width-1)};
   const threats=game.players.filter(v=>v.team!==t&&!v.knocked&&v.stumble<=0);
   const cost=v=>dist(v,p)+dist(v,anchor)*.75+((v.x-c.x)*d<-2?6:0);
   const enemy=threats.sort((a,b)=>cost(a)-cost(b))[0];
   return enemy?toward(p,{x:enemy.x-d*.55,y:enemy.y},p.speed*.93):[0,0]
  }
  if(p.role==="OL"){
   const blocker=game.players.find(v=>v.team!==t&&v.role==="DL"&&Math.abs(v.spawnY-p.spawnY)<.5);
   if(blocker&&blocker.shed)return [0,0];
   if(blocker)return toward(p,{x:blocker.x-d*.65,y:blocker.y},p.speed*.85)
  }
  return runRoute(p)
 }
 if(game.flight){
  const land=game.flight.to;
  if(p.role==="DL")return toward(p,game.ball,p.speed*.88);
  const gap=dist(p,land),remaining=game.flight.duration-game.flight.elapsed;
  if(remaining<.18&&gap<1.75&&gap>.85&&!p.jump&&!p.knocked)p.jump=CFG.jumpDuration;
  return toward(p,land,p.speed)
 }
 if(!c)return [0,0];
 if(c.role!=="QB"||(c.x-game.los)*d>.15||(game.playType==="run"&&game.playTime>.38))return pursue(p,c);
 if(p.role==="DL"){
  const blocked=game.players.some(v=>v.team===t&&v.role==="OL"&&dist(v,p)<1.5);
  // A long block eventually breaks. Better pass protection buys the QB more time.
  if(blocked&&!p.blockStart)p.blockStart=game.playTime;
  const protection=game.teams[t].line-game.teams[p.team].def;
  const wait=clamp(1.65+protection*.035+(p.number%3)*.27,1.1,2.9);
  if(p.blockStart&&game.playTime-p.blockStart>wait)p.shed=true;
  if(p.shed)return pursue(p,c);
  if(blocked){
   const outside=p.spawnY<FIELD.width/2?-1:1;
   return toward(p,{x:p.x-d*.8,y:p.y+outside*2.6},p.speed*.68)
  }
  return toward(p,c,p.speed*.94)
 }
 if(p.role==="CB")return cornerVelocity(p,c,d);
 const depth=DEF_PLAYS[game.defChoice].id==="prevent"?16:7;
 return toward(p,{x:clamp(game.los+d*depth,1,119),y:FIELD.width/2},p.speed*.94)
}
function fatigueFactor(distance){let steps=Math.floor(distance/10);return Math.pow(.95,steps-Math.floor(steps/4))*Math.pow(.90,Math.floor(steps/4))}
function integrate(p,dt){
 if(p.recovery>0){
  p.recovery=Math.max(0,p.recovery-dt);
  if(p.recovery<1e-8){p.repeatCount=0;p.recovery=0}
 }
 if(p.knocked){p.vx=p.vy=0;return}
 let controlled=game.control[p.team]===p, v;
 p.jump=Math.max(0,p.jump-dt);if(p.jump<1e-8)p.jump=0;
 p.stiff=Math.max(0,p.stiff-dt);
 if(p.dive>0){p.dive-=dt;v=[p.vx*.98,p.vy*.98]}
 else v=controlled?humanVelocity(p,dt):aiVelocity(p);
 if(p.stumble>0){p.stumble-=dt;v=v.map(a=>a*.48)}
 const kickoffReturn=game.returnPlay&&game.playType==="return"&&game.kick?.type==="kickoff";
 if(kickoffReturn&&p.team!==game.possession){const m=Math.hypot(...v),speed=game.carrier.speed*1.09*1.10; if(m>0)v=v.map(n=>n/m*speed);}
 if(p===game.carrier)v=v.map(n=>n*(kickoffReturn?1.09:1.035)*(!kickoffReturn&&p.role!=="QB"?fatigueFactor(p.carryDistance||0):1));
 p.evade=Math.max(0,(p.evade||0)-dt);
 if(p===game.carrier){const m=Math.hypot(...v),old=p.lastMove;
 if(m>.1){const dir=v.map(n=>n/m);if(old&&dir[0]*old[0]+dir[1]*old[1]<.75)p.evade=.24;p.lastMove=dir;}
 }
 // Apply recovery to actual speed, independent of the acceleration curve.
 const factor=1-.06*(p.repeatCount||0)*Math.min(1,(p.recovery||0)/.4);
 const recovering=controlled&&p.dive<=0&&p.stumble<=0;
 if(recovering){p.vx/=p.lastFactor||1;p.vy/=p.lastFactor||1}
 p.lastFactor=recovering?factor:1;
 // Redirect existing momentum immediately. Acceleration from rest stays unchanged.
 if(controlled&&p.dive<=0&&p.stumble<=0){
  const wanted=Math.hypot(...v),speed=Math.hypot(p.vx,p.vy);
  if(wanted>0){
   const ratio=Math.min(speed,wanted)/wanted;
   p.vx=v[0]*ratio;p.vy=v[1]*ratio
  }
 }
 let oldX=p.x;
 let a=clamp(CFG.accel*dt/Math.max(p.speed,1),0,1);
 p.vx+=(v[0]-p.vx)*a;p.vy+=(v[1]-p.vy)*a;
 p.vx*=p.lastFactor;p.vy*=p.lastFactor;
 if(Math.abs(p.vx)>.1)p.face=Math.sign(p.vx);
 p.x=clamp(p.x+p.vx*dt,.25,119.75);p.y=clamp(p.y+p.vy*dt,-.4,FIELD.width+.4);
 if(p===game.carrier&&p.role!=="QB"){
  p.carryStart??=oldX;
  p.carryDistance=Math.max(p.carryDistance||0,(p.x-p.carryStart)*sideDir(p.team))
 }
}
function collisionPairs(){
 const ps=game.players;
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
 let a=ps[i],b=ps[j],dx=b.x-a.x,dy=b.y-a.y,m=Math.hypot(dx,dy),min=a.team===b.team?1.25:1.1; const matchup=(a.role==="CB"&&b.role==="WR")||(b.role==="CB"&&a.role==="WR");
 if(matchup&&!game.returnPlay&&game.playType==="pass"&&a.team!==b.team&&a!==game.carrier&&b!==game.carrier)continue;
 if((a.shed&&b.role==="OL")||(b.shed&&a.role==="OL"))continue;
 if(m<min&&m>.001){let push=(min-m)/2;a.x-=dx/m*push;a.y-=dy/m*push;b.x+=dx/m*push;b.y+=dy/m*push;if(a.team!==b.team&&a!==game.carrier&&b!==game.carrier&&(game.returnPlay||game.phase==="airKick"||game.playType==="run"||[a.role,b.role].some(r=>r==="OL"||r==="DL"))){let blocker=a.team===game.possession?a:b,defender=blocker===a?b:a;blocker.vx*=.65;blocker.vy*=.65;defender.vx*=.35;defender.vy*=.35;blocker.blockAt=defender.blockAt=performance.now();}}
 }
}
// A tip is an unfinished pass. Only a fumble can be picked up off the turf.
function handling(p){
 const t=game.teams[p.team];
 return p.role==="WR"?(p.number===81?t.hands1:t.hands2):84
}
function tipOdds(r,contested){return clamp(.065+(84-handling(r))*.004+(contested?.035:0),.025,.15)}
// One roll for each successful in-field tackle, including user dives.
function fumbleOdds(){return .03}
function nearestSkill(team,pt){
 return game.players.filter(v=>v.team===team&&!v.knocked&&!["OL","DL"].includes(v.role)).sort((a,b)=>dist(a,pt)-dist(b,pt))[0]||null
}
function spill(p,tip){
 const angle=Math.random()*Math.PI*2,length=tip?2.9+Math.random()*2.7:3.4;
 const to={x:clamp(p.x+length*Math.cos(angle),.5,119.5),y:clamp(p.y+length*Math.sin(angle),1,FIELD.width-1)};
 game.loose={tip,to,from:{x:p.x,y:p.y},elapsed:0,duration:tip?.68:.52,source:p.id};
 game.flight=null;game.carrier=null;game.ball={x:p.x,y:p.y,z:2};
 if(tip)p.tipAt=performance.now();else{p.stumble=.38;game.stats[p.team].fumbles++}
 game.control=[null,null];flash(tip?"BUTTERFINGERS!":"FUMBLE!",1.1);tone(245,.09)
}
function recoverBall(w,l){
 const t=game.possession,changed=w.team!==t;
 game.loose=null;game.bigEvent=false;
 if(changed){
  game.stats[t].turnovers++;
  if(game.tryPoint){endTry(l.tip?"Intercepted":"Fumble lost");return}
  game.possession=w.team;game.returnPlay=true;game.playType=l.tip?"interception":"recovery";
  game.playTime=0;game.completedPass=false
 }else if(l.tip){
  game.stats[t].completions++;game.completedPass=true
 }
 if(!changed&&!game.returnPlay)game.playType="run";
 game.carrier=w;game.ball={x:w.x,y:w.y,z:0};w.catchAt=performance.now();
 game.control[w.team]=w;game.control[other(w.team)]=nearestSkill(other(w.team),w);
 game.secure=.22;
 flash(l.tip?(changed?"INTERCEPTION":"TIP CAUGHT"):game.teams[w.team].short+" RECOVERS",1);tone(820,.07)
}
function chaseLoose(dt){
 const l=game.loose;l.elapsed+=dt;
 const a=Math.min(1,l.elapsed/l.duration),b=game.ball;
 b.x=l.from.x+(l.to.x-l.from.x)*a;b.y=l.from.y+(l.to.y-l.from.y)*a;
 b.z=2*(1-a)+Math.sin(Math.PI*a)*(l.tip?4:2.3);
 if(a===1&&!l.tip)b.z=.7*Math.abs(Math.sin((l.elapsed-l.duration)*14))*Math.max(0,1-(l.elapsed-l.duration)*2);
 for(const v of game.players){
  if(v.knocked)continue;
  v.stumble=Math.max(0,v.stumble-dt);v.dive=Math.max(0,v.dive-dt);v.jump=Math.max(0,v.jump-dt);v.stiff=0;
  [v.vx,v.vy]=toward(v,l.to,v.speed*(["OL","DL"].includes(v.role)?.35:1)*(v.stumble>0?.22:l.tip&&l.elapsed<.29?.08:1));
  if(Math.abs(v.vx)>.1)v.face=Math.sign(v.vx);
  v.x+=v.vx*dt;v.y+=v.vy*dt
 }
 game.camera+=(clampCamera(b.x)-game.camera)*Math.min(1,dt*5);
 if(l.tip&&a>=1){game.loose=null;finishPlay("Incomplete",game.los,true);return}
 if(a<(l.tip?.77:.67))return;
 const runners=game.players.filter(v=>!v.knocked&&!["DL","OL"].includes(v.role)&&v.stumble<=0);
 const candidates=runners.filter(v=>dist(v,b)<(l.tip?1.65:1.22));
 if(!candidates.length){
  if(l.elapsed>3&&!l.tip){game.loose=null;finishPlay("Loose ball dead",l.from.x,false)}
  return
 }
 // Random tie break avoids always awarding a simultaneous catch to roster slot one.
 const best=Math.min(...candidates.map(v=>dist(v,b)));
 const tied=candidates.filter(v=>dist(v,b)<=best+.18);
 recoverBall(tied[Math.floor(Math.random()*tied.length)],l)
}

function updateFlight(dt){
 let f=game.flight;f.elapsed+=dt;let a=clamp(f.elapsed/f.duration,0,1);
 game.ball={x:f.from.x+(f.to.x-f.from.x)*a,y:f.from.y+(f.to.y-f.from.y)*a,z:Math.sin(a*Math.PI)*8};
 if(a<1)return;
 let t=game.possession,point=f.to;
 let intended=game.players.find(p=>p.id===f.target&&!p.knocked),off=game.players.filter(p=>!p.knocked&&p.team===t&&(p.role==="WR"||p.role==="RB")).sort((a,b)=>dist(a,point)-dist(b,point)),def=game.players.filter(p=>p.team!==t&&!p.knocked&&!["OL","DL"].includes(p.role)).sort((a,b)=>dist(a,point)-dist(b,point));
 let r=dist(intended||{x:999,y:999},point)<dist(off[0]||{x:999,y:999},point)+.3?intended:off[0],e=def[0];
 game.flight=null;
 if(e&&e.stumble<=0&&dist(e,point)<1.2+(e.jump>0?.65:0)&&(!r||dist(e,point)+.25<dist(r,point))){
   game.stats[t].turnovers++;
   if(game.tryPoint){endTry("Intercepted");return}
   game.possession=e.team;game.returnPlay=true;game.playType="interception";game.carrier=e;game.control[e.team]=e;
   game.control[t]=nearestSkill(t,e);
   game.ball={x:e.x,y:e.y,z:0};game.playTime=0;flash("INTERCEPTION",.9);return;
 }
 if(r&&dist(r,point)<=CFG.catchRange+((r.number===81?game.teams[t].hands1:game.teams[t].hands2)-80)*.025+(r.jump>0?.75:0)&&point.y>=0&&point.y<=FIELD.width){
  if(Math.random()<tipOdds(r,!!e&&dist(e,r)<2.5)){spill(r,true);return}
  game.carrier=r;r.catchAt=performance.now();game.control[t]=r;
  game.control[other(t)]=nearestSkill(other(t),r);
  game.stats[t].completions++;game.completedPass=true;game.ball={x:r.x,y:r.y,z:0};flash("COMPLETE · #"+r.number,1);tone(850,.07);
 }else finishPlay("Incomplete pass",game.los,true);
}
function simulate(dt){
 if(!game||paused||game.ended)return;
 if(game.bannerUntil>0){game.bannerUntil-=dt;if(game.bannerUntil<=0)game.banner=""}
 if(game.phase==="airKick"){
  const k=game.airKick,a=Math.min(1,(k.elapsed+=dt)/k.duration);
  game.ball={x:k.from+(k.landing-k.from)*a,y:FIELD.width/2,z:Math.sin(Math.PI*a)*13};
  game.camera=clampCamera(game.ball.x);
  for(let p of game.players)if(p.role!=="RET"){const receiving=p.team===game.kick.receiver;const goal={x:receiving?k.landing+sideDir(p.team)*8:k.landing,y:receiving?p.spawnY:FIELD.width/2+(p.spawnY-FIELD.width/2)*.65};let v=toward(p,goal,(game.kick.type==="kickoff"&&!receiving?8*1.09*1.10:p.speed)*.85);p.vx=v[0];p.vy=v[1];p.x=clamp(p.x+p.vx*dt,.25,119.75);p.y=clamp(p.y+p.vy*dt,0,FIELD.width);if(Math.abs(p.vx)>.1)p.face=Math.sign(p.vx);}collisionPairs();
  if(a>=1){const t=game.kick.receiver,r=game.players.find(p=>p.role==="RET");game.possession=t;game.returnPlay=true;game.playType="return";game.completedPass=false;game.playTime=0;game.flight=null;game.special=null;game.stamina=[100,100];game.carrier=r;game.control[t]=r;game.control[other(t)]=nearestSkill(other(t),r);game.ball={x:r.x,y:r.y,z:0};r.catchAt=performance.now();setPhase("live");flash("RETURN · LIVE",1.2);}
  return;
 }
 if(game.phase==="kick"){let k=game.kick;k.elapsed+=dt;k.power=(Math.sin(k.elapsed*4.15-Math.PI/2)+1)/2;return}
 if(game.phase==="transition"){game.transLeft-=dt;if(game.transLeft<=0){const callback=game.transNext;game.transNext=null;callback()}return}
 if(game.phase!=="live")return;
 game.time=Math.max(0,game.time-(game.tryPoint?0:game.overtime?dt:dt*1.6));game.playTime+=dt;
 if(game.loose){chaseLoose(dt);return}
 game.secure=Math.max(0,(game.secure||0)-dt);
 if(!game.keepQB&&game.playType==="run"&&game.carrier&&game.carrier.role==="QB"&&game.playTime>.36){let r=game.players.find(p=>p.team===game.possession&&p.role==="RB");if(r){game.carrier=r;game.control[r.team]=r;flash("HANDOFF",.7)}}
 for(let p of game.players)integrate(p,dt);collisionPairs();
 if(game.flight){updateFlight(dt);if(game.phase!=="live")return}
 let c=game.carrier;if(c){
  game.ball={x:c.x,y:c.y,z:0};
  if(yardsToGoal(c.team,c.x)<=0){touchdown();return}
  if(c.y<0||c.y>FIELD.width){finishPlay("Out of bounds",c.x,false);return}
  resolveStiffArm(c);
  let defenders=game.players.filter(p=>p.team!==c.team).sort((a,b)=>dist(a,c)-dist(b,c));
  for(let p of defenders){let range=CFG.tackleRange*(p===game.control[p.team]?1.04:.97)*(1+(game.teams[p.team].def-85)*.012)*(c.jump>0&&p.dive<=0?.78:1);
   if(game.secure>0||p.stumble>0||p.knocked)continue;
   if(dist(p,c)>=range){p.missedCarrier=null;continue;}
   if(p.missedCarrier===c.id)continue;
   if(evadesTackle(c)){p.missedCarrier=c.id;continue;}
   tackle(p);return;
  }
 }
 if(game.playTime>CFG.maxLive){finishPlay("Play ended",c?c.x:game.los,!c);return}
 let focus=game.ball||{x:game.los,y:FIELD.width/2};game.camera+=(clampCamera(focus.x)-game.camera)*Math.min(1,dt*3.5);
}

/* Rules: downs, chains, scoring, possession, halves and summary. */
function transition(message,next,duration=.95){game.feedback=message;game.transLeft=duration;game.transNext=next;setPhase("transition");flash(message,duration);keys.clear()}
function evadesTackle(c){return Math.random()<Math.min(.45,(c.jump>0?.25:0)+(c.evade>0?.18:0));}
function tackle(defender){
 if(game.phase!=="live"||!game.carrier)return;
 const c=game.carrier;
 if(game.secure>0||defender.stumble>0)return;
 if(c.x>10&&c.x<110&&Math.random()<fumbleOdds()){
  defender.stumble=.42;impactShake(8,165);spill(c,false);return
 }
 impactShake(game.carrier.role==="QB"?7:defender.dive>0?6:5,145);game.carrier.fallAt=performance.now();defender.fallAt=performance.now()+70;game.stats[defender.team].tackles++;tone(150,.1);finishPlay("Tackle by #"+defender.number,game.carrier.x,false);
}
function finishPlay(reason,x,incomplete){
 if(game.phase!=="live")return;
 let t=game.possession,d=sideDir(t),x0=game.los;
 if(game.tryPoint){endTry("Conversion stopped");return}
 if(game.returnPlay&&yardsToGoal(other(t),x)<=0&&!["interception","recovery"].includes(game.playType)){
  game.score[other(t)]+=2;transition("SAFETY",()=>{if(!checkHalf())kickoff(t,other(t))});return
 }
 if(game.returnPlay){transition(reason+" · Return ends",()=>{if(!checkHalf())beginDrive(t,clamp(x,10.5,109.5))});return}
 if(!incomplete&&yardsToGoal(other(t),x)<0){
  game.score[other(t)]+=2;transition("SAFETY · 2 points",()=>{if(!checkHalf())kickoff(t,other(t))});return;
 }
 let gain=incomplete?0:Math.round((x-x0)*d);
 if(!incomplete){if(game.completedPass)game.stats[t].passYds+=gain;else game.stats[t].rushYds+=gain}
 let spot=incomplete?x0:clamp(x,10.5,109.5);
 let first=(spot-game.first)*d>=-.1;
 let desc=reason+(incomplete?"":gain>=0?" · +"+gain+" yd":" · "+gain+" yd");
 transition(first?"FIRST DOWN · "+gain+" yd":desc,()=>{
   if(checkHalf())return;
   game.los=spot;
   if(first){game.down=1;game.first=clamp(spot+d*20,10,110);game.special=null}
   else{game.down++;if(game.down>4){game.stats[t].turnovers++;beginDrive(other(t),spot);flash("TURNOVER ON DOWNS");return}}
   game.special=null;setupFormation();setPhase("call");
 });
}
function endTry(message){
 const team=game.possession;game.tryPoint=false;
 transition(message,()=>{if(!checkHalf())kickoff(team,other(team))});
}
function touchdown(){
 if(game.tryPoint){game.score[game.possession]+=2;endTry("TWO POINTS");return}
 let t=game.possession;game.carrier.celebrateAt=performance.now();game.score[t]+=6;game.stats[t].td++;tone(940,.24);
 if(!game.returnPlay){let gain=Math.round((game.carrier.x-game.los)*sideDir(t));if(game.completedPass)game.stats[t].passYds+=gain;else game.stats[t].rushYds+=gain}
 transition("TOUCHDOWN · "+game.teams[t].short+" +6",()=>{game.tryPoint=true;game.los=sideDir(t)>0?100:20;game.first=sideDir(t)>0?110:10;game.down=1;game.special=null;setupFormation();setPhase("call")},1.45);
}
function impactShake(strength,duration){game.impact={start:performance.now(),strength,duration};}
// Clients submit controls for their own seat. Never accept a position or score.
const buttons=["up","left","down","right","action","switch","sprint"];
function input(t,button,down){
 if(button==="release"){const k=KEYMAP[t];for(const code of [...k.plays,...k.action,...k.switch,...k.sprint])keys.delete(code);return}
 if(halfBreak||game.ended||!buttons.includes(button))return;
 const k=KEYMAP[t],code=Array.isArray(k[button])?k[button][0]:k[button];
 if(!down){keys.delete(code);return}
 if(keys.has(code))return;
 keys.add(code);
 const i=k.plays.indexOf(code);
 if(game.phase==="call"&&i>=0&&!game.ready.every(Boolean)){choosePlay(t,i);return}
 if(game.phase==="live"&&t===game.possession&&game.carrier?.role==="QB"){
  if(code===k.up)game.target=Math.max(0,game.target-1);
  if(code===k.down)game.target=Math.min(passReceivers().length-1,game.target+1)
 }
 if(button==="action")action(t);
 if(button==="switch")switchPlayer(t)
}
function snapshot(t){
 const {offChoice,defChoice,attack,cover,special,transNext,teams,players,carrier,control,target,...state}=game;
 const own=t===game.possession;
 return {...state,ids,halfBreak,sound,stamp:performance.now(),
  carrier:carrier?.id, control:control.map(p=>p?.id),
  players:players.map(({route,routeIndex,job,mark,lastMove,...p})=>p),
  target:own?target:0,
  attack:own&&game.phase==="call"?attack:undefined,
  cover:!own&&game.phase==="call"?cover:undefined}
}
const clampCamera=x=>clamp(x,FIELD.view/2,FIELD.length-FIELD.view/2);
newMatch();
return {input,snapshot,clear:()=>keys.clear(),
 tick(){if(!halfBreak&&!game.ended)simulate(CFG.step)},
 resume(){if(halfBreak){halfBreak=false;kickoff(other(game.possession),game.possession)}},
 get stopped(){return halfBreak||game.ended},get finished(){return game.ended}}
}
