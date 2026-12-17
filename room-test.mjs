// Run with Node 22+. Optionally pass your own deployed Worker URL for a smoke test.
import assert from "node:assert/strict";
import worker,{League} from "./worker.mjs";
const lobby=new League();
const env={LEAGUE:{idFromName:id=>id,get:()=>lobby}};
const target=process.argv[2];
async function api(path,data,status=200){
 const request=new Request(new URL(path,target||"https://local.test"),data?{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)
 }:undefined);
 const response=await (target?fetch(request):worker.fetch(request,env));
 assert.equal(response.status,status,path);
 return response.json();
}
const a=await api("/create",{});
const act=(p,seq,type)=>api("/input",{token:p.token,seq,type});
try{
 assert.match(a.code,/^\d{4}$/);
 if(target)await api("/poll",{token:a.token});
 assert((await api("/rooms")).includes(a.code));
 const b=await api("/join",{code:a.code});
 assert.notEqual(a.token,b.token);
 assert(!(await api("/rooms")).includes(a.code));
 await api("/join",{code:a.code},409);
 await api("/poll",{token:"invalid"},410);
 await act(a,1,"ready");await act(b,1,"ready");
 const [one,two]=await Promise.all([a,b].map(p=>api("/poll",{token:p.token})));
 assert.equal(one.seat,0);assert.equal(two.seat,1);
 assert.equal(one.round,1);assert.equal(two.round,1);
 assert.deepEqual(one.state.score,two.state.score);
 await act(b,2,"pause");
 assert((await api("/poll",{token:a.token})).pause);
 await act(b,3,"ready");await act(a,2,"ready");
 assert.equal((await api("/poll",{token:b.token})).pause,false);
 console.log("Room list, join, full room, session check, kickoff, pause and resume passed.");
}finally{
 await act(a,10,"leave");
 await api("/poll",{token:a.token},410);
}
