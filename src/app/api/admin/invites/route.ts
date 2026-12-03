import {z} from "zod";import {db} from "@/server/db";import {invites} from "@/server/schema";import {actor,hashToken,token,remote} from "@/server/auth";import {validEmail} from "@/lib/accounts";
export const runtime="nodejs";
export async function POST(req:Request){const user=actor(req);if(user?.role!=="admin"||remote(req)||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 try{const raw=await req.text();if(raw.length>2000)throw Error();const {email}=z.object({email:z.string().trim().email().max(254)}).parse(JSON.parse(raw));const code=token();const expiresAt=Date.now()+24*3600000;db().insert(invites).values({id:hashToken(code),email:validEmail(email),expiresAt}).run();return Response.json({code,expiresAt},{headers:{"Cache-Control":"no-store"}});}catch{return Response.json({error:"Could not create invitation."},{status:400});}
}
