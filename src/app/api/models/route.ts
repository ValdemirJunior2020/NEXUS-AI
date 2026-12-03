import {actor,remote} from "@/server/auth";
import {models} from "@/server/ollama";
import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(req:Request){const user=actor(req);if(!user)return new Response(null,{status:403});try{return Response.json({models:await models(),defaultModel:process.env.OLLAMA_DEFAULT_MODEL||"qwen3:8b"});}catch{return Response.json({error:"Ollama is not reachable. Start Ollama first."},{status:503});}}
