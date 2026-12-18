import { generate } from "./ollama";
import { generationOptions } from "../lib/generation";
import { queueProposal, type MemoryProposalPayload, type SkillProposalPayload } from "./skills";

interface ReflectorOutput {
  proposalKind: "none" | "skill" | "memory";
  title?: string;
  summary?: string;
  skill?: SkillProposalPayload;
  memory?: MemoryProposalPayload;
}

function extractJson(raw: string): ReflectorOutput | null {
  const cleaned = raw.replace(/^```(?:json)?\s*|\s*```$/gim, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]) as ReflectorOutput;
  } catch {
    return null;
  }
}

export async function runReflector(params: {
  model: string;
  ownerId: string;
  runId: string;
  userPrompt: string;
  plan: string;
  review: string;
  finalOutput: string;
  signal: AbortSignal;
}): Promise<string | null> {
  if (params.signal.aborted || !params.finalOutput.trim()) return null;
  const timeout = AbortSignal.timeout(30000);
  const combined = AbortSignal.any([params.signal, timeout]);

  let raw = "";
  try {
    for await (const token of generate(
      params.model,
      [
        {
          role: "system",
          content:
            "You are NEXUS Reflector. Inspect a completed multi-agent run and decide if it produced a reusable workflow skill or durable fact worth saving for user approval. Output ONLY valid JSON matching:\n" +
            '{"proposalKind":"none|skill|memory","title":"...","summary":"...","skill":{"name":"kebab-case","description":"...","triggers":["word"],"markdown":"## When to use\\n..."},"memory":{"content":"..."}}\n' +
            'If nothing reusable or durable was learned, return {"proposalKind":"none"}. Never invent tool execution.',
        },
        {
          role: "user",
          content:
            `User request: ${params.userPrompt.slice(0, 2000)}\n` +
            `Plan summary: ${params.plan.slice(0, 1500)}\n` +
            `Review summary: ${params.review.slice(0, 1500)}\n` +
            `Final answer: ${params.finalOutput.slice(0, 3000)}`,
        },
      ],
      combined,
      generationOptions(8192, 1024)
    )) {
      raw += token;
    }
  } catch {
    return null;
  }

  const parsed = extractJson(raw);
  if (!parsed || parsed.proposalKind === "none") return null;

  if (parsed.proposalKind === "skill" && parsed.skill?.markdown) {
    return queueProposal({
      ownerId: params.ownerId,
      runId: params.runId,
      kind: "skill",
      title: parsed.title || parsed.skill.name || "Learned Skill",
      summary: parsed.summary || parsed.skill.description || "Reusable workflow extracted from ECC run",
      payload: {
        name: parsed.skill.name || "learned-skill",
        description: parsed.skill.description || parsed.summary || "Reusable workflow",
        triggers: Array.isArray(parsed.skill.triggers) ? parsed.skill.triggers.slice(0, 8) : [],
        markdown: parsed.skill.markdown,
      },
    });
  }

  if (parsed.proposalKind === "memory" && parsed.memory?.content) {
    return queueProposal({
      ownerId: params.ownerId,
      runId: params.runId,
      kind: "memory",
      title: parsed.title || "Saved Run Fact",
      summary: parsed.summary || parsed.memory.content.slice(0, 160),
      payload: { content: parsed.memory.content },
    });
  }

  return null;
}