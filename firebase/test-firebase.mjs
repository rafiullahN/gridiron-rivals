import assert from "node:assert/strict";
import {createTransport} from "./transport.mjs";
import {initializeTestEnvironment,assertFails,assertSucceeds} from "@firebase/rules-unit-testing";
import {ref,get,set,remove,runTransaction} from "firebase/database";
import fs from "node:fs";
const emulator={host:"127.0.0.1",port:9000,auth:"http://127.0.0.1:9099"};
const projectId="demo-gridiron";
const config={apiKey:"fake-key",projectId,databaseURL:"https://demo-gridiron.firebaseio.com"};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(test,description){for(let i=0;i<120;i++){if(test())return;await wait(50)}throw Error("Timed out: "+description)}
let a,b,c,h,g,env,pa,pb,ownerClosed=false;
try{
 env=await initializeTestEnvironment({projectId,database:{host:emulator.host,port:emulator.port,rules:fs.readFileSync("database.rules.json","utf8")}});
 await env.clearDatabase();console.log("Rules loaded");
 [a,b,c]=await Promise.all([0,1,2].map(()=>createTransport(config,emulator)));
 assert.notEqual(a.uid,b.uid);console.log("Three guests authenticated");
 console.log("Creating room");h=await a.create();console.log("Room created");h.start(msg=>pa=msg,()=>{ownerClosed=true});
 assert((await b.listRooms()).includes(h.code));
 g=await b.join(h.code);g.start(msg=>pb=msg,()=>{});
 await until(()=>pa?.seats.length===2&&pb?.seats.length===2,"both seats");
 assert(!(await c.listRooms()).includes(h.code));await assert.rejects(()=>c.join(h.code));
 const info=(await get(ref(env.authenticatedContext(c.uid).database(),"lobbies/"+h.code))).val();
 const base="matches/"+h.code+"/"+info.id;
 const outsider=env.authenticatedContext(c.uid).database(),guest=env.authenticatedContext(b.uid).database(),anon=env.unauthenticatedContext().database();
 await assertFails(get(ref(outsider,base+"/frame")));
 await assertFails(get(ref(anon,"lobbies/"+h.code)));
 await assertFails(set(ref(guest,base+"/frame"),"forged"));
 await assertFails(set(ref(outsider,base+"/commands/attack"),"forged"));
 await assertFails(remove(ref(guest,"lobbies/"+h.code)));
 g.send("team",{team:5});h.send("team",{team:8});await until(()=>pa?.seats[1].team===5,"team change");
 h.send("ready");g.send("ready");await until(()=>pa?.state&&pb?.state,"kickoff");
 assert.deepEqual(pa.state.score,pb.state.score);
 g.send("pause");await until(()=>pa?.pause&&pb?.pause,"pause");
 h.send("ready");g.send("ready");await until(()=>pa?.pause===false&&pb?.pause===false,"resume");
 console.log("Authenticated room creation, browsing, join, two snapshots, team change, kickoff, pause/resume, outsider read/write and guest frame protection passed.");
 g.close();await until(()=>ownerClosed,"guest leave");await wait(300);assert(!(await get(ref(outsider,"lobbies/"+h.code))).exists());console.log("Room cleanup passed.");
}finally{
 g?.close();h?.close();await wait(500);
 // SDK teardown can wait for long-running emulator heartbeats; bound it.
 await Promise.race([Promise.all([a,b,c].filter(Boolean).map(x=>x.dispose())).then(()=>env?.cleanup()),wait(1500)]);
}

process.exit(0);
