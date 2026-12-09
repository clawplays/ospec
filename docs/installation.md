# Installation

Install Ospec globally via the official `@clawplays/ospec-cli` npm package (`ospec`). The package includes the pre-compiled **Ospec Web Workbench** (`dist/workbench-app/`) out of the box—no source compilation or `pnpm build` required.

## System Requirements

- **Ospec CLI**: Node.js `>= 18`, npm `>= 8`
- **Ospec Web Workbench (`ospec server start`)**: Node.js `>= 22.5` (uses Node's built-in `node:sqlite` with zero external DB or build dependencies)
- **Supported Platforms**: macOS (Apple Silicon & Intel, with automatic Homebrew/pnpm/bun `PATH` discovery), Windows, and Linux

---

## 1. Install CLI & Sync Global Skills

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

Verify installation:

```bash
ospec --version
ospec --help
```

`ospec skill install --all` automatically installs the `ospec-workbench` skill across all major local AI coding harnesses:
- **Codex**: `~/.codex/skills/ospec-workbench`
- **Claude Code**: `~/.claude/skills/ospec-workbench`
- **Antigravity / Gemini CLI**: `~/.gemini/config/skills/ospec-workbench`
- **Cursor**: `~/.cursor/skills/ospec-workbench`

---

## 2. Start the Bundled Ospec Web Workbench

Once `@clawplays/ospec-cli` is installed, start, inspect, or stop the pre-bundled background daemon from anywhere:

```bash
ospec server start          # Starts on http://localhost:3456 (persists DB at ~/.ospec/data/workbench.db)
ospec server status         # Check daemon PID, URL, DB path, and log file
ospec server stop           # Stop background daemon
```

> **Zero API Keys**: On startup, Ospec probes your local `claude`, `codex`, and `gemini` / `agy` CLIs directly—never asking for LLM API keys or manual MCP JSON token edits.

---

## 3. Multi-Developer Team Pairing

Once a team host starts Ospec (for example at `http://192.168.1.10:3456`), teammates on other machines pair their identity and write `~/.ospec/credentials.json` with a single command:

```bash
# Open LAN mode (auto-onboards new human collaborators as 'member'):
ospec connect http://192.168.1.10:3456 --member "Alice" --role "Backend Engineer"

# Team Login Auth enabled mode:
ospec connect http://192.168.1.10:3456 --member "alice" --password "<personal-or-team-password>"
```

For full production hosting (Docker Compose, `systemd`, Nginx/Caddy HTTPS reverse proxy for SSE & Bridge WebSockets, Web UI RBAC setup, and developer CLI/Skill onboarding), see the **[Server Deployment & Team CLI / Skill Onboarding Guide](deployment.md)**.
