import {request} from "node:https";
import {resolve4} from "node:dns/promises";
import {publicIPv4,websiteURL} from "../lib/web-target";
export function readableText(html:string){
 return html.replace(/<!--[\s\S]*?-->/g," ").replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ").replace(/<\/?(?:h[1-6]|p|li|article|section|div|br|title)\b[^>]*>/gi,"\n").replace(/<[^>]+>/g," ").replace(/&(?:amp|quot|apos|lt|gt|nbsp|#39);/gi,x=>({"&amp;":"&","&quot;":'"',"&apos;":"'","&lt;":"<","&gt;":">","&nbsp;":" ","&#39;":"'"}[x.toLowerCase()]||" ")).replace(/[ \t\r]+/g," ").replace(/\n\s*\n/g,"\n").trim().slice(0,10000);
}
export async function readPublicWeb(value:string,signal?:AbortSignal){
 const abort=AbortSignal.any([AbortSignal.timeout(12000),...(signal?[signal]:[])]);
 let url=websiteURL(value);
 for(let step=0;step<4;step++){
  const ips=await resolve4(url.hostname);abort.throwIfAborted();
  if(!ips.length||ips.some(ip=>!publicIPv4(ip)))throw Error("Website DNS address is not public.");
  // Pin the actual TLS socket to a validated IP; retain hostname for SNI/certificate and Host.
  const pinned=ips[0];
  const result=await new Promise<{redirect?:string;body?:string}>((resolve,reject)=>{
   const req=request(url,{method:"GET",family:4,agent:false,signal:abort,lookup:(_host,_opts,cb)=>cb(null,pinned,4),headers:{"User-Agent":"NexusAI/0.1 public-page reader","Accept":"text/html,text/plain","Accept-Encoding":"identity"}},res=>{
    const status=res.statusCode||0;
    if([301,302,303,307,308].includes(status)&&res.headers.location){const redirect=res.headers.location;res.destroy();resolve({redirect});return;}
    if(status<200||status>=300||!/^text\/(?:html|plain)\b/i.test(String(res.headers["content-type"]||""))||!["","identity"].includes(String(res.headers["content-encoding"]||"").toLowerCase())){res.destroy();reject(Error("Website returned unsupported content or HTTP "+status));return;}
    const chunks:Buffer[]=[];let bytes=0;
    res.on("data",(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>1500000){res.destroy(Error("Website exceeds reading limit"));return;}chunks.push(chunk);});
    res.on("error",reject);res.on("aborted",()=>reject(Error("Website response interrupted")));res.on("end",()=>resolve({body:Buffer.concat(chunks).toString("utf8")}));
   });req.on("error",reject);req.end();
  });
  if(result.redirect){url=websiteURL(new URL(result.redirect,url).href);continue;}
  const text=readableText(result.body||"");if(text.length<30)throw Error("Website returned insufficient readable text.");return {source:url.href,text};
 }
 throw Error("Too many website redirects.");
}
