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

**Ospec** (`@clawplays/ospec-cli`, command `ospec`) is a **Spec-Driven AI Collaboration Framework & Local-First R&D Workbench** for both **multi-developer engineering teams** and **one-person AI-orchestrated studios (OPC)**. It unites a **4-Layer Progressive Living Knowledge Base (`L0 ~ L3`)**, **`Change × Goal` Dual-Track Orchestration**, and a pre-bundled, zero-build **Ospec Web Workbench** (`dist/workbench-app/`) — driving your already-logged-in local AI CLIs (**Claude Code**, **OpenAI Codex**, **Gemini CLI**, **Antigravity**, **Cursor**, **T3 Code**) with **zero LLM API keys** and **zero manual MCP JSON setup**.

<p align="center">
  <a href="docs/legacy-migration.md"><strong>New Project / Zero-KB Repo / Cross-Workflow Migration</strong></a> |
  <a href="docs/deployment.md"><strong>Server Deployment & Team Setup</strong></a> |
  <a href="docs/usage.md">Usage & CLI Reference</a> |
  <a href="docs/installation.md">Installation</a> |
  <a href="docs/skills-installation.md">Skills Installation</a> |
  <a href="docs/prompt-guide.md">Prompt Guide</a> |
  <a href="docs/project-overview.md">Overview</a>
</p>

---

## Why Ospec 3.0?

- **Zero API Keys · "Whoever Logs In Uses Their Own Workstation"** — Ospec never stores LLM API keys. On a cloud team server, each developer pairs once via `ospec connect`, automatically starting a persistent **personal workstation bridge daemon** (which silently auto-wakes after OS reboots whenever any `ospec` command runs) so Web dispatches route strictly to the logged-in developer's own machine.
- **4-Layer Progressive Living Knowledge Base (`L0 → L1 → L2 → L3`)**:
  - Scales cleanly to 500+ docs with **90%+ token savings**: AI loads only concise **L0 Always-Read baselines** (`≤ 150` lines) + `#Lstart-Lend` **L2 Domain Slices** located via the **L1 Living Feature Catalog**, while **L3 Historical Records** sleep at `0 Tokens`.
  - Editing files bound via `affects:` automatically attaches **`Docs Obligations`**, verified by the decoupled evaluator before sign-off.
  - **1-Second Zero-KB Repo Bootstrap (`ospec kb init`)**: Auto-detects tech stack, verification commands, and real source modules (`src/*`, `server/*`, etc.) to jump from `0%` to `100%` structural KB coverage instantly.
  - **Non-Destructive Cross-Workflow KB Migration (`ospec kb migrate`)**: Converts **Claude Code (`CLAUDE.md`), Codex (`AGENTS.md`), Cursor (`.mdc`), GitHub Copilot, Antigravity (`GEMINI.md`), Windsurf/Cline, OpenSpec (`openspec/`), Spec-Kit (`specs/`), ADRs, and OSpec 2.x** into Ospec's 4-layer KB while preserving original files untouched.
- **2D Infinite Canvas DAG + `Change × Goal` Dual-Track + High-Scale Viewport UI**:
  - Run `ospec plan change` for fast fixes or `ospec plan spec` to compile stages, `L1 → L2 → L3` task trees, topological execution waves (`Wave 1..N`), CPM critical paths, and Manual Gates.
  - Explore large task graphs on the **2D Infinite Canvas** (mouse drag-to-pan, cursor-anchored wheel zoom, *Focus Unfinished*, *Fullscreen*) and viewport-fitted Kanban / Stage-Accordion Tree / Paginated Runs views.
- **Zero-Copy Isolated Worktrees, Collision Radar, Review-to-Rule Evolution & Decoupled Evaluator**:
  - Isolated `git worktree` sandboxes **zero-copy symlink/junction `node_modules` / `.venv`** (0s install, 0 disk bloat); `ospec work radar` detects concurrent file overlap across developers.
  - Line-level Git Diff rework comments can be **promoted to `.ospec/rules.md` guardrails in 1 click**; `ospec work evaluate [--cross]` runs independent verification + cross-CLI blind review; `ospec work handoff` exports self-contained `@-handoff` packets.
- **Zero-Clone Remote Git Browsing & 1-Click Clone (`ospec clone`)** — Browse remote Git trees and 4-layer KBs online without local disk checkout, or clone + bind in one step.

---

## Install & Sync Global Skills

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

Verify CLI version and multi-harness skill status (Codex, Claude Code, Antigravity, Cursor):

```bash
ospec --version
ospec skill status --all
```

---

## Quick Start: 3 Common Workflows

> Full step-by-step walkthrough: **[New Project Setup, Existing Repo Onboarding & Cross-Workflow KB Migration Guide](docs/legacy-migration.md)**

### 1. Start a Brand-New Project (0-to-1)

```bash
ospec server start   # Local daemon on http://localhost:3456 (skip if connecting to a team cloud server)

mkdir my-app && cd my-app && git init
ospec init . --name "NextGen SaaS" --industry saas --workbench http://localhost:3456

# Dual-Track: Quick Change vs Multi-Wave Goal Spec
ospec plan change "Add healthcheck endpoint" --affects src/api/health.ts --verify "npm test"
# Or:
ospec plan spec docs/spec.md && ospec plan waves
```

### 2. Onboard an Existing Project (Even with ZERO Knowledge Base)

```bash
# Option A: Existing local folder (writes only secret-free .ospec/project.json)
cd /path/to/existing-repo
ospec connect https://ospec.your-company.com --member "<username>" --password "<password>" --name "Order Core" --industry erp

# Option B: Remote Git URL only — 1-command clone (auto-proxy) + Workbench bind
ospec clone https://github.com/your-org/existing-repo.git ./existing-repo --branch main --industry erp

# ★ Zero-KB codebase? Auto-scan stack, test scripts & code modules to reach 100% 4-layer KB coverage in 1s:
ospec kb init
ospec kb audit
```

### 3. Migrate Knowledge from Other AI Workflows (Claude / Cursor / OpenSpec / Spec-Kit / ADR / 2.x)

```bash
cd /path/to/existing-repo
ospec kb migrate            # 1. Dry-run preview of detected workflows & L0/L2/L3 mappings
ospec kb migrate --apply    # 2. Apply non-destructive migration (preserves originals & builds L1 index)
ospec kb locate --file src/core/engine.ts
```

---

## Daily Execution, Evaluation & Archive Cheat Sheet

```bash
ospec work next --client claude-code              # Claim highest-priority (P0>P1>P2) ready task
ospec work radar                                  # Check live multi-developer file collision radar
ospec work heartbeat --pct 60 --note "Core done"  # Renew active lease & report progress
ospec work done --cmd "npm test" --summary "Pass" # Submit changed files & verification evidence
ospec work evaluate <taskCode> [--cross]          # Independent rules + Docs Obligations + blind review
ospec work handoff <taskCode> --out handoff.md    # Export cross-client / cross-member @-handoff packet
ospec plan archive --track goal --title "v1.0"    # Archive completed tasks to L3 .ospec/records/
```

---

## Documentation

- **[New Project Setup, Existing Repo Onboarding & Cross-Workflow KB Migration](docs/legacy-migration.md)** · [中文新旧项目与知识库迁移指南](docs/legacy-migration.zh-CN.md)
- **[Server Deployment & Team CLI/Skill Onboarding](docs/deployment.md)** · [中文服务器部署与团队接入指南](docs/deployment.zh-CN.md)
- **[Usage & Full CLI / MCP Reference](docs/usage.md)** · [中文使用说明与全命令手册](docs/usage.zh-CN.md)
- [Installation Guide](docs/installation.md) · [中文安装说明](docs/installation.zh-CN.md)
- [Skills Installation](docs/skills-installation.md) · [中文 Skills 安装说明](docs/skills-installation.zh-CN.md)
- [Prompt Guide](docs/prompt-guide.md) · [中文提示词指南](docs/prompt-guide.zh-CN.md)
- [Project Overview & Architecture](docs/project-overview.md) · [中文项目介绍](docs/project-overview.zh-CN.md)
- [Loop Engineering Reference](docs/loop-engineering.md)

## License

This project is licensed under the [MIT License](LICENSE).
