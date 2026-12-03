import {randomUUID} from "node:crypto";
import {z} from "zod";import {asc,eq} from "drizzle-orm";
import {db} from "@/server/db";import {chats,messages,runs,events} from "@/server/schema";
import {localRequest} from "@/server/guard";import {generate,models,type Turn} from "@/server/ollama";
import {agentIds,runECC} from "@/server/ecc";import type {StreamEvent} from "@/lib/protocol";
export const runtime="nodejs";export const dynamic="force-dynamic";
const input=z.object({chatId:z.string().uuid(),text:z.string().trim().min(1).max(16000),model:z.string().min(1).max(160),mode:z.enum(["simple","ecc"]),agent:z.enum(agentIds).default("architect"),instructions:z.string().max(4000).default("")});
const state=globalThis as typeof globalThis & {nexusBusy?:boolean};
export async function POST(req:Request){
 if(!localRequest(req)||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 if(Number(req.headers.get("content-length")||0)>100000)return new Response(null,{status:413});
 let raw;try{const text=await req.text();if(text.length>100000)return new Response(null,{status:413});raw=JSON.parse(text);}catch{return Response.json({error:"Invalid JSON"},{status:400});}
 const parsed=input.safeParse(raw);if(!parsed.success)return Response.json({error:"Invalid chat request"},{status:400});
 if(state.nexusBusy)return Response.json({error:"Another generation is running."},{status:409});state.nexusBusy=true;
 const p=parsed.data;const abort=new AbortController();const onAbort=()=>abort.abort();req.signal.addEventListener("abort",onAbort,{once:true});if(req.signal.aborted)abort.abort();
 const timer=setTimeout(()=>abort.abort(),15*60*1000);
 const release=()=>{clearTimeout(timer);req.signal.removeEventListener("abort",onAbort);state.nexusBusy=false;};
 let store:ReturnType<typeof db>;
 try{store=db();}catch{release();return Response.json({error:"Local database is unavailable."},{status:503});}
 const userId=randomUUID(),messageId=randomUUID(),runId=randomUUID(),now=Date.now();
 let history:Turn[];
 try{
 if(!(await models(AbortSignal.any([abort.signal,AbortSignal.timeout(5000)]))).includes(p.model)){release();return Response.json({error:"Select an installed local model."},{status:400});}
 store.transaction(tx=>{tx.insert(chats).values({id:p.chatId,title:p.text.slice(0,60),updatedAt:now,instructions:p.instructions}).onConflictDoUpdate({target:chats.id,set:{updatedAt:now,instructions:p.instructions}}).run();
 tx.insert(messages).values([{id:userId,chatId:p.chatId,role:"user",content:p.text,status:"complete",model:p.model,createdAt:now},{id:messageId,chatId:p.chatId,role:"assistant",content:"",status:"streaming",model:p.model,createdAt:now+1}]).run();
 tx.insert(runs).values({id:runId,chatId:p.chatId,messageId,mode:p.mode,status:"running",createdAt:now}).run();});
 history=store.select().from(messages).where(eq(messages.chatId,p.chatId)).orderBy(asc(messages.createdAt),asc(messages.id)).all().filter(m=>m.status==="complete").slice(-16).map(m=>({role:m.role,content:m.content}));
 }catch{release();return Response.json({error:"Could not initialize chat. Check Ollama and local storage."},{status:503});}
 let answer="",lastFlush=0;const enc=new TextEncoder();
 const stream=new ReadableStream<Uint8Array>({async start(controller){
 const send=(e:StreamEvent)=>{if(!abort.signal.aborted)controller.enqueue(enc.encode("data: "+JSON.stringify(e)+"\n\n"));};
 const trace=(t:import("@/lib/protocol").Trace)=>{store.insert(events).values({runId,...t}).run();send({type:"trace",trace:t});};
 const finish=(status:string)=>store.transaction(tx=>{tx.update(messages).set({content:answer,status}).where(eq(messages.id,messageId)).run();tx.update(runs).set({status}).where(eq(runs.id,runId)).run();});
 try{
 const prompt:Turn[]=[{role:"system",content:"You are NEXUS AI. Do not claim unperformed actions. Custom instructions: "+p.instructions},...history];
 const iterator=p.mode==="ecc"?runECC(p.model,history,p.agent,abort.signal,trace,p.instructions):generate(p.model,prompt,abort.signal);
 for await(const token of iterator){answer+=token;if(Date.now()-lastFlush>1000){store.update(messages).set({content:answer}).where(eq(messages.id,messageId)).run();lastFlush=Date.now();}send({type:"delta",text:token});}
 if(abort.signal.aborted)throw Error("Cancelled");finish("complete");send({type:"done",chatId:p.chatId,messageId});
 }catch{try{finish(abort.signal.aborted?"cancelled":"error");send({type:"error",message:"Generation interrupted. Check Ollama and ECC setup."});}catch{/* preserve original failure */}}
 finally{release();try{controller.close();}catch{/* disconnected */}}
 },cancel(){abort.abort();}});
 return new Response(stream,{headers:{"Content-Type":"text/event-stream; charset=utf-8","Cache-Control":"no-cache, no-transform","X-Accel-Buffering":"no"}});
}
