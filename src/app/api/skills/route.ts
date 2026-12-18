import { actor } from "@/server/auth";
import { listApprovedSkills } from "@/server/skills";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = actor(req);
  if (!user) return new Response(null, { status: 403 });
  return Response.json({ skills: listApprovedSkills(user.id) });
}