---
name: ospec
description: Spec-driven Ospec 3.0 router for project initialization, 4-layer living knowledge base (L0~L3), Ospec Web Workbench collaboration, L1-L3 DAG wave planning, isolated Worktree execution, and independent evaluation.
tags: [cli, workflow, workbench, automation, ospec]
---

# Ospec 3.0 Router

Use this root skill as the compact router for **Ospec 3.0** (`ospec-workbench`), combining the **Four-Layer Progressive Living Knowledge Base (`L0 ~ L3`)**, **`Change × Goal` Dual-Track Orchestration**, and the **Zero-API-Key Ospec Web Collaboration Workbench**.

## Workflow

1. **Zero API Keys, Local Daemon & Cloud Workstation Pairing**:
   - Local single-machine daemon (requires Node.js >= 22.5.0 for `node:sqlite`):
     `ospec server start` + `ospec init . --name "<Project>" --industry <game|saas|erp|miniapp> --workbench http://localhost:3456`.
   - Remote team server pairing (auto-starts persistent personal workstation bridge daemon, auto-waking after reboots):
     `ospec connect https://<server> --member "<username>" --password "<password>" [--host-only | --name "<Project>"]` (or `ospec clone <git-url>`).
2. **Existing Project Onboarding & Cross-Workflow KB Migration**:
   - Brownfield repository with **no knowledge base**: run `ospec kb init` to auto-scan tech stack, test commands, and code areas into a 100%-covered 4-layer KB (`L0` rules/architecture/routing + `L2` `.ospec/modules/*.md` + `L1` feature catalog & inverted index), then inspect with `ospec kb audit`.
   - Repository with **other AI workflow KBs** (`CLAUDE.md`, `AGENTS.md`, Cursor `.mdc`, Copilot, `GEMINI.md`, Windsurf/Cline, `openspec/`, Spec-Kit `specs/`, ADRs, or OSpec 2.x): preview non-destructively via `ospec kb migrate`, then apply via `ospec kb migrate --apply`.
3. **Dual-Track (`Change × Goal`) & `L1 → L2 → L3` DAG Waves**:
   - **Quick Change (`≤ 1d`)**: `ospec plan change "<title>" --affects <files> --verify "<cmd>"`.
   - **Multi-Wave Goal**: compile structured Spec Markdown (`ospec plan spec <file>`) or symbolic JSON (`ospec plan batch <tree.json>`) into stages, `L1` Epics, `L2` Subsystems, and `L3` atomic Worktree leaves with explicit `fileRefs` and Manual Gates (`--manual-gate`), then inspect concurrent waves via `ospec plan waves`.
4. **Progressive Context Retrieval, Execution, Independent Evaluation & L3 Closeout**:
   - Check concurrent file collision radar: `ospec work radar`.
   - Claim highest-priority unlocked task lease: `ospec work next --client <claude-code|codex|agy|cursor>`.
   - Load minimal L0 + `#Lstart-Lend` L2 slices & check `Docs Obligations` (~90%+ token savings): `ospec kb locate --file <target-file>`.
   - Implement changes, run tests, fulfill `Docs Obligations`, report heartbeats (`ospec work heartbeat --pct <n>`), and submit deliverables (`ospec work done --cmd "<test-cmd>" --files <a,b>`).
   - Run decoupled verification (`ospec work evaluate <taskCode> [--cross]`), export cross-client `@-handoff` packets when switching harnesses (`ospec work handoff <taskCode>`), and close out completed work into sleeping L3 records (`ospec plan archive --track <goal|change>`).

## Commands

```bash
ospec init [dir] [--name "<name>"] [--industry game|saas|erp|miniapp] [--workbench <url>]
ospec server <start|stop|status|logs>
ospec connect [workbench-url] [--member <name>] [--password <pass>] [--host-only]
ospec clone <git-url> [dir] [--branch <branch>] [--industry <type>]
ospec status [dir] [--json]
ospec kb <init|migrate|list|index|locate|audit|read|write|promote>
ospec plan <change|spec|stage|task|batch|waves|artifacts|archive>
ospec work <next|list|claim|packet|heartbeat|done|release|block|evaluate|handoff|radar>
ospec bridge [start|status|stop] [--read-only]
ospec mcp [--path <dir>]
ospec skill <install|status> [--all]
```

## Guardrails

- Never request or store LLM API keys in Ospec; reuse authenticated local AI CLIs on each developer's personal workstation.
- Never store PAT credentials inside the Git repository; `.ospec/project.json` holds non-secret binding metadata only, while tokens live in `~/.ospec/credentials.json` (`0600`).
- Keep `L0` documents (`.ospec/rules.md`, `.ospec/architecture.md`, `.ospec/for-ai/routing.md`) concise (`≤ 150` lines each); retrieve domain details on demand with `ospec kb locate` rather than reading all docs or sleeping `L3` archives.
- Update bound `L2` module specs whenever `affects:` source files change so `Docs Obligations` pass `ospec work evaluate`.
- Maintain repository hygiene: do not commit test reports, coverage outputs, recordings, or temporary worktree artifacts.
