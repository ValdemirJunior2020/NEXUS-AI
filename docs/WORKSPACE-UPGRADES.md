# Workspace upgrades
- Static HTML preview: side-by-side iframe with script execution disabled, no remote resources, sanitized tags/attributes. Download to test JS.
- Create project files: explicit approval creates a fresh directory under data/workspaces; closed code blocks only, safe flat file names, no overwrite, no execution. Not a general autonomous coding agent.
- ECC: existing text workflow remains. Full native runtime (real tools/hooks/tests) still pending; do not claim native execution.
- GitHub: opt-in public repository metadata and README retrieval. No private repository access, commits or pushes.
- Attachments: text/code and PNG/JPEG/WebP (max 3, image max 2 MB, text max 12 KB). Images require a local vision model in Simple Chat; image bytes are not persisted for follow-ups. PDFs/Office not supported yet.
- Permanent memory: explicitly saved SQLite notes, delete controls, opt-in recall. Not ECC Memory Vault integration. Secret regex is only best-effort; do not store sensitive information.
- Internet research: opt-in Wikipedia article search and public GitHub retrieval, fixed HTTPS hosts, timeout and response cap. Not general web crawling or live news search. Network only when user requests a source.
- No automatic execution of generated code or unrestricted shell. Native ECC runtime requires isolated workspace permissions and end-to-end tests.
- Verification: run npm run typecheck, npm test, npm run build; then verify browser, vision model, local workspace creation and network requests on Windows. New tests written but not executed in the remote editing environment.
