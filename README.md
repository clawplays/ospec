<h1><a href="https://ospec.ai/" target="_blank" rel="noopener noreferrer">Ospec</a></h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/badge/version-v3.0.0-CB3837?style=for-the-badge&logo=npm&label=ospec" alt="Ospec v3.0.0"></a>
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/npm/dm/%40clawplays%2Fospec-cli?style=for-the-badge&logo=npm&label=downloads&cacheSeconds=300" alt="npm downloads"></a>
  <a href="https://github.com/clawplays/ospec/stargazers"><img src="https://img.shields.io/github/stars/clawplays/ospec?style=for-the-badge&logo=github" alt="GitHub stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/clawplays/ospec?style=for-the-badge&color=green" alt="License"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B%20%2F%2022.5%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/workbench-Zero%20API%20Key%20Local--First-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <strong>English</strong> |
  <a href="docs/README.zh-CN.md">中文</a> |
  <a href="docs/README.ja.md">日本語</a> |
  <a href="docs/README.ar.md">العربية</a>
</p>

<p align="center">
  <strong>No bloated spec essays. Zero LLM API keys. Orchestrate your local AI coding CLIs visually on an Infinite DAG Canvas & Kanban board.</strong>
</p>

![Ospec 2D Infinite DAG Canvas](docs/images/01-dag-canvas.png)

<p align="center">
  <a href="docs/legacy-migration.md"><strong>New Project / Existing Repo / KB Migration</strong></a> |
  <a href="docs/deployment.md"><strong>Server Deployment & Team Setup</strong></a> |
  <a href="docs/usage.md">CLI & MCP Reference</a> |
  <a href="docs/installation.md">Installation</a> |
  <a href="docs/prompt-guide.md">Prompt Guide</a>
</p>

---

## What Problem Does Ospec Actually Solve?

Building real software with AI coding agents usually hits three walls:
1. **Unreadable walls of AI-generated spec text** — thousands of lines of robotic boilerplate that humans hate reading and that burn 80% of your context window;
2. **Task chaos once a project grows** — dozens of tasks buried in chat threads with no clear order, causing parallel agents to overwrite each other's files;
3. **Yet another dashboard asking for API keys** — even though you already have `Claude Code`, `Codex`, `Gemini CLI`, or `Cursor` logged in on your computer.

**Ospec (`@clawplays/ospec-cli`) fixes all three with a pre-bundled Visual Web Workbench + CLI:**
- **Zero API Keys**: Directly drives the AI CLIs already installed and logged in on your workstation (**Claude Code**, **OpenAI Codex**, **Gemini CLI**, **Antigravity**, **Cursor**, **T3 Code**).
- **100% Clean Out of the Box**: Ships a pre-compiled Web UI (`dist/workbench-app/`) initialized with a clean, zero-project database ready for your own repositories immediately.
- **Solo or Multi-OS Team Ready**: Host the lightweight control plane on any 1-vCPU server—teammates across **macOS, Windows, and Linux** pair in one command, and **whoever logs into the Web UI automatically runs tasks on their own computer**.

---

## 30-Second Quick Start (3 Commands)

> Requirements: Node.js `>= 18` for CLI commands; Node.js `>= 22.5` to run the built-in Web Workbench (uses native `node:sqlite`, zero external DB setup).

```bash
# 1. Install Ospec globally (pre-bundled Web UI included, no build step needed)
npm install -g @clawplays/ospec-cli

# 2. Install global collaboration skills into Claude / Codex / Gemini / Cursor
ospec skill install --all

# 3. Start the Web Workbench in background (open http://localhost:3456)
ospec server start
```

---

## Visual Tour: From Idea to Shipped App in 4 Steps

### Step 1 — Zero API Keys: Auto-Detect Your Local AI CLIs

Open `http://localhost:3456` → **Connection & Settings**. Ospec automatically discovers your installed local AI CLIs and skill sync status. No LLM API keys or manual MCP JSON tokens required.

![Zero API Key Local AI CLI Discovery](docs/images/04-local-cli-connect.png)

---

### Step 2 — Bite-Sized Living Knowledge Base (1-Second Scan for Existing Repos)

Instead of generating giant unreadable markdown essays, Ospec reads concise `.ospec/*.md` files directly from your Git repo:
- **Core Rules & Architecture (`L0`)** stay short (`≤ 150` lines) and human-readable;
- **Module Docs (`L2`)** bind to source folders (`affects:`), so AI loads only the exact `#Lstart-Lend` slice it needs (**90%+ token savings**);
- **Got an existing repo with zero docs?** Run `ospec kb init` to scan your stack and modules in **1 second**. Already using `CLAUDE.md`, `.cursor/rules`, or `openspec`? Run `ospec kb migrate --apply` to import non-destructively (originals untouched).

![4-Layer Concise Living Knowledge Base](docs/images/03-living-kb.png)

---

### Step 3 — 2D Infinite DAG Canvas + 4-Column Kanban Board

- Use **⚡ Quick Change** for small fixes, or **🎯 Goal Spec** to break a feature into stages and dependency-linked tasks;
- Drag and zoom freely on the **2D Infinite Canvas** (mouse drag or MacBook trackpad two-finger pan/pinch), see the red critical path at a glance, and click **Dispatch Ready Wave** to run independent tasks concurrently in zero-copy isolated Git Worktrees (`node_modules` shared instantly via symlink/junction);
- Switch to the **Kanban Board** for clean, independently scrollable columns (`Todo / In Progress / In Review / Done`).

![4-Column Kanban Board View](docs/images/02-kanban-board.png)

---

### Step 4 — Colored Git Diff Review, 1-Click Merge & Real Shipped Output

When an AI agent finishes a task and passes tests, review its **colored Git Diff** in the browser, leave line-level rework notes (or promote a mistake into a permanent `.ospec/rules.md` guardrail in 1 click), and **1-Click Merge** the isolated branch. Below is a playable Three.js **KartRider 3D** racing game built end-to-end through this exact Ospec workflow:

![Built with Ospec: Playable Three.js KartRider 3D](docs/images/05-kart-rider-demo.png)

---

## Onboard Any Project in Seconds

> Full guide: **[New Project Setup, Existing Repo Onboarding & Cross-Workflow KB Migration](docs/legacy-migration.md)**

### 1. Brand-New Project (0-to-1)

```bash
mkdir my-app && cd my-app && git init
ospec init . --name "My App" --industry saas --workbench http://localhost:3456

# Small fix:
ospec plan change "Add healthcheck endpoint" --affects src/api/health.ts --verify "npm test"

# Multi-task milestone:
ospec plan spec docs/spec.md && ospec plan waves
```

### 2. Existing Codebase (Even with Zero Docs)

```bash
cd /path/to/existing-repo
ospec connect http://localhost:3456 --name "Core Service" --industry erp

# Auto-scan tech stack, test scripts & code modules into a concise 4-layer KB in 1 second:
ospec kb init
```

### 3. Migrate from `CLAUDE.md` / Cursor `.mdc` / `openspec` / `specs/` / ADRs

```bash
cd /path/to/existing-repo
ospec kb migrate            # Safe dry-run preview (touches nothing)
ospec kb migrate --apply    # Non-destructive conversion (100% preserves original files)
```

---

## Cloud Server Deployment & Mixed-OS Teams

Deploy the Workbench on any Linux VM or Docker host (**no GPU and zero LLM API keys on the server**):

```bash
# On the server (or use `docker compose up -d --build`):
npm install -g @clawplays/ospec-cli
ospec server start --port 3456 --db /var/lib/ospec/workbench.db

# On each teammate's macOS / Windows / Linux workstation (pairs once & auto-starts on boot):
ospec connect https://ospec.your-company.com --member "<username>" --password "<password>"
```

Each developer's local path is isolated per account (`Windows` `E:\...`, `macOS` `/Users/...`, `Linux` `/home/...` never collide). Full Nginx/Caddy/systemd setup: **[Server Deployment & Team Onboarding Guide](docs/deployment.md)**.

---

## Everyday CLI Cheat Sheet

| Goal | Command |
| :--- | :--- |
| Start / check / stop local Web Workbench | `ospec server start` / `status` / `stop` |
| Connect to Workbench & bind current repo | `ospec connect <url> [--member <user>]` |
| Clone remote Git repo (auto-proxy) & bind | `ospec clone <git-url> ./target-dir` |
| Scan existing repo to generate 4-layer KB in 1s | `ospec kb init` |
| Migrate rules from Claude / Cursor / OpenSpec | `ospec kb migrate --apply` |
| Claim highest-priority unlocked task | `ospec work next` |
| Check live multi-developer file collision radar | `ospec work radar` |
| Submit changed files & test evidence | `ospec work done --cmd "npm test" --summary "Pass"` |
| Run independent rules + blind evaluation | `ospec work evaluate <taskCode> [--cross]` |
| Check / start / stop personal workstation bridge | `ospec bridge status` / `start` / `stop` |

---

## Documentation

- **[New Project Setup, Existing Repo Onboarding & Cross-Workflow KB Migration](docs/legacy-migration.md)** · [中文指南](docs/legacy-migration.zh-CN.md)
- **[Server Deployment & Team CLI/Skill Onboarding](docs/deployment.md)** · [中文部署指南](docs/deployment.zh-CN.md)
- **[Full CLI & 23 MCP Tools Reference](docs/usage.md)** · [中文命令手册](docs/usage.zh-CN.md)
- [Installation Guide](docs/installation.md) · [Skills Installation](docs/skills-installation.md) · [Prompt Guide](docs/prompt-guide.md)

## License

This project is licensed under the [MIT License](LICENSE).
