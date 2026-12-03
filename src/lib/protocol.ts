export type Message = {id:string; role:"user"|"assistant"; content:string; status?:string; model?:string};
export type Chat = {id:string; title:string; updatedAt:number};
export type Trace = {stage:string; status:"started"|"completed"|"skipped"; summary:string};
export type StreamEvent = {type:"delta"; text:string}|{type:"trace"; trace:Trace}|{type:"done"; chatId:string; messageId:string;status?:"complete"|"truncated"}|{type:"error"; message:string};
export async function* lines(body:ReadableStream<Uint8Array>) {
 const reader=body.getReader(); const decoder=new TextDecoder(); let buffer="";
 try { while(true){const {done,value}=await reader.read(); if(done)break; buffer+=decoder.decode(value,{stream:true}); let i; while((i=buffer.indexOf("\n"))>=0){const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);if(line)yield line;}}
 buffer+=decoder.decode();if(buffer.trim())yield buffer.trim();
 }finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
