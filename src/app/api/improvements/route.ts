import { z } from "zod";
import { actor } from "@/server/auth";
import { listPendingImprovements, reviewImprovement } from "@/server/skills";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const reviewSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["approve", "reject"]),
});

export async function GET(req: Request) {
  const user = actor(req);
  if (!user) return new Response(null, { status: 403 });
  return Response.json({ items: listPendingImprovements(user.id) });
}

export async function POST(req: Request) {
  const user = actor(req);
  if (!user || !req.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 403 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid review payload" }, { status: 400 });
  }
  const result = reviewImprovement(user.id, parsed.data.id, parsed.data.action);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 404 });
  }
  return Response.json(result);
}