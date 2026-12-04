import {actor,remote} from "@/server/auth";
import {readWebsite} from "@/server/website";
import {z} from "zod";import {localRequest} from "@/server/guard";import {githubRepo} from "@/lib/workspace";
export const runtime="nodejs";
const input=z.object({approved:z.literal(true),kind:z.enum(["github","wikipedia","website"]),query:z.string().trim().min(1).max(300)});
async function get(url:string){const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(12000),headers:{"Accept":"application/json","User-Agent":"NexusAI-local-research/0.1"},cache:"no-store"});if(!r.ok)throw Error("Source returned "+r.status);const reader=r.body?.getReader();if(!reader)throw Error("Empty source");let total=0;const chunks:Uint8Array[]=[];try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>1000000)throw Error("Source too large");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}return JSON.parse(Buffer.concat(chunks).toString("utf8"));}
export async function POST(req:Request){
 const user=actor(req);if(!user||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 try{const raw=await req.text();if(raw.length>4000)throw Error("Request too large");const p=input.parse(JSON.parse(raw));if(p.kind==="website"){if(user.role!=="admin"||remote(req))return Response.json({error:"Website reading is local-admin only during initial security testing."},{status:403});return Response.json(await readWebsite(p.query));}if(p.kind==="github"){
 const {owner,repo}=githubRepo(p.query);const root="https://api.github.com/repos/"+encodeURIComponent(owner)+"/"+encodeURIComponent(repo);
 const meta=await get(root);const readme=await get(root+"/readme").catch(()=>null);const content=readme?.encoding==="base64"?Buffer.from(readme.content,"base64").toString("utf8").slice(0,10000):"README unavailable";
 return Response.json({source:"https://github.com/"+owner+"/"+repo,text:JSON.stringify({name:meta.full_name,description:meta.description,language:meta.language,defaultBranch:meta.default_branch,license:meta.license?.spdx_id})+"\n\nREADME excerpt:\n"+content});
 }
 const url=new URL("https://en.wikipedia.org/w/api.php");url.search=new URLSearchParams({action:"query",generator:"search",gsrsearch:p.query,gsrlimit:"3",prop:"extracts|info",exintro:"1",explaintext:"1",exchars:"1800",inprop:"url",format:"json",formatversion:"2"}).toString();
 const j=await get(url.toString());const pages=(j.query?.pages||[]) as {title:string;fullurl:string;extract?:string}[];
 return Response.json({source:"https://en.wikipedia.org/",text:pages.map(x=>x.title+"\n"+x.fullurl+"\n"+(x.extract||"")).join("\n\n").slice(0,10000)||"No matching articles."});
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Research failed"},{status:502});}
}
