import {actor,remote} from "@/server/auth";
import {catalog,agentIds} from "@/server/ecc";import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(req:Request){const user=actor(req);if(!user)return new Response(null,{status:403});try{return Response.json({...await catalog(),enabledAgents:agentIds,mode:"text-only"});}catch{return Response.json({error:"Run git submodule update --init --recursive"},{status:503});}}
