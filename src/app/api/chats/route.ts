import {actor,remote} from "@/server/auth";
import {desc,eq} from "drizzle-orm";
import {db} from "@/server/db";import {chats} from "@/server/schema";import {localRequest} from "@/server/guard";
export const runtime="nodejs";export const dynamic="force-dynamic";
export function GET(req:Request){const user=actor(req);if(!user)return new Response(null,{status:403});return Response.json(db().select().from(chats).where(eq(chats.ownerId,user.id)).orderBy(desc(chats.updatedAt)).all());}
