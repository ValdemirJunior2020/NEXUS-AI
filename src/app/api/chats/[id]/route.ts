import {asc,eq} from "drizzle-orm";
import {db} from "@/server/db";import {chats,messages} from "@/server/schema";import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
type Params={params:Promise<{id:string}>};
export async function GET(req:Request,{params}:Params){if(!localRequest(req))return new Response(null,{status:403});const {id}=await params;const chat=db().select().from(chats).where(eq(chats.id,id)).get();if(!chat)return new Response(null,{status:404});return Response.json({chat,messages:db().select().from(messages).where(eq(messages.chatId,id)).orderBy(asc(messages.createdAt),asc(messages.id)).all()});}
