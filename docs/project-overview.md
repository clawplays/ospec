# Project Overview & Architecture

**English** | [中文](project-overview.zh-CN.md)

## What is Ospec?

**Ospec** (`@clawplays/ospec-cli`, command `ospec`) is a **Spec-Driven AI R&D Collaboration Framework & Local-First Visual Workbench** built for engineering teams and AI-orchestrated studios. It combines three tightly integrated pillars:

1. **4-Layer Progressive Living Knowledge Base (`L0 Always → L1 Living Index → L2 Path-Bound Slices → L3 Sleeping Archive`)**: Bootstraps zero-KB brownfield repos in 1 second (`ospec kb init` → 100% module coverage), non-destructively migrates 10 external AI workflows (`ospec kb migrate`), cuts prompt overhead by **90%+** via `#Lstart-Lend` slice retrieval, and enforces code-to-doc sync via **`Docs Obligations`**.
2. **`Change × Goal` Dual-Track & Zero-Copy Worktree Engine**: Lightweight fixes run through `ospec plan change`; multi-module milestones compile from Spec Markdown (`ospec plan spec`) into stages, `L1 → L2 → L3` WBS trees, topological execution waves, and CPM critical paths running inside isolated Git Worktrees with zero-copy `node_modules` sharing.
3. **Pre-Bundled Visual Web Workbench (`dist/workbench-app/`)**: Features a **2D Infinite Canvas DAG**, bounded high-scale Kanban/Tree/Gate views, zero-clone remote Git browsing, live **File Collision Radar**, line-level Git Diff rework with **1-click Review-to-Rule promotion**, decoupled **Independent Evaluator**, **`@-handoff`** packets, 4 `v4.0` SDLC templates, 6 desktop skins, and 4-tier RBAC.

---

## Comparison with Existing Approaches

| Dimension | Doc-Only Spec Tools | Kanban-Only Worktree Tools | **Ospec 3.0 (CLI + 4-Layer KB + Web Workbench)** |
| :--- | :--- | :--- | :--- |
| **KB Scaling (500+ Docs)** | Full-file reads bloat context | No structured living KB | **L0–L3 `#Lstart-Lend` slice retrieval (~90%+ token savings) + `Docs Obligations`** |
| **Zero-KB & Workflow Migration** | Manual authoring from scratch | None | **`ospec kb init` (1s code scan → 100% coverage) + `ospec kb migrate` (10 workflows)** |
| **Spec-to-DAG & High-Scale UI** | Flat static `tasks.md` | Manual card creation | **1-cmd Spec → Stages + L1–L3 DAG Waves + 2D Infinite Canvas + Viewport-Fitted Views** |
| **Worktree Speed & Disk Cost** | No worktree isolation | Reinstalls `node_modules` per branch | **Zero-copy symlink/junction `node_modules` (0s setup, 0 disk bloat) + Collision Radar** |
| **Review & Self-Evolution** | Manual doc edits | Diff viewer only | **Line-level Diff rework → 1-click `.ospec/rules.md` promotion + Decoupled `Evaluator`** |
| **Cloud Team Collaboration** | Local repo only | Requires server-side LLM API keys | **Zero API Keys · Per-member Personal Workstation Bridge (auto-wakes after reboot) + 4-tier RBAC** |
