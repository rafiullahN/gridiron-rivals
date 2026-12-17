const fs=require("node:fs");
const name=process.argv[2]||"gridiron-rivals";
if(!/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(name))throw Error("Enter the Worker project name only");
fs.mkdirSync("public",{recursive:true});
for(const file of ["index.html","online.js","showdown.webp"])fs.copyFileSync(file,"public/"+file);
const config=JSON.parse(fs.readFileSync("wrangler.json","utf8"));
config.name=name;
fs.writeFileSync("wrangler.json",JSON.stringify(config,null,2)+"\n");
