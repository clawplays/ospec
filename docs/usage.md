# Usage & Full CLI / MCP Reference

**English** | [中文](usage.zh-CN.md)

Ospec 3.0 provides a complete **Workbench & Multi-Agent Collaboration CLI (`init / connect / bind / clone / server / bridge / plan / work / kb / mcp / skill / status`)** while maintaining backward compatibility with classic single-repo commands (`change / goal / verify / finalize`). Every command below has been verified end-to-end against real projects.

---

## 1. Initialization, Project Binding & Remote Git Cloning

```bash
# Initialize Ospec 3.0 4-layer living KB (.ospec/project.json + L0 rules/architecture/routing + L2 module scan + L1 index):
ospec init [dir] [--name "<ProjectName>"] [--industry <game|saas|erp|miniapp>] [--summary "<Goal>"] [--workbench <url>]

# Legacy OSpec 2.x full protocol shell (.skillrc + changes/active + SKILL.index.json):
ospec init [dir] --legacy

# Connect / bind existing repo (deduplicates by Git remote or slash-normalized local path; alias: ospec bind):
ospec connect http://localhost:3456 --name "<ProjectName>" --industry <game|saas|erp|miniapp>
ospec bind https://ospec.your-team.com --name "<ProjectName>"

# Pair workstation to your cloud account & start detached personal bridge daemon without creating a project in cwd:
ospec connect https://ospec.your-team.com --member "<username>" --password "<password>" --host-only

# Clone a remote Git repo (auto-detecting local HTTP/HTTPS proxy) & bind to Ospec Workbench in 1 step:
ospec clone <git-repo-url> [target-dir] [--branch <branch>] [--name "<ProjectName>"] [--industry <game|saas|erp|miniapp>]

# Show live Workbench binding, progress, personal bridge PID, 4-layer KB coverage & collision radar:
ospec status [dir] [--json]
```

---

## 2. Server Daemon & Personal Workstation Bridge (`ospec server` / `ospec bridge`)

```bash
# Pre-bundled Ospec Web Workbench daemon (requires Node.js >= 22.5):
ospec server start [--port 3456] [--db <sqlite-path>]
ospec server status [--port 3456] [--json]
ospec server logs [--lines 40]
ospec server stop [--port 3456]

# Personal workstation bridge daemon (auto-wakes silently on any ospec command after reboot):
ospec bridge start [--url <ospec-url>] [--allow-runner | --read-only]
ospec bridge status [--json]
ospec bridge stop
```

---

## 3. 4-Layer Progressive Knowledge Base & Cross-Workflow Migration (`ospec kb`)

```bash
# 1. Bootstrap 4-layer KB for a zero-KB existing repo or new project (auto-detects stack, test commands & code areas -> 100% coverage):
ospec kb init [--force] [--no-scan] [--path <dir>] [--json]

# 2. Non-destructive migration from 10 external workflows (CLAUDE.md / AGENTS.md / Cursor .mdc / GEMINI.md / Copilot / Windsurf / OpenSpec / Spec-Kit / ADR / OSpec 2.x):
ospec kb migrate                                    # Dry-run preview (writes nothing)
ospec kb migrate --apply [--source cursor,openspec] # Convert & preserve originals + build L1 index

# 3. Inspect 4-layer docs, audit coverage & L0 <=150-line budget, or rebuild L1 catalog/index:
ospec kb list [--json]
ospec kb audit [--json]
ospec kb index [--json]

# 4. Progressive #Lstart-Lend slice retrieval & Docs Obligations check (~90%+ token savings):
ospec kb locate --file src/core/physics.ts [--limit 5] [--json]
ospec kb locate --q "idempotent state machine" [--include-archives]

# 5. Read/write individual living docs or propose to shared team KB:
ospec kb read <rules|architecture|decisions|modules/xxx>
ospec kb write <name-or-path> (--content "..." | --file <md>)
ospec kb promote [name] --title "<ProposalTitle>" [--file <md>] [--category "<Category>"]   # alias: propose
```

---

## 4. Dual-Track Planning (`Change × Goal`), `L1 → L2 → L3` WBS & L3 Archive (`ospec plan`)

```bash
# 1. Quick Change (creates task + .ospec/changes/<slug>/proposal.md + attaches L2 Docs Obligations):
ospec plan change "<Title>" [--affects src/a.ts,src/b.ts] [--verify "npm test"] [--priority P0|P1|P2] [--json]

# 2. Full Goal: compile structured Spec Markdown into stages, L1-L3 tasks, DAG edges & manual gates:
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md
ospec plan waves [--json]

# 3. Batch-create atomic L1-L3 tree from symbolic JSON (key / parentKey / dependsOnKeys):
ospec plan batch plan-tree.json [--json]

# 4. Create single stage / task or attach deliverable artifacts (supports positional or --name/--title):
ospec plan stage "1. Architecture & API Contract" --gate "Contract Freeze Gate"
ospec plan task "Idempotent Order FSM" --stage <stageId> [--level 1|2|3] [--parent <id>] [--depends <id>] [--days 1.5] [--priority P0] [--files src/order/fsm.ts] [--manual-gate]
ospec plan artifacts <taskCodeOrId> --files src/order/fsm.ts,tests/fsm.test.ts [--status in_review] [--summary "..."]

# 5. Explicit closeout archive to sleeping L3 .ospec/records/*.md + L1 index rebuild:
ospec plan archive [--track goal|change] [--title "<Milestone>"] [--summary "<Summary>"] [--json]
```

---

## 5. Task Execution, Collision Radar, Decoupled Evaluator & `@-handoff` (`ospec work`)

> Active leases claimed via `claim` or `next` are cached locally in `~/.ospec/active-runs.json` (never polluting Git), so `<runId>` and `--lease` can be omitted on `heartbeat`, `done`, `release`, and `block`!

```bash
ospec work list [--claimable] [--status todo] [--json]
ospec work next [--client claude-code] [--branch feat/task-01] [--json]
ospec work claim <taskCodeOrId> [--client codex] [--json]
ospec work packet <taskCodeOrId> [--json]
ospec work radar [--json]

ospec work heartbeat [--pct 60] [--note "Core FSM complete, running tests"]
ospec work release [--reason "Releasing back to open pool"]
ospec work block --reason "Sandbox cert expired" [--severity high|medium|low]
ospec work done [--cmd "npx tsc --noEmit && npm test"] [--files a.ts,b.ts] [--summary "Tests & L2 docs updated"]

ospec work evaluate <taskCodeOrId> [--cross] [--runner claude|codex|agy] [--json]
ospec work handoff <taskCodeOrId> [--out .ospec/handoff.md] [--json]
```

---

## 6. Hybrid Auto-Reconnecting MCP Proxy (`ospec mcp` · 23 Tools)

Configure `{"command": "ospec", "args": ["mcp"]}` once in any MCP-capable harness to unlock **23 hybrid tools** (`ospec_status`, `ospec_connect`, `ospec_kb_list`, `ospec_kb_read`, `ospec_kb_write`, `ospec_kb_locate`, `ospec_usage_sync` + all 16 Workbench planning, lease, and knowledge tools).

---

## 7. Global Skill Sync (`ospec skill`) & High-Scale Web UI Controls

```bash
ospec skill install --all       # Sync ospec, ospec-change, ospec-goal & ospec-workbench across Codex, Claude Code, Antigravity & Cursor
ospec skill status --all        # Read-only sync check across all 4 harnesses (16/16 skills)
```

- **2D Infinite Canvas DAG**: Left-click drag anywhere to pan, scroll wheel to zoom around cursor, toggle *Focus Unfinished*, or enter *Fullscreen (`Esc`)*.
- **High-Scale Bounded Viewport Views**: Toggle *Hide Done* & *Compact Density*; Kanban columns scroll independently inside the viewport (capping historical Done cards to the 8 newest by default); WBS Tree auto-collapses `100% Done` stages; Gates lazy-mount historical diffs on expand.
