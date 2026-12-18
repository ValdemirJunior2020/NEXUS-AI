# NEXUS AI

Private Gemini-inspired local AI studio. Next.js 15 + Ollama + SQLite + actual upstream ECC agent definitions. **Starter / preview, not a production-certified application.**

## Windows quick start

Install Node.js 22 LTS, Git, and Ollama first. In PowerShell:

```powershell
git clone --recurse-submodules https://github.com/ValdemirJunior2020/NEXUS-AI.git
cd NEXUS-AI
ollama list
ollama pull qwen3:8b
npm install
npm run typecheck
npm test
npm run dev
```

Open http://127.0.0.1:41873. If Ollama isn't running, start the Ollama desktop app or run `ollama serve` in another terminal. Initial downloads require internet. Disable Ollama cloud functionality using its documented local-only setting (OLLAMA_NO_CLOUD=1) and restart Ollama; never select a cloud model. Use OS firewall egress restrictions if offline operation is a hard requirement.

For an existing checkout, use `git submodule update --init --recursive`. ECC is pinned to upstream commit 4adeee6732a12d1540f49a4d50a38ce8c97f9a53 and remains under its upstream MIT license. Review its code before executing any native plugin. No native ECC scripts execute in this starter. The preview uses actual ECC agent Markdown and a sequential planner → selected agent → reviewer → synthesis workflow. It explicitly does not execute tools, hooks, tests, or ECC Memory Vault writes. See [architecture and roadmap](docs/ARCHITECTURE.md).

Implemented: local model discovery, streaming, abort, SQLite chat history and title search, per-chat instructions, light/dark theme, Markdown/math/highlighting, response copy, Markdown export, agent trace, mobile layout. No cloud auth or mandatory paid API. No external font or image fetching.

Not yet implemented: folders, attachments, branching, skill execution, native OpenCode/ECC hooks and tools, memory vault, full-text search, PDF export, feedback, tests beyond starter unit checks. Native runtime compatibility and Windows build have not been verified. Keep loopback binding; do not expose to LAN or public networks. Before shipping, resolve and commit npm lockfile, audit dependencies, run all tests and production build, migrate Next.js 15 to supported 16.x, and complete security acceptance checks. Local data is stored in data/nexus.sqlite (WAL); use SQLite backup API or close app before copying.
