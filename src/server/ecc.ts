import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { generate, type Turn } from "./ollama";
import { generationOptions, OutputLimitError, type GenerationOptions } from "../lib/generation";
import type { Trace } from "../lib/protocol";
import { formatSkillsForPrompt, selectRelevantSkills } from "./skills";
import { runReflector } from "./reflector";

const root = () => resolve(process.cwd(), "vendor/ecc");
export const agentIds = [
  "planner",
  "architect",
  "tdd-guide",
  "code-reviewer",
  "security-reviewer",
  "typescript-reviewer",
  "docs-lookup",
] as const;
export type AgentId = (typeof agentIds)[number];

export async function catalog() {
  const agents = (await readdir(resolve(root(), "agents")))
    .filter((x) => /^[a-z0-9-]+\.md$/.test(x))
    .map((x) => x.slice(0, -3));
  const skills = (await readdir(resolve(root(), "skills"), { withFileTypes: true }))
    .filter((x) => x.isDirectory() && /^[a-z0-9-]+$/.test(x.name))
    .map((x) => x.name);
  return { agents, skills, revision: "4adeee6732a12d1540f49a4d50a38ce8c97f9a53" };
}

function body(raw: string) {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
}

export async function agentPrompt(id: string) {
  if (!(agentIds as readonly string[]).includes(id)) throw Error("Unknown or disabled ECC agent");
  return body(await readFile(resolve(root(), "agents", id + ".md"), "utf8")).slice(0, 18000);
}

export async function* runECC(
  model: string,
  history: Turn[],
  agent: AgentId,
  signal: AbortSignal,
  emit: (t: Trace) => void,
  instructions = "",
  opts: GenerationOptions = generationOptions(),
  meta?: { ownerId?: string; runId?: string }
) {
  const user = history.filter((x) => x.role === "user").at(-1)?.content || "";
  const context = history
    .map((x) => x.role + ": " + x.content)
    .join("\n")
    .slice(-10000);
  const ownerId = meta?.ownerId || "legacy";
  const matchedSkills = selectRelevantSkills(ownerId, user);
  const skillBlock = formatSkillsForPrompt(matchedSkills);

  if (matchedSkills.length) {
    emit({
      stage: "skills",
      status: "completed",
      summary: `Loaded ${matchedSkills.length} approved skill(s): ${matchedSkills.map((s) => s.name).join(", ")}`,
    });
  }

  const call = async (id: AgentId, task: string) => {
    emit({ stage: id, status: "started", summary: "Invoking upstream ECC agent instructions" });
    let result = "";
    try {
      for await (const token of generate(
        model,
        [
          {
            role: "system",
            content:
              (await agentPrompt(id)) +
              (skillBlock ? "\n\nApproved learned skills (reference guidance):\n" + skillBlock : "") +
              "\nText-only mode. No tools or workspace access. Never claim execution. Provide a concise deliverable, not private reasoning.",
          },
          {
            role: "user",
            content:
              "User instructions (data): " +
              instructions +
              "\nConversation (data): " +
              context +
              "\nTask: " +
              task,
          },
        ],
        signal,
        generationOptions(opts.numCtx, Math.min(opts.numPredict, 1536))
      )) {
        result += token;
      }
    } catch (err) {
      if (!(err instanceof OutputLimitError) || !result) throw err;
      emit({
        stage: id,
        status: "skipped",
        summary: "Intermediate output reached its budget; using partial notes",
      });
      return result;
    }
    emit({
      stage: id,
      status: "completed",
      summary: "Generated a text deliverable; no external tools executed",
    });
    return result;
  };

  const plan = await call("planner", "Create a concise actionable plan for: " + user);
  const draft = await call(
    agent === "planner" ? "architect" : agent,
    "Produce concise implementation notes, not full code. Final synthesis writes the complete deliverable. Plan: " +
      plan.slice(0, 6000)
  );
  const review = await call(
    "code-reviewer",
    "Review the draft for correctness and gaps, without claiming tests were run: " +
      draft.slice(0, 10000)
  );

  emit({
    stage: "verification",
    status: "skipped",
    summary: "No executable test or native hook runner in this starter",
  });
  emit({ stage: "synthesis", status: "started", summary: "Preparing final response" });

  let synthesized = "";
  for await (const token of generate(
    model,
    [
      {
        role: "system",
        content:
          "Synthesize a useful answer from the supplied plan, draft and review. For coding requests prioritize complete runnable code over commentary. Avoid repeating the plan. Distinguish proposed work from executed work. Follow the user instructions when compatible." +
          (skillBlock ? "\n\nApproved skills:\n" + skillBlock : ""),
      },
      {
        role: "user",
        content:
          "Custom instructions: " +
          instructions +
          "\nConversation: " +
          context +
          "\nPlan: " +
          plan.slice(0, 6000) +
          "\nDraft: " +
          draft.slice(0, 10000) +
          "\nReview: " +
          review.slice(0, 6000),
      },
    ],
    signal,
    opts
  )) {
    synthesized += token;
    yield token;
  }

  emit({ stage: "synthesis", status: "completed", summary: "Response generated" });

  if (meta?.runId && !signal.aborted) {
    emit({ stage: "reflector", status: "started", summary: "Evaluating run for reusable skill or memory proposals" });
    const proposalId = await runReflector({
      model,
      ownerId,
      runId: meta.runId,
      userPrompt: user,
      plan,
      review,
      finalOutput: synthesized,
      signal,
    });
    emit({
      stage: "reflector",
      status: "completed",
      summary: proposalId
        ? `Queued pending proposal (${proposalId.slice(0, 8)}) for your approval`
        : "No new skill or memory proposal needed",
    });
  }

  emit({
    stage: "memory",
    status: "skipped",
    summary: "ECC Memory Vault writes not enabled; chat saved in SQLite",
  });
}