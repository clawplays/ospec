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
  <img src="https://img.shields.io/badge/workbench-Local--First%20Zero%20API%20Key-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <strong>English</strong> |
  <a href="docs/README.zh-CN.md">中文</a> |
  <a href="docs/README.ja.md">日本語</a> |
  <a href="docs/README.ar.md">العربية</a>
</p>

**Ospec** (`@clawplays/ospec-cli`, command `ospec`) is a **Spec-Driven AI Collaboration Framework & Local-First R&D Workbench** for both **multi-developer engineering teams** and **one-person AI-orchestrated studios (OPC)**. It pairs a lean repository-native knowledge & spec protocol (`.ospec/*.md`) with a pre-bundled, zero-dependency **Ospec Web Workbench** (`dist/workbench-app/`) — dispatching and coordinating your already-logged-in local AI CLIs (**Claude Code**, **OpenAI Codex**, **Gemini CLI**, **Antigravity**, **Cursor**, **T3 Code**) with **zero LLM API keys** and **zero manual MCP JSON setup**.

<p align="center">
  <a href="docs/deployment.md"><strong>Server Deployment & Team Setup</strong></a> |
  <a href="docs/legacy-migration.md"><strong>Existing Project & 2.x Upgrade</strong></a> |
  <a href="docs/installation.md">Installation</a> |
  <a href="docs/skills-installation.md">Skills Installation</a> |
  <a href="docs/usage.md">Usage</a> |
  <a href="docs/prompt-guide.md">Prompt Guide</a> |
  <a href="docs/project-overview.md">Overview</a>
</p>

---

## Why Ospec?

- **Zero API Keys, Local CLI Reuse** — Ospec never asks you to paste LLM API keys or manually edit MCP JSON tokens. It automatically probes and invokes the authenticated AI CLIs already installed on your machine (`claude`, `codex`, `gemini` / `agy`), and auto-provisions local credentials (`~/.ospec/credentials.json`) on startup.
- **Spec-to-DAG Wave Engine (`L1 → L2 → L3`)** — Compile structured Markdown specs or atomic symbolic JSON (`key` / `parentKey` / `dependsOnKeys`) directly into multi-stage pipelines, 3-level WBS task trees (`L1` Epic → `L2` Module → `L3` Atomic Leaf), topological parallel execution waves (`Wave 1..N`), critical path duration (CPM), and explicit **Manual Gates**.
- **Isolated Git Worktree Execution & 1-Click Merge** — Every dispatched AI task runs inside an isolated Git Worktree branch with full `TaskPacket` context (spec slices, upstream deliverables, and previous rejection notes), auto-snapshots uncommitted edits on exit, renders colored unified Git Diff + verification evidence in the Web UI, and supports 1-click merge with safe conflict rollback.
- **Multi-Developer Team Collaboration & 4-Tier RBAC** — Team members across LAN / VPN pair with a single command (`ospec connect http://<team-ip>:3456 --member "<name>"`). Built-in Member & Login Administration supports optional team password + personal `scrypt`-hashed member passwords, `@username` login, 4-tier RBAC (`owner / maintainer / member / viewer`), and anti-lockout guards.
- **Traditional `v4.0` 5-Stage Engineering Templates** — Ships with 4 deep traditional SDLC templates (Full-Stack Software Engineering, Enterprise ERP/MIS Implementation, Mobile & Mini-Program Delivery, and Game Engineering Pipeline), each containing **5 standard stages, 15–16 L1–L3 tasks with real DAG dependencies, deliverable `fileRefs`, manual gates, and 2 attached SOP guides**.
- **6 Desktop Themes & Full macOS / Windows / Linux Support** — Switch instantly across 6 crafted skins (*macOS Light, Warm Sand, Nord Frost, macOS Dark, Midnight Indigo, Emerald Forest*), with native macOS `⌘K` shortcuts, WebKit frosted glass headers, Homebrew/pnpm/bun `PATH` auto-enrichment, and `/private/var` worktree symlink canonicalization.
- **Classic Repo-Native `ospec change` & `ospec goal` Flows** — Use `ospec init`, `ospec change`, and `ospec goal` directly inside any Git repository for lightweight spec-driven changes or controller-backed goals with living feature documentation.

---

## Install

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

Verify installation:

```bash
ospec --version
ospec --help
```

---

## Quick Start: Ospec Web Workbench & Multi-Agent Collaboration

### 1. Start the Bundled Ospec Workbench (Zero Build, Zero Config)

```bash
# Launch the pre-bundled Ospec Web UI + Control Plane daemon on http://localhost:3456
# (Requires Node.js >= 22.5 for native node:sqlite; persists data in ~/.ospec/data/workbench.db)
ospec server start
ospec server status
```

### 2. Connect a Project (Single Machine or Multi-Developer Team)

```bash
# Single-machine local project binding (writes secret-free .ospec/config.json):
ospec connect http://localhost:3456 --name "MyProject" --industry saas

# Multi-developer LAN / intranet pairing (binds member identity & writes ~/.ospec/credentials.json):
ospec connect http://192.168.1.10:3456 --member "linzhiyuan" --password "<team-or-personal-password>"
```

### 3. Decompose Requirements into `L1 → L2 → L3` Tasks & Parallel Waves

Write a structured Spec Markdown (`0 / 2 / 4` space list indent = `L1 / L2 / L3`) and compile it in one command:

```bash
ospec plan spec docs/spec.md --preview   # Preview stages, L1-L3 hierarchy, waves & critical path
ospec plan spec docs/spec.md             # Atomically create stages, L1-L3 tree, DAG edges & manual gates
ospec plan waves                         # Inspect topological waves (Wave 1..N) & CPM critical path
```

### 4. Claim & Execute Tasks from Any AI Client or Web UI

- **From Web UI (`http://localhost:3456`)**: Dispatch single tasks or entire ready waves directly to local Claude Code / Codex / Gemini CLI in isolated Git Worktrees, watch live SSE logs, review colored Git Diffs, approve manual gates, and merge branches in one click.
- **From CLI / AI Agent (`ospec-workbench` skill)**:
  ```bash
  ospec work next --client claude-code --branch feat/task-101
  ospec work packet <taskId>
  ospec work submit <runId> --summary "Implemented & verified" --cmd "pnpm test:0:86 passed"
  ```

### 5. Deploy Workbench to a Cloud / Intranet Server & Onboard Teammates

Ospec Workbench can be deployed centrally on any Linux server or Docker host (**no GPU or LLM API keys needed on the server**), while teammates run their own local AI CLIs:

1. **On the Server (`npm` 2-Command Start or `Docker Compose` — Zero Build Needed)**:
   ```bash
   # Option A: Direct Node.js (>= 22.5) daemon via npm:
   npm install -g @clawplays/ospec-cli
   ospec server start --port 3456 --db /var/lib/ospec/workbench.db

   # Option B: Docker Compose from this repository:
   docker compose up -d --build
   ```
   Then open `https://ospec.your-company.com` → **Connection & Settings → Members & Login Auth** to enable password protection and create member accounts (`owner / maintainer / member / viewer`).
2. **On Each Teammate's Computer (3 commands to install CLI + Global Skill + Connect)**:
   ```bash
   npm install -g @clawplays/ospec-cli
   ospec skill install --all
   ospec connect https://ospec.your-company.com --member "<username>" --password "<password>" --name "<Project>" --industry saas
   ```
   *(Optional)* Run `ospec bridge` in the project directory so the remote server can view local file trees and colored Git Diffs without requiring a public IP. Full Nginx/Caddy/systemd guide: **[docs/deployment.md](docs/deployment.md)**.

---

## Quick Start: Repository-Native `ospec init` / `change` / `goal`

For pure repository-native spec-driven workflows without starting the Web Workbench:

### 1. Initialize Project Knowledge & Protocol Shell

```bash
ospec init .
# Or lean living knowledge base (.ospec/*.md) without boilerplate:
ospec init . --lean
```

### 2. Advance a Fast Change or Full Goal

```bash
# Everyday lightweight flow (proposal -> tasks -> implement -> verify -> review):
ospec change feat-billing-export .

# Full controller-backed Goal flow (design -> plan -> task-graph -> parallel workers -> independent reviews):
ospec goal overhaul-checkout .
```

### 3. Verify & Archive After Acceptance

```bash
ospec verify changes/active/<change-name>
ospec finalize changes/active/<change-name>
```

---

## Core Architecture & Feature Highlights

| Capability | Description |
| :--- | :--- |
| **Local CLI Engine Hub** | Auto-detects `claude`, `codex`, `gemini` (`agy` fallback), and `ospec` on host `PATH` (including macOS Homebrew/pnpm/bun paths) with zero API keys. |
| **3-Level WBS & Wave Engine** | `L1` (Epic) → `L2` (Subsystem) → `L3` (Atomic Worktree Leaf) with topological wave scheduling, CPM critical path, and batch auto-unblocking. |
| **4 Built-In `v4.0` SDLC Templates** | 5-stage / 15–16-task traditional engineering blueprints for **Full-Stack SaaS**, **Enterprise ERP/OA**, **Mobile & Mini-Program**, and **Game Engineering**. |
| **Member Accounts & 4-Tier RBAC** | Toggleable Web UI password auth, `scrypt` personal passwords, `@username` accounts, `owner / maintainer / member / viewer` guards, and lockout prevention. |
| **6 Crafted Desktop Themes** | `light` (macOS Light), `warm` (Warm Sand), `nord` (Nord Frost), `dark` (macOS Dark), `graphite` (Midnight Indigo), `forest` (Emerald Forest). |
| **Living Knowledge & Repo Hygiene** | Section-level hybrid retrieval (`ospec kb locate` / `ospec docs locate`), AI knowledge proposal review queue, and strict anti-bloat artifact policies. |

---

## Documentation

- [Server Deployment & Team CLI/Skill Onboarding](docs/deployment.md) · [中文服务器部署与团队接入指南](docs/deployment.zh-CN.md)
- [Installation Guide](docs/installation.md) · [中文安装说明](docs/installation.zh-CN.md)
- [Usage & CLI Reference](docs/usage.md) · [中文使用说明](docs/usage.zh-CN.md)
- [Project Overview & Architecture](docs/project-overview.md) · [中文项目介绍](docs/project-overview.zh-CN.md)
- [Skills Installation](docs/skills-installation.md) · [中文 Skills 安装说明](docs/skills-installation.zh-CN.md)
- [Prompt Guide](docs/prompt-guide.md) · [中文提示词指南](docs/prompt-guide.zh-CN.md)
- [Loop Engineering Reference](docs/loop-engineering.md)

## Repository Structure

```text
dist/                       Compiled Ospec CLI runtime & pre-bundled Web Workbench (dist/workbench-app/)
assets/                     Managed protocol assets and multi-harness global skills (ospec-workbench, ospec, ospec-change, ospec-goal)
docs/                       Multilingual documentation (English, 中文, 日本語, العربية)
releases/                   Structured release notes metadata
scripts/                    Installation, release validation, and smoke-test scripts
Dockerfile / docker-compose.yml  Zero-build production container deployment for Ospec Workbench
```

## License

This project is licensed under the [MIT License](LICENSE).
