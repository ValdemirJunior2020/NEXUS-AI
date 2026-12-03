export function localRequest(req:Request){
 const url=new URL(req.url);const host=req.headers.get("host")?.split(":")[0];
 if(!["localhost","127.0.0.1"].includes(host||""))return false;
 const origin=req.headers.get("origin");
 if(!origin)return req.headers.get("sec-fetch-site")!=="cross-site";
 try{const o=new URL(origin);return ["127.0.0.1","localhost"].includes(o.hostname)&&o.protocol===url.protocol&&o.port===url.port;}catch{return false;}
}
export function localEndpoint(value:string){
 const u=new URL(value);
 if(u.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(u.hostname)||u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw Error("Ollama must use a local HTTP endpoint");
 return u.origin;
}
