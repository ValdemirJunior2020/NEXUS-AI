import {lines} from "../lib/protocol";
import {localEndpoint} from "./guard";
import {generationOptions,checkFinish,type GenerationOptions} from "../lib/generation";
export type Turn={role:"system"|"user"|"assistant";content:string;images?:string[]};
const base=()=>localEndpoint(process.env.OLLAMA_URL||"http://127.0.0.1:11434");
export async function models(signal?:AbortSignal){
 const r=await fetch(base()+"/api/tags",{cache:"no-store",redirect:"error",signal:signal||AbortSignal.timeout(5000)});
 if(!r.ok)throw Error("Ollama model discovery failed");
 const j=await r.json() as {models:{name:string}[]};return j.models.map(m=>m.name).filter(n=>!n.toLowerCase().includes("cloud"));
}
export async function* generate(model:string,messages:Turn[],signal:AbortSignal,opts:GenerationOptions=generationOptions()){
 const r=await fetch(base()+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model,messages,stream:true,think:false,options:{num_ctx:opts.numCtx,num_predict:opts.numPredict}}),signal,redirect:"error",cache:"no-store"});
 if(!r.ok||!r.body)throw Error("Ollama inference failed: "+r.status);
 let completed=false;
 for await(const line of lines(r.body)){const item=JSON.parse(line) as {error?:string;done?:boolean;done_reason?:string;message?:{content?:string}};if(item.error)throw Error("Ollama returned an inference error");if(item.message?.content)yield item.message.content;if(item.done){completed=true;checkFinish(item.done_reason);break;}}
 if(!completed)throw Error("Ollama stream ended before completion");
}
export async function collect(model:string,messages:Turn[],signal:AbortSignal,opts:GenerationOptions=generationOptions()){let result="";for await(const t of generate(model,messages,signal,opts))result+=t;return result;}
