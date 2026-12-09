# New Project Setup, Existing Repo Onboarding & Cross-Workflow KB Migration Guide

**English** | [中文](legacy-migration.zh-CN.md)

Whether you are **starting a brand-new project from scratch**, onboarding a **brownfield codebase with zero documentation**, or migrating existing rules and specs from **Claude Code (`CLAUDE.md`), Codex (`AGENTS.md`), Cursor (`.cursor/rules/*.mdc`), GitHub Copilot, Antigravity (`GEMINI.md`), Windsurf/Cline, OpenSpec (`openspec/`), Spec-Kit (`specs/`), ADRs, or OSpec 1.x/2.x**, this guide walks through the verified end-to-end workflows in Ospec 3.0.

---

## 1. Starting a Brand-New Project (Greenfield 0-to-1 Workflow)

### Step 1: Start Local Workbench or Pair with Your Team's Cloud Workbench

- **Single-Machine / Solo Studio Mode**:
  ```bash
  # Launch the pre-bundled Ospec Workbench daemon (http://localhost:3456, requires Node.js >= 22.5)
  ospec server start

  # Create your project repo, initialize the 4-layer living KB, and bind to Workbench
  mkdir my-new-app && cd my-new-app
  git init
  ospec init . --name "NextGen SaaS" --industry saas --workbench http://localhost:3456
  ```
- **Multi-Developer Cloud / Intranet Server Mode ("Whoever Logs In Uses Their Own Workstation")**:
  ```bash
  mkdir my-new-app && cd my-new-app
  git init
  # One command: pair member identity + create/bind project + start personal workstation bridge daemon
  ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "NextGen SaaS" --industry <saas|erp|game|miniapp>
  ospec kb init
  ```
  > Tip: You can also create the project first in the Web UI from one of the 4 built-in **`v4.0` 5-stage traditional SDLC templates** (*Full-Stack SaaS, Enterprise ERP, Mobile/Mini-Program, Game Engineering*), then run `ospec connect` in your local folder to bind automatically.

### Step 2: 4-Layer Progressive Living Knowledge Base (90%+ Token Savings at Scale)

`ospec init` / `ospec kb init` creates a clean, zero-boilerplate 4-layer progressive knowledge architecture:

| Layer | Files & Paths | Read Policy | Purpose |
| :--- | :--- | :--- | :--- |
| **L0 Always-Read** | `.ospec/rules.md`<br>`.ospec/architecture.md`<br>`.ospec/for-ai/routing.md` | **Always loaded** (`≤ 150` lines per doc) | Project-specific redlines, mandatory build/test commands, tech stack & module map, dual-track routing |
| **L1 Living Index** | `docs/project/feature-catalog.md`<br>`.ospec/index.json` | **Consult index first** (never dump full KB) | Auto-generated 1-row-per-feature pointer catalog & `#Lstart-Lend` section inverted index |
| **L2 On-Demand Domain** | `.ospec/modules/<module>.md`<br>`.ospec/api.md` · `.ospec/decisions.md`<br>`docs/specs/*.md` | **Sliced on demand by `affects:` code path** | Declares YAML `affects: [src/...]`; editing bound code automatically attaches **`Docs Obligations`** |
| **L3 Sleeping Archive** | `.ospec/records/*.md`<br>`changes/archive/**` | **Sleeping (`0 Tokens` by default)** | Confirmed milestone & change closeout records; queried only when investigating historical root causes |

### Step 3: Pick Your Track — Quick `Change` vs Multi-Wave `Goal`

- **Track A — Quick `Change` (Bugfixes / Small Enhancements `≤ 1 day`)**:
  ```bash
  ospec plan change "Add passkey quick-login support" --affects src/auth/login.ts,src/ui/LoginForm.tsx --verify "npm test"
  ```
- **Track B — Full `Goal` (New Milestones / Multi-Module Epics)**:
  Write a structured Spec Markdown (`0 / 2 / 4`-space list indent = `L1 Epic / L2 Subsystem / L3 Atomic Worktree Leaf`, supporting `[P0|P1|P2]`, `[1.5d]`, `[dep:1]`, `[手动门禁]`, backtick `` `fileRefs` ``, or `@files(...)`):
  ```bash
  ospec plan spec docs/spec-v1.md --preview   # Preview stages, L1-L3 tree, waves & critical path
  ospec plan spec docs/spec-v1.md             # Atomically create stages, L1-L3 tree, DAG edges & gates
  ospec plan waves                            # Inspect topological parallel waves (Wave 1..N) & CPM speedup
  ```
  In the Web UI (**Progress & Tasks → DAG Topology**), inspect dependencies on the **2D Infinite Canvas** (left-click drag-to-pan anywhere, cursor-anchored wheel zoom, *Focus Unfinished*, and *Fullscreen*).

### Step 4: Zero-Copy Worktree Execution, Independent Evaluation & L3 Archive

1. **Parallel Execution**: Dispatch waves from the Web UI or run `ospec work next` across multiple AI sessions. Isolated Git Worktrees **zero-copy symlink/junction `node_modules` / `.venv`** (0s install, 0 disk bloat). Check multi-developer overlap anytime via `ospec work radar`.
2. **Docs Sync + Decoupled `Evaluator`**:
   ```bash
   ospec work done --cmd "npx tsc --noEmit && npm test" --summary "Implemented & updated bound L2 module docs"
   ospec work evaluate <taskCode> [--cross]   # Checks rules, hygiene, Docs Obligations + optional cross-CLI blind review
   ```
3. **Line-Level Diff Review & Rule Self-Evolution**: Add line-level rework comments on the colored Git Diff and check **"Promote to Guardrail Rule"** to append lessons directly into `.ospec/rules.md`, then merge the branch in 1 click.
4. **Milestone Closeout**: Run `ospec plan archive --track <goal|change> --title "..."` to archive completed tasks into L3 `.ospec/records/` and rebuild the L1 index.

---

## 2. Onboarding an Existing Project & Handling Repositories with ZERO Knowledge Base

When onboarding an existing repository, **never restructure existing source folders and never re-enter years of already-completed historical features as tasks**.

### 2.1 Two Zero-Intrusion Ways to Connect an Existing Repo

- **Option A: Local Repository Already on Your Disk**
  ```bash
  cd /path/to/existing-repo
  # Writes only secret-free .ospec/project.json (alias: ospec bind)
  ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "Order Core" --industry erp
  ```
- **Option B: Remote Git URL Only (Zero-Clone Online Browsing or 1-Click Clone)**
  - **CLI 1-Command Clone + Bind** (auto-detects local Git/system HTTP proxy):
    ```bash
    ospec clone https://github.com/your-org/existing-repo.git ./existing-repo --branch main --industry saas
    ```
  - **Web UI Zero-Clone Mode**: Click **"+ New Project → Import from Remote Git Repository"** to browse remote file trees, 4-layer knowledge docs, and `#Lstart-Lend` slice retrieval directly online without cloning; click **"Clone to My Computer"** anytime to pull onto your workstation via your personal bridge.

### 2.2 When the Existing Project Has NO Knowledge Base (`ospec kb init`)

If your existing codebase has zero documentation (`ospec kb audit` reports `0%` coverage), run one command in the project root:

```bash
ospec kb init
```
*(Or click **"⚡ Scan Code to Bootstrap KB"** inside the Web UI **Project Files & Knowledge Base** tab.)*

In under 1 second, `ospec kb init` non-destructively scans your codebase and:
1. **Auto-Detects Tech Stack & Verification Commands**: Inspects `package.json` (`pnpm/yarn/bun/npm`, React/Vue/Next/Three.js/Hono/Express/NestJS/Prisma/Vitest/Playwright, etc.), `tsconfig.json`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `pom.xml`, Unity/Godot configs, and `README.md` to generate **L0** `.ospec/rules.md` and `.ospec/architecture.md` (`≤ 150` lines).
2. **Scaffolds `affects:`-Bound L2 Module Specs from Real Source Folders**: Walks `src/*`, `server/*`, `shared/*`, `app/*`, `packages/*`, and `lib/*`, extracts top exported functions/classes/interfaces, and creates `.ospec/modules/<area>.md` with `affects: [<area>]` — taking **`ospec kb audit` structural coverage from `0%` → `100%` immediately**.
3. **Builds the L1 Living Catalog & Inverted Index**: Generates `docs/project/feature-catalog.md` and `.ospec/index.json` and syncs to Workbench search.
4. *(Optional)* Enrich domain invariants with a 1-sentence AI prompt:
   ```text
   I ran ospec kb init to scaffold our 4-layer KB. Please inspect the core entrypoints and enrich .ospec/modules/*.md and .ospec/rules.md with critical legacy API compatibility, transaction invariants, and state-machine constraints, then run ospec kb index.
   ```

---

## 3. Migrating Knowledge Bases from Other AI Workflows (`ospec kb migrate`)

Already have instructions or specs from another AI coding tool or spec framework? Ospec's built-in **Cross-Workflow KB Migrator** converts **10 popular formats** into Ospec's 4-layer progressive KB **non-destructively** (`100%` preserving your original files) while keeping L0 under the 150-line budget.

### 3.1 Automatic Mapping Across 10 External Workflows

| Source Workflow | Detected Files | Target Ospec 3.0 Layer & Smart Conversion |
| :--- | :--- | :--- |
| **Claude Code** | `CLAUDE.md`, `.claude/CLAUDE.md`<br>`.claude/rules/*.md` (`paths:`) | Distills top 45 lines into **L0** `.ospec/rules.md`; splits overflow details into **L2** `.ospec/modules/claude-guide.md`; converts scoped `paths:` globs into `affects:`-bound **L2** `.ospec/modules/claude-*.md` |
| **Codex / Universal** | `AGENTS.md`, `AGENT.md` | Merges core rules into **L0** `.ospec/rules.md` (overflow split to **L2** `agents-guide.md`) |
| **Cursor** | `.cursorrules`<br>`.cursor/rules/*.mdc` / `*.md` | Parses `.mdc` frontmatter: `alwaysApply: true` → **L0** `.ospec/rules.md`; scoped `globs:` (e.g. `src/ui/**/*.tsx`) → **L2** `.ospec/modules/cursor-*.md` with `affects: [src/ui]` |
| **Antigravity / Gemini** | `GEMINI.md`, `.gemini/GEMINI.md`<br>`.agent(s)/rules/*.md` | Root rules → **L0** `.ospec/rules.md`; scoped rules → **L2** `.ospec/modules/agy-*.md` |
| **GitHub Copilot** | `.github/copilot-instructions.md`<br>`.github/instructions/*.instructions.md` | Global instructions → **L0** `.ospec/rules.md`; `applyTo: "src/api/**"` → **L2** `.ospec/modules/copilot-*.md` (`affects: [src/api]`) |
| **Windsurf / Cline / Roo** | `.windsurfrules`, `.clinerules`<br>`.windsurf/rules/*.md`, `.roo/rules/*.md` | Root rules → **L0** `.ospec/rules.md`; directory rules → **L2** `.ospec/modules/editor-*.md` |
| **OpenSpec** | `openspec/project.md`, `openspec/AGENTS.md`<br>`openspec/specs/<domain>/spec.md`<br>`openspec/changes/archive/<slug>/**` | `project.md` → **L0** `.ospec/architecture.md`; `specs/<domain>/spec.md` → **L2** `.ospec/modules/<domain>.md` (auto-matching `src/<domain>` `affects:`); archived changes → **L3** `.ospec/records/openspec-<slug>.md` (0-token sleeping) |
| **GitHub Spec-Kit** | `.specify/memory/constitution.md`<br>`specs/<feature>/spec.md` + `plan.md` | `constitution.md` → **L0** `.ospec/rules.md`; feature `spec.md` + `plan.md` summary → **L2** `.ospec/modules/spec-<feature>.md` with auto-inferred `affects:` |
| **ADRs** | `docs/adr/*.md`, `doc/adr/*.md`<br>`docs/architecture/decisions/*.md` | Consolidates all ADR summaries and source pointers into **L2** `.ospec/decisions.md` |
| **OSpec 1.x / 2.x** | `.ospec/docs/project/*.md`<br>`.ospec/for-ai/*.md`, `changes/archived/**` | Condenses multi-file 2.x boilerplate into lean **L0** `.ospec/architecture.md` & `.ospec/rules.md` while preserving all historical evidence & `[x]` items |

### 3.2 Run the Migration in 3 Commands (or 1 Click in Web UI)

```bash
# 1. Dry-run preview (lists detected workflows, source -> target mappings & inferred affects; writes nothing)
ospec kb migrate

# 2. Apply non-destructive migration (converts docs, preserves originals, scaffolds any remaining uncovered code areas & builds L1 index)
ospec kb migrate --apply

# 3. Verify 100% code-area coverage & progressive slice retrieval
ospec kb audit
ospec kb locate --file src/ui/Button.tsx
```

> **Web UI Migration**: Open **Project Files & Knowledge Base** → click **"🔀 Migrate External Workflows"** to preview all detected mappings and apply in one click.
