import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "./db";
import { memories, pendingImprovements, skills } from "./schema";

export interface SkillProposalPayload {
  name: string;
  description: string;
  triggers: string[];
  markdown: string;
}

export interface MemoryProposalPayload {
  content: string;
}

export function listApprovedSkills(ownerId: string) {
  return db()
    .select()
    .from(skills)
    .where(eq(skills.ownerId, ownerId))
    .orderBy(desc(skills.updatedAt))
    .all();
}

export function selectRelevantSkills(ownerId: string, promptText: string, limit = 3) {
  const all = listApprovedSkills(ownerId);
  if (!all.length) return [];
  const hay = promptText.toLowerCase();
  const scored = all
    .map((s) => {
      let triggers: string[] = [];
      try {
        triggers = JSON.parse(s.triggers);
      } catch {
        triggers = [];
      }
      const tokens = [
        ...triggers,
        ...s.name.split(/[-_\s]+/),
        ...s.description.toLowerCase().split(/\W+/).filter((w) => w.length > 3),
      ]
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const score = tokens.reduce((acc, tok) => (hay.includes(tok) ? acc + 1 : acc), 0);
      return { skill: s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.skill.usesCount - a.skill.usesCount)
    .slice(0, limit);

  return scored.map((x) => x.skill);
}

export function formatSkillsForPrompt(matched: ReturnType<typeof selectRelevantSkills>) {
  if (!matched.length) return "";
  return matched
    .map(
      (s) =>
        `### SKILL: ${s.name}\n${s.description}\n\`\`\`markdown\n${s.markdown.slice(0, 2500)}\n\`\`\``
    )
    .join("\n\n");
}

export function queueProposal(params: {
  ownerId: string;
  runId: string;
  kind: "skill" | "memory";
  title: string;
  summary: string;
  payload: SkillProposalPayload | MemoryProposalPayload;
}) {
  const now = Date.now();
  const id = randomUUID();
  db()
    .insert(pendingImprovements)
    .values({
      ownerId: params.ownerId,
      id,
      runId: params.runId,
      kind: params.kind,
      title: params.title.slice(0, 120),
      summary: params.summary.slice(0, 400),
      payloadJson: JSON.stringify(params.payload).slice(0, 12000),
      status: "pending",
      createdAt: now,
      reviewedAt: null,
    })
    .run();
  return id;
}

export function listPendingImprovements(ownerId: string) {
  return db()
    .select()
    .from(pendingImprovements)
    .where(and(eq(pendingImprovements.ownerId, ownerId), eq(pendingImprovements.status, "pending")))
    .orderBy(desc(pendingImprovements.createdAt))
    .all();
}

export function reviewImprovement(
  ownerId: string,
  id: string,
  action: "approve" | "reject"
) {
  const store = db();
  const row = store
    .select()
    .from(pendingImprovements)
    .where(and(eq(pendingImprovements.ownerId, ownerId), eq(pendingImprovements.id, id)))
    .get();
  if (!row) return { ok: false as const, error: "Proposal not found" };
  if (row.status !== "pending") return { ok: false as const, error: "Proposal already reviewed" };

  const now = Date.now();
  store.transaction((tx) => {
    if (action === "approve") {
      if (row.kind === "skill") {
        const parsed = JSON.parse(row.payloadJson) as SkillProposalPayload;
        const slug = (parsed.name || row.title)
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 60) || "learned-skill";
        const existing = tx
          .select()
          .from(skills)
          .where(and(eq(skills.ownerId, ownerId), eq(skills.name, slug)))
          .get();
        if (existing) {
          tx.update(skills)
            .set({
              description: parsed.description || existing.description,
              triggers: JSON.stringify(parsed.triggers || []),
              markdown: parsed.markdown || existing.markdown,
              updatedAt: now,
            })
            .where(eq(skills.id, existing.id))
            .run();
        } else {
          tx.insert(skills)
            .values({
              ownerId,
              id: randomUUID(),
              name: slug,
              description: parsed.description || row.summary,
              triggers: JSON.stringify(parsed.triggers || []),
              markdown: parsed.markdown || row.summary,
              usesCount: 0,
              createdAt: now,
              updatedAt: now,
            })
            .run();
        }
      } else if (row.kind === "memory") {
        const parsed = JSON.parse(row.payloadJson) as MemoryProposalPayload;
        if (parsed.content?.trim()) {
          tx.insert(memories)
            .values({
              ownerId,
              id: randomUUID(),
              content: parsed.content.trim().slice(0, 1500),
              createdAt: now,
            })
            .run();
        }
      }
    }
    tx.update(pendingImprovements)
      .set({ status: action === "approve" ? "approved" : "rejected", reviewedAt: now })
      .where(eq(pendingImprovements.id, row.id))
      .run();
  });

  return { ok: true as const, status: action === "approve" ? "approved" : "rejected" };
}