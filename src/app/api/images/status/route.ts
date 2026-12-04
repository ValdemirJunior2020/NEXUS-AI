import {actor,remote} from "@/server/auth";import {config,plan} from "@/server/fooocus";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(req:Request){const user=actor(req);if(!user)return new Response(null,{status:401});const headers={"Cache-Control":"no-store"};try{const c=await config();let ready=false;try{plan(c,"test");ready=true;}catch{}return Response.json({online:true,generationReady:ready&&user.role==="admin"&&!remote(req)},{headers});}catch{return Response.json({online:false,generationReady:false},{headers});}}
