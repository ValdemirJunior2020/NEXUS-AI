import {actor,remote} from "@/server/auth";
import {totalmem,freemem,cpus,loadavg} from "node:os";import {localRequest,localEndpoint} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(req:Request){
 const user=actor(req);if(!user||user.role!=="admin"||remote(req))return new Response(null,{status:403});
 const ramTotal=totalmem(),ramUsed=ramTotal-freemem();let loaded: {name:string;bytes:number;vramBytes:number}[]=[];let ollama="unavailable";
 try{const r=await fetch(localEndpoint(process.env.OLLAMA_URL||"http://127.0.0.1:11434")+"/api/ps",{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000)});if(r.ok){const j=await r.json() as {models?:{name:string;size:number;size_vram:number}[]};loaded=(j.models||[]).map(m=>({name:m.name,bytes:m.size,vramBytes:m.size_vram}));ollama="online";}}catch{}
 return Response.json({ramTotal,ramUsed,logicalCores:cpus().length,cpuModel:cpus()[0]?.model||"Unknown",ollama,loaded});
}
