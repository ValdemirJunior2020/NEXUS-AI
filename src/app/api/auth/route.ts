import {z} from "zod";import {eq} from "drizzle-orm";import {db} from "@/server/db";import {users,sessions} from "@/server/schema";import {actor,allowed,authBudget,register,verifyPassword,createSession,cookie,sessionToken,hashToken,remote} from "@/server/auth";import {validEmail} from "@/lib/accounts";
export const runtime="nodejs";export const dynamic="force-dynamic";
const payload=z.object({action:z.enum(["login","signup","logout"]),email:z.string().trim().email().max(254).optional(),password:z.string().min(12).max(128).optional(),code:z.string().max(256).optional()});
export function GET(req:Request){if(!allowed(req))return new Response(null,{status:403});return Response.json({user:actor(req),setup:!remote(req)&&!db().select({id:users.id}).from(users).limit(1).get()},{headers:{"Cache-Control":"no-store"}});}
export async function POST(req:Request){if(!allowed(req)||!req.headers.get("content-type")?.startsWith("application/json"))return new Response(null,{status:403});
 try{const raw=await req.text();if(raw.length>4000)throw Error();const p=payload.parse(JSON.parse(raw));if(p.action==="logout"){db().delete(sessions).where(eq(sessions.id,hashToken(sessionToken(req)))).run();return Response.json({ok:true},{headers:{"Set-Cookie":cookie(req,"",0),"Cache-Control":"no-store"}});}
 if(!authBudget())return Response.json({error:"Too many attempts. Try again in a minute."},{status:429});
 if(!p.email||!p.password)throw Error();let user;
 if(p.action==="signup")user=register(p.email,p.password,p.code||"",req);
 else{const u=db().select().from(users).where(eq(users.email,validEmail(p.email))).get();if(!u||!u.active||!verifyPassword(p.password,u.passwordHash))throw Error();user={id:u.id,email:u.email,role:u.role};}
 const old=sessionToken(req);if(old)db().delete(sessions).where(eq(sessions.id,hashToken(old))).run();
 return Response.json({user},{headers:{"Set-Cookie":createSession(req,user.id),"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"Sign-in or registration failed. Check credentials and invitation/setup code."},{status:400});}
}
