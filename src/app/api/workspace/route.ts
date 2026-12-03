import {actor,remote} from "@/server/auth";
import {z} from "zod";
import {localRequest} from "@/server/guard";import {saveArtifacts} from "@/server/workspace";
export const runtime="nodejs";
const schema=z.object({approved:z.literal(true),files:z.array(z.object({name:z.string().max(101),code:z.string().max(300000)})).min(1).max(20)});
export async function POST(req:Request){
 const user=actor(req);if(!user||user.role!=="admin"||remote(req)||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 try{const raw=await req.text();if(raw.length>1000000)return Response.json({error:"Workspace payload too large"},{status:413});const p=schema.parse(JSON.parse(raw));return Response.json(await saveArtifacts(p.files));}catch{return Response.json({error:"Could not create a fresh workspace. Check file names and disk permissions."},{status:400});}
}
