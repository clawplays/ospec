# Usage & CLI Reference

Ospec provides two seamlessly connected command sets: **Workbench & Multi-Agent Collaboration Commands (`server / connect / plan / work / kb / bridge / mcp`)** and **Repository-Native Spec Commands (`init / change / goal / verify / finalize`)**.

---

## 1. Workbench & Multi-Agent Collaboration Commands

### Server Daemon (`ospec server`)

```bash
ospec server start [--port 3456] [--dir <workbench-path>]   # Start Ospec Web Workbench daemon
ospec server status [--json]                                # Inspect running PID, port, and URL
ospec server logs                                           # Tail workbench daemon logs
ospec server stop                                           # Stop background daemon
```

### Project Binding & Multi-Developer Pairing (`ospec connect`)

```bash
# Bind or auto-create a project on local Workbench (writes secret-free .ospec/config.json):
ospec connect http://localhost:3456 --name "<ProjectName>" --industry <game|saas|erp|miniapp>

# One-command multi-developer pairing across LAN / VPN (writes ~/.ospec/credentials.json):
ospec connect http://<team-ip>:3456 --member "<NameOrUsername>" [--password "<Password>"] [--role "<Role>"]

# Check current directory binding & stage brief:
ospec workbench status [--json]
```

### Stage Pipeline, `L1 → L2 → L3` WBS & Wave Planning (`ospec plan`)

```bash
# Preview or atomically compile Spec Markdown into stages, L1-L3 tree, DAG dependencies & manual gates:
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md

# Inspect topological execution waves (Wave 1..N) and Critical Path Method (CPM) duration:
ospec plan waves [--json]

# Batch-create atomic L1-L3 tree from symbolic JSON (key / parentKey / dependsOnKeys):
ospec plan batch plan.json

# Create individual stages or hierarchical tasks:
ospec plan stage "1. Architecture & API Contract" --gate "Schema & OpenAPI Freeze Gate"
ospec plan task "Order Domain Service" --stage <stageId> --priority P0 --days 3
ospec plan task "Idempotent Order FSM" --stage <stageId> --parent <parentIdOrCode> --depends <depCode> --days 1.5 --files src/order/fsm.ts,tests/fsm.test.ts
ospec plan task "Production Cutover Sign-Off" --stage <stageId> --manual-gate --priority P0
```

### Task Claiming, TaskPacket & Verification Submission (`ospec work`)

```bash
# Atomically claim the highest-priority ready task (P0 > P1 > P2):
ospec work next --client claude-code --branch feat/order-fsm --worktree <path>

# List tasks, claim a specific task, or fetch its full TaskPacket (spec slices + rejection notes):
ospec work list [--claimable] [--status todo] [--json]
ospec work claim <taskId> --client codex --branch feat/task-102
ospec work packet <taskId> [--json]

# Send heartbeat, submit verification evidence, or report a blocker:
ospec work heartbeat <runId> --pct 60 --note "Core FSM complete, running unit tests"
ospec work submit <runId> --summary "Implemented FSM & unit tests" --files src/order/fsm.ts,tests/fsm.test.ts --cmd "pnpm test:0:86 passed"
ospec work blocker <runId> --title "Sandbox payment cert expired" --severity high
```

### Living Knowledge, Remote Bridge & MCP Proxy (`ospec kb / bridge / mcp`)

```bash
# Progressive section-level knowledge lookup (local .ospec/*.md + shared Workbench KB):
ospec kb locate --q "multi-tenant auth" --file "server/auth.ts"

# Propose reusable engineering knowledge for human review:
ospec kb propose --title "SQLite WAL concurrency pattern" --category "Architecture" --file ./note.md

# Outbound WebSocket bridge for cross-machine file tree, Git Diff & optional runner execution:
ospec bridge [--allow-runner]

# Zero-config auto-reconnecting stdio MCP proxy:
ospec mcp
```

### Global Skill Sync (`ospec skill`)

```bash
ospec skill install --all       # Sync ospec-workbench to Codex, Claude Code, Antigravity & Cursor
ospec skill status --all        # Check installation status across all harnesses
```

---

## 2. Web UI Member Auth, 4-Tier RBAC & 6 Desktop Themes

- **Member Accounts & 4-Tier RBAC** (*Connection & Settings → Members & Login Auth*):
  - **`owner`**: Manage members/passwords, toggle team login lock, delete projects, and approve all gates.
  - **`maintainer`**: Create/manage projects, approve manual gates, merge worktree branches, and edit templates.
  - **`member`**: Plan tasks, claim work, dispatch local AI runners, submit verification evidence, and comment.
  - **`viewer`**: Read-only visibility across dashboards, task trees, knowledge docs, and Git Diffs.
- **6 Desktop Themes**: Switch anytime via the top-left palette icon or `⌘K` (macOS) / `Ctrl+K` (Windows/Linux) across *macOS Light, Warm Sand, Nord Frost, macOS Dark, Midnight Indigo,* and *Emerald Forest*.

---

## 3. Repository-Native Spec Commands (`init / change / goal / verify / finalize`)

```bash
ospec init [path] [--lean] [--summary "..."] [--document-language en-US]
ospec status [path]
ospec session [path]
ospec change <change-name> [path]
ospec goal <goal-name> [path] [--target codex|claude|gemini]
ospec docs locate --feature <slug> | --affects <path> [--json]
ospec verify [changes/active/<change>]
ospec finalize [changes/active/<change>]
ospec update [path]
```

See [loop-engineering.md](loop-engineering.md) for advanced Goal controller and loop options.
