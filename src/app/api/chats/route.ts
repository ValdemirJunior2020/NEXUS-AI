import {desc} from "drizzle-orm";
import {db} from "@/server/db";import {chats} from "@/server/schema";import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
export function GET(req:Request){if(!localRequest(req))return new Response(null,{status:403});return Response.json(db().select().from(chats).orderBy(desc(chats.updatedAt)).all());}
