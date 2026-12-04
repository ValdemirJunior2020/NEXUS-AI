import {actor} from "@/server/auth";
import {models} from "@/server/ollama";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(req:Request){if(!actor(req))return new Response(null,{status:403});try{return Response.json({available:(await models()).length>0});}catch{return Response.json({available:false},{status:503});}}
