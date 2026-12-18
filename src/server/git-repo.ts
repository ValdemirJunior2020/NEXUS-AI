import { execFile } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const SKIP_DIRS = new Set([".git", "node_modules", ".next", ".godot", "dist", "build", ".turbo", "out"]);
const TEXT_EXTS = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".gd", ".tscn", ".godot",
  ".json", ".md", ".css", ".html", ".yml", ".yaml", ".toml", ".sql", ".py", ".sh", ".ps1",
]);

function walkFiles(dir: string, base = "", out: string[] = [], maxFiles = 120): string[] {
  if (out.length >= maxFiles) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (out.length >= maxFiles) break;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkFiles(join(dir, entry.name), base ? `${base}/${entry.name}` : entry.name, out, maxFiles);
    } else if (entry.isFile()) {
      out.push(base ? `${base}/${entry.name}` : entry.name);
    }
  }
  return out;
}

export async function inspectGitRepo(target: string, signal?: AbortSignal): Promise<string> {
  const trimmed = target.trim();
  const isGithubHttps = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?\/?$/i.test(trimmed);

  let repoDir = resolve(trimmed);
  let tempDir: string | null = null;

  if (isGithubHttps) {
    tempDir = mkdtempSync(join(tmpdir(), "nexus-repo-"));
    const cloneUrl = trimmed.endsWith(".git") ? trimmed : `${trimmed.replace(/\/$/, "")}.git`;
    await execFileAsync("git", ["clone", "--depth", "1", cloneUrl, tempDir], {
      signal,
      timeout: 30000,
    });
    repoDir = tempDir;
  }

  try {
    const files = walkFiles(repoDir);
    const priorityNames = [
      "README.md",
      "readme.md",
      "project.godot",
      "package.json",
      "next.config.ts",
      "next.config.mjs",
      "tsconfig.json",
    ];
    const picked = [
      ...priorityNames.filter((n) => files.includes(n)),
      ...files.filter((f) => !priorityNames.includes(f) && TEXT_EXTS.has(f.slice(f.lastIndexOf(".")))),
    ].slice(0, 14);

    const snippets: string[] = [];
    let totalChars = 0;

    for (const rel of picked) {
      const full = join(repoDir, rel);
      const info = statSync(full);
      if (info.size > 60000) continue;
      const content = readFileSync(full, "utf8").slice(0, 3500);
      totalChars += content.length;
      if (totalChars > 26000) break;
      snippets.push(`--- ${rel} ---\n${content}`);
    }

    return [
      `Repository: ${trimmed}`,
      `Total files scanned (up to 120): ${files.length}`,
      `File tree sample:\n${files.slice(0, 80).join("\n")}`,
      `\nKey file contents:\n${snippets.join("\n\n")}`,
    ].join("\n");
  } finally {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
}
