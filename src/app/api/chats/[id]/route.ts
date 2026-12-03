import {actor,remote} from "@/server/auth";
import {asc,eq,and} from "drizzle-orm";
import {db} from "@/server/db";import {chats,messages} from "@/server/schema";import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
type Params={params:Promise<{id:string}>};
export async function GET(req:Request,{params}:Params){const user=actor(req);if(!user)return new Response(null,{status:403});const {id}=await params;const chat=db().select().from(chats).where(and(eq(chats.id,id),eq(chats.ownerId,user.id))).get();if(!chat)return new Response(null,{status:404});return Response.json({chat,messages:db().select().from(messages).where(eq(messages.chatId,id)).orderBy(asc(messages.createdAt),asc(messages.id)).all()});}
