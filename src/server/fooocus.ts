import {randomUUID,randomInt} from "node:crypto";
import {readProgress} from "../lib/image-progress";
import {localEndpoint} from "./guard";
type Component={id:number;type:string;props:{value?:unknown;elem_id?:string;label?:string}};
type Dependency={targets:number[];inputs:number[];outputs:number[];trigger_after:number|null;backend_fn:boolean;types:{generator:boolean}};
export type Config={version:string;enable_queue:boolean;components:Component[];dependencies:Dependency[]};
export function engine(){return localEndpoint(process.env.FOOOCUS_URL||"http://127.0.0.1:7865");}
export async function config(){const r=await fetch(engine()+"/config",{signal:AbortSignal.timeout(5000),redirect:"error",cache:"no-store"});if(!r.ok)throw Error("Fooocus configuration unavailable");return await r.json() as Config;}
export function plan(c:Config,prompt:string){
 if(c.version!=="3.41.2"||!c.enable_queue)throw Error("Unsupported Fooocus Gradio version or queue disabled.");
 const m=new Map(c.components.map(x=>[x.id,x]));const ds=c.dependencies;
 const button=c.components.find(x=>x.props.elem_id==="generate_button")?.id;
 const positive=c.components.find(x=>x.props.elem_id==="positive_prompt")?.id;
 const start=ds.findIndex(x=>x.targets.includes(button??-1)&&x.trigger_after===null&&x.backend_fn);
 const next=(i:number)=>ds.findIndex(x=>x.trigger_after===i&&x.targets.includes(button??-1)&&x.backend_fn);
 const seed=next(start),task=next(seed),generate=next(task);
 if(start<0||seed<0||task<0||generate<0||ds[task].outputs.length!==1||ds[generate].inputs.length!==1||ds[generate].inputs[0]!==ds[task].outputs[0]||!ds[generate].types.generator||!ds[task].inputs.includes(positive??-1))throw Error("Fooocus generation sequence changed.");
 const gallery=ds[generate].outputs.findIndex(id=>m.get(id)?.props.elem_id==="final_gallery");
 if(gallery<0)throw Error("Fooocus gallery output missing.");
 const data=ds[task].inputs.map(id=>{const v=m.get(id);if(!v)throw Error("Unknown Fooocus input");if(id===positive)return prompt;const label=v.props.label;if(label==="Image Number")return 1;if(label==="Seed")return String(randomInt(0,2147483647));if(["Input Image","Enhance","Save Metadata to Images","Generate Image Grid for Each Batch"].includes(label||""))return false;if(["Disable Preview","Disable Intermediate Results","Black Out NSFW"].includes(label||""))return true;if(v.type==="state"||v.type==="image")return null;return v.props.value??null;});
 return {task,generate,gallery,data};
}
type Wire={msg:string;success?:boolean;output?:{data?:unknown[];error?:unknown}};
async function queued(base:string,session:string,fn:number,data:unknown[],onOutput?:(data:unknown[])=>void):Promise<void>{
 return new Promise((resolve,reject)=>{const ws=new WebSocket(base.replace(/^http:/,"ws:")+"/queue/join");let settled=false;const timeout=setTimeout(()=>finish(Error("Fooocus request timed out; check its terminal before retrying.")),30*60*1000);
 function finish(e?:Error){if(settled)return;settled=true;clearTimeout(timeout);try{ws.close();}catch{}if(e)reject(e);else resolve();}
 ws.addEventListener("error",()=>finish(Error("Fooocus queue connection failed.")));ws.addEventListener("close",()=>finish(Error("Fooocus queue closed before completion.")));
 ws.addEventListener("message",event=>{try{if(typeof event.data!=="string")throw Error("Unexpected queue message");const m=JSON.parse(event.data) as Wire;
 if(m.msg==="send_hash")ws.send(JSON.stringify({session_hash:session,fn_index:fn}));
 else if(m.msg==="send_data")ws.send(JSON.stringify({session_hash:session,fn_index:fn,data}));
 else if(m.msg==="queue_full"||m.msg==="unexpected_error"||m.msg==="server_stopped")finish(Error("Fooocus queue unavailable."));
 else if(m.msg==="process_generating"||m.msg==="process_completed"){if(m.success===false||m.output?.error){finish(Error("Fooocus generation failed; see the local terminal."));return;}if(m.output?.data)onOutput?.(m.output.data);if(m.msg==="process_completed")finish();}
 }catch(e){finish(e instanceof Error?e:Error("Invalid queue response"));}});
 });
}
export function galleryName(value:unknown):string|null{
 const unwrapped=value&&typeof value==="object"&&"value" in value?value.value:value;
 if(!Array.isArray(unwrapped)||!unwrapped.length)return null;
 const entry=Array.isArray(unwrapped[0])?unwrapped[0][0]:unwrapped[0];
 if(!entry||typeof entry!=="object"||!("name" in entry)||typeof entry.name!=="string")return null;
 const name=entry.name;
 // Only accept a Fooocus or Gradio cache PNG path, never arbitrary URLs or arbitrary local file requests.
 if(!/^(?:[A-Za-z]:[\\/]|\/)[^\r\n]*[\\/](?:gradio|fooocus)[\\/][a-f0-9]{32,64}[\\/][^\\/]+\.png$/i.test(name)||name.split(/[\\/]/).includes(".."))return null;
 return name;
}
export async function generateImage(prompt:string,onProgress:(percent:number)=>void=()=>{}){
 const base=engine(),p=plan(await config(),prompt),session=randomUUID().replace(/-/g,"");let name:string|null=null;
 await queued(base,session,p.task,p.data);
 await queued(base,session,p.generate,[null],data=>{const percent=readProgress(data[0]);if(percent!==null)onProgress(percent);name=galleryName(data[p.gallery])||name;});
 if(!name)throw Error("Fooocus did not return a usable PNG. If its terminal reports a generation error, restart Fooocus; if it reports a saved image, check the configured cache location.");
 const response=await fetch(base+"/file="+encodeURIComponent(name),{redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!response.ok||!response.body)throw Error("Could not retrieve the generated image.");
 const reader=response.body.getReader();const chunks:Uint8Array[]=[];let length=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>15*1024*1024)throw Error("Generated image exceeds 15 MB.");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const image=Buffer.concat(chunks);if(!image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error("Invalid PNG response.");return image;
}
