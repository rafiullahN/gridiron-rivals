import {initializeApp,deleteApp} from "firebase/app";
import {initializeAuth,inMemoryPersistence,signInAnonymously,connectAuthEmulator} from "firebase/auth";
import {getDatabase,connectDatabaseEmulator,goOffline,ref,get,query,orderByChild,equalTo,limitToFirst,runTransaction,onValue,onChildAdded,onDisconnect,set,push,remove,update} from "firebase/database";
import {createRoomHost} from "./room-host.mjs";

export async function createTransport(config,emulator){
 const app=initializeApp(config,crypto.randomUUID());
 const auth=initializeAuth(app,{persistence:inMemoryPersistence});
 const db=getDatabase(app);
 if(emulator){
  connectAuthEmulator(auth,emulator.auth,{disableWarnings:true});
  connectDatabaseEmulator(db,emulator.host,emulator.port);
 }
 const uid=(await signInAnonymously(auth)).user.uid;
 const lobby=code=>ref(db,"lobbies/"+code);
 const gamePath=(code,id)=>"matches/"+code+"/"+id;
 const now=()=>Date.now();
 async function listRooms(){
  const s=await get(query(ref(db,"lobbies"),orderByChild("open"),equalTo(true),limitToFirst(50)));
  return Object.entries(s.val()||{}).filter(([,r])=>r.expires>now()&&r.host!==uid).map(([code])=>code).sort();
 }
 async function create(){
  for(let i=0;i<12;i++){
   const code=String(1000+crypto.getRandomValues(new Uint32Array(1))[0]%9000);
   const info={host:uid,id:crypto.randomUUID(),open:true,expires:now()+7200000};
   const result=await runTransaction(lobby(code),v=>v&&v.expires>now()?undefined:info,{applyLocally:false});
   if(!result.committed)continue;
   const path=gamePath(code,info.id);
   const cleanup={[path]:null,["lobbies/"+code]:null};
   try{await onDisconnect(ref(db)).update(cleanup)}
   catch(e){await remove(lobby(code)).catch(()=>{});throw e}
   return owner(code,info,cleanup);
  }
  throw Error("No free room code. Try again.");
 }
 async function join(code){
  code=String(code).trim();if(!/^[1-9]\d{3}$/.test(code))throw Error("Enter a four-digit room code.");
  const current=(await get(lobby(code))).val();
  let first=true;
  const result=await runTransaction(lobby(code),v=>{
   if(v===null&&first)v=current;first=false;
   if(!v||!v.open||v.host===uid||v.expires<=now())return undefined;
   return {...v,open:false,guest:uid};
  },{applyLocally:false});
  if(!result.committed)throw Error("Room unavailable.");
  const info=result.snapshot.val(),path=gamePath(code,info.id),presence=ref(db,path+"/present");
  await onDisconnect(presence).remove();
  await set(presence,true);
  return visitor(code,info,presence);
 }
 function owner(code,info,cleanup){
  const sim=createRoomHost();sim.join(uid);
  const path=gamePath(code,info.id),inbox=ref(db,path+"/commands"),frame=ref(db,path+"/frame");
  let seq=0,guest,callback,closed=false,timer,unsubs=[],pending=[],present=false,debt=0,last=performance.now(),lastFrame=0,busy=false;
  const session={code,seat:0,
   start(onPacket,onClosed){
    callback=onPacket;
    const fail=()=>{if(!closed){session.close();onClosed()}};
    unsubs.push(onValue(lobby(code),s=>{
     const v=s.val();
     if(!v||v.id!==info.id)return fail();
     if(v.guest&&!guest){
      guest=v.guest;sim.join(guest);
      for(const item of pending)consume(item);
      pending=[];
     }
    },fail));
    unsubs.push(onChildAdded(inbox,s=>{
     const item={key:s.key,value:s.val()};
     if(!guest)pending.push(item);else consume(item);
    },fail));
    unsubs.push(onValue(ref(db,path+"/present"),s=>{
     if(s.val()===true)present=true;else if(present)fail();
    },fail));
    timer=setInterval(()=>{
     if(closed)return;
     if(sim.closed||now()>info.expires)return fail();
     const time=performance.now();
     debt+=Math.min(100,time-last);last=time;
     // The owner is alive while its foreground simulation is running.
     sim.receive(uid,{type:"ping",seq:++seq});
     while(debt>=1000/60){debt-=1000/60;sim.advance()}
     if(time-lastFrame<66)return;
     lastFrame=time;
     callback(sim.snapshot(uid));
     if(guest&&!busy){
      busy=true;
      set(frame,JSON.stringify(sim.snapshot(guest))).catch(fail).finally(()=>{busy=false});
     }
    },16);
    callback(sim.snapshot(uid));
   },
   send(type,fields={}){if(!closed)sim.receive(uid,{...fields,type,seq:++seq})},
   close(){
    if(closed)return;
    closed=true;clearInterval(timer);sim.close();for(const f of unsubs)f();
    update(ref(db),cleanup).then(()=>Promise.all([onDisconnect(lobby(code)).cancel(),onDisconnect(ref(db,path)).cancel()])).catch(()=>{});
   }
  };
  function consume(item){
   try{const m=JSON.parse(item.value);sim.receive(guest,m)}
   catch{}
   remove(ref(db,path+"/commands/"+item.key)).catch(()=>{});
  }
  return session;
 }
 function visitor(code,info,presence){
  const path=gamePath(code,info.id),inbox=ref(db,path+"/commands");
  let seq=0,timer,closed=false,last=now(),unsubs=[];
  const session={code,seat:1,
   start(onPacket,onClosed){
    const fail=()=>{if(!closed){session.close();onClosed()}};
    unsubs.push(onValue(lobby(code),s=>{
     const v=s.val();if(!v||v.id!==info.id||v.guest!==uid)fail();
    },fail));
    unsubs.push(onValue(ref(db,path+"/frame"),s=>{
     if(!s.exists())return;
     try{const msg=JSON.parse(s.val());last=now();onPacket(msg)}catch{fail()}
    },fail));
    timer=setInterval(()=>{
     if(now()-last>15000)fail();else session.send("ping")
    },1000);
   },
   send(type,fields={}){
    if(!closed)push(inbox,JSON.stringify({...fields,type,seq:++seq})).catch(()=>{});
   },
   close(){
    if(closed)return;
    session.send("leave");closed=true;clearInterval(timer);for(const f of unsubs)f();
    remove(presence).then(()=>onDisconnect(presence).cancel()).catch(()=>{});
   }
  };
  return session;
 }
 return {uid,listRooms,create,join,dispose:async()=>{goOffline(db);await deleteApp(app)}};
}
