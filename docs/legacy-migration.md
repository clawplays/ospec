# Existing Project Onboarding & OSpec 2.x Upgrade Guide

**English** | [中文](legacy-migration.zh-CN.md)

Most production engineering work happens inside **existing brownfield codebases** or **projects previously managed with OSpec 1.x / 2.x flat `tasks.md` checklists**. This guide shows how to onboard legacy repositories into the Ospec 3.0 Web Workbench and multi-AI wave engine with **zero code restructuring and zero history loss**.

---

## 1. Cloud Team Architecture: "Whoever Logs In Uses Their Own Workstation"

When Ospec Workbench is deployed on a remote cloud server (for example `https://ospec.your-team.com`), **the server never stores LLM API keys and never pretends the Linux server filesystem is your dev machine**:

1. Each developer runs one command on **their own workstation** (Windows / macOS / Linux):
   ```bash
   # Pair your personal computer to your cloud account (even outside a Git repo):
   ospec connect https://ospec.your-team.com --member <username> --password "<password>" --host-only

   # Or inside a Git repository to pair your account + bind the repo + start your personal bridge daemon:
   ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "<project>" --industry <saas|erp|game|miniapp>
   ```
2. The CLI automatically launches a detached **personal workstation bridge daemon** in the background (`ospec bridge status | start | stop`).
3. **Per-Member Isolation**:
   - When **Developer A** logs into the Web UI, **Settings -> My Workstation AI Engines** displays **Developer A's computer**, local CLI paths (`claude`, `codex`, `gemini`, `ospec`), and local folders. Dispatching tasks, browsing folders, or merging branches runs directly on **Developer A's machine**.
   - When **Developer B** logs into the Web UI, all operations route strictly to **Developer B's computer** (e.g., their MacBook), completely isolated from Developer A.

---

## 2. Scenario A: Onboarding an Existing Brownfield Repository (4 Steps)

1. **Bind the repository without touching existing source layout** (creates only non-secret `.ospec/project.json`):
   ```bash
   cd /path/to/legacy-repo
   ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "Core Platform v2" --industry saas
   ```
2. **Extract living guardrails so AI never breaks legacy contracts**:
   Send this prompt in T3 Code / Claude Code / Codex / Cursor:
   ```text
   Use ospec-workbench to scan this existing repository's real directory layout, tech stack, module boundaries, DB/API invariants, and test commands, then write architecture and rules baselines via ospec kb write.
   ```
3. **Decompose ONLY incremental features, refactors, or bugfixes into `L1 -> L2 -> L3`** (never re-enter historical completed features):
   ```text
   We are building [your new feature / refactor] on this existing project. Inspect the affected legacy files first, then create stages and an L1->L2->L3 task tree on Ospec Workbench with real fileRefs, verification commands, and --manual-gate on high-risk schema/release milestones. Run ospec plan waves to verify concurrency.
   ```
4. **Execute in isolated Git Worktrees & review diffs**:
   Dispatch tasks from the Web UI (via your personal background bridge in isolated `git worktree` branches) or run parallel AI sessions claiming tasks with `ospec work next`.

---

## 3. Scenario B: Upgrading an OSpec 1.x / 2.x Project (`changes/active/*/tasks.md`)

Projects using OSpec 1.x / 2.x often accumulate hundreds of flat checklist items in a single `tasks.md` and run 30+ minute monolithic chat sessions that hit WebSocket idle timeouts or lose custom workflow rules after context compaction.

### Non-Destructive Migration Prompt

Bind the repo via `ospec connect`, then paste this prompt to your AI agent:

```text
Read .ospec/docs/project/* and .ospec/changes/active/*/tasks.md:
1. Preserve all existing docs, completed [x] items, and historical verification evidence files untouched;
2. Sync project-specific workflow guardrails and verification scripts into ospec kb (rules & architecture);
3. Extract ONLY remaining unchecked [ ] items and decompose them onto Ospec Workbench using ospec-workbench:
   - Create 3-4 delivery stages with explicit gate criteria;
   - Break modules into L1 -> L2 -> L3 atomic tasks (each L3 scoped to a clean 5-15 minute session with real fileRefs and mandatory verification commands);
   - Keep independent subsystems parallel in the same Wave, then run ospec plan waves.
```

From then on, run each `L3` in a fresh, full-attention short session (`ospec work next` -> verify -> `ospec work submit`) with zero 30-minute timeouts and zero rule amnesia.
