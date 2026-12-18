import {createTransport} from "./transport.mjs";
let service;
window.FirebaseGame={
 connect(){
  return service??=fetch("./firebase-config.json",{cache:"no-store"}).then(r=>{
   if(!r.ok)throw Error("Multiplayer setup incomplete.");
   return r.json()
  }).then(config=>createTransport(config)).catch(e=>{service=null;throw e});
 }
};
