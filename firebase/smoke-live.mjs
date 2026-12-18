// Tests two temporary authenticated clients on the deployed database.
import assert from "node:assert/strict";
import fs from "node:fs";
import {createTransport} from "./transport.mjs";
const config=JSON.parse(fs.readFileSync("public/firebase-config.json","utf8"));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f,reason){for(let i=0;i<160;i++){if(f())return;await wait(50)}throw Error("Timed out: "+reason)}
let a,b,h,g,pa,pb,ownerClosed=false;
try{
 [a,b]=await Promise.all([createTransport(config),createTransport(config)]);
 console.log("Two clients signed in");
 h=await a.create();h.start(msg=>pa=msg,()=>{ownerClosed=true});
 assert((await b.listRooms()).includes(h.code));console.log("Room listed",h.code);
 g=await b.join(h.code);g.start(msg=>pb=msg,()=>{});
 await until(()=>pa?.seats.length===2&&pb?.seats.length===2,"both seats");
 g.send("team",{team:5});await until(()=>pa.seats[1].team===5,"team change");
 h.send("ready");g.send("ready");await until(()=>pa?.state&&pb?.state,"kickoff");
 assert.deepEqual(pa.state.score,pb.state.score);
 g.send("pause");await until(()=>pa.pause&&pb.pause,"pause");
 h.send("ready");g.send("ready");await until(()=>!pa.pause&&!pb.pause,"resume");
 g.close();await until(()=>ownerClosed,"leave");
 console.log("Live room discovery, join, synchronized kickoff, pause/resume, and leave passed.");
}finally{
 g?.close();h?.close();await wait(500);await Promise.race([Promise.all([a,b].filter(Boolean).map(c=>c.dispose())),wait(1500)]);
}
process.exit(0);
