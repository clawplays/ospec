# Project Overview

## What Is Ospec?

**Ospec** (`@clawplays/ospec-cli`, command `ospec`) is a **Spec-Driven R&D & AI Collaboration System** designed for both **multi-developer engineering teams** and **AI-orchestrated solo builders (OPC)**. It unifies two complementary layers:

1. **Repository-Native Spec & Living Knowledge Layer (`.ospec/`)**: Keeps architecture rules, decisions, active specs, and verification evidence inside your Git repository so any AI coding agent can resume seamlessly without relying on chat history.
2. **Local-First Visual Web Workbench (`dist/workbench-app/`)**: Pre-bundled directly inside the CLI package, delivering multi-project portfolio tracking, traditional `v4.0` 5-stage SDLC templates, `L1 → L2 → L3` WBS task trees, Spec-to-DAG wave & critical-path scheduling, isolated Git Worktree local CLI dispatch, colored Git Diff review, 1-click branch merge, and 4-tier RBAC member management.

---

## Core Design Principles

1. **Zero API Keys — Direct Local CLI Reuse**: Ospec never stores LLM API keys or asks users to hand-edit MCP JSON tokens. It probes and invokes your authenticated local CLIs (`claude`, `codex`, `gemini` / `agy`) directly.
2. **3-Level WBS (`L1 → L2 → L3`) & Topological Wave Scheduling**: Compile Markdown specs or symbolic JSON (`key` / `parentKey` / `dependsOnKeys`) atomically into `L1` Epics, `L2` Subsystems, and `L3` atomic Worktree leaves, automatically computing conflict-free parallel waves (`Wave 1..N`) and Critical Path Method (CPM) duration.
3. **Explicit Manual Gates on High-Impact Decisions**: Routine implementation and testing flow automatically across AI agents, while architecture freeze, billing/security boundaries, and production cutover pause cleanly at **Manual Gates** for human sign-off.
4. **Zero-Friction Local Mode + Full Team RBAC**: Run single-user locally with zero login prompts, or toggle Team Account Authentication in one click from the Web UI (`owner / maintainer / member / viewer`, `scrypt` personal passwords, `@username` accounts, and one-command LAN pairing via `ospec connect --member`).
5. **6 Desktop Skins & Native Cross-Platform Polish**: Ships with 6 themes (*macOS Light, Warm Sand, Nord Frost, macOS Dark, Midnight Indigo, Emerald Forest*) and full macOS (`⌘K`, frosted glass headers, Homebrew/pnpm/bun `PATH` auto-discovery, `/private/var` symlink handling), Windows, and Linux support.

---

## Two Flexible Operating Modes

- **Visual Multi-Project & Multi-Agent Workbench Mode**: Run `ospec server start` (`http://localhost:3456`) together with `ospec connect`, `ospec plan spec/waves`, and `ospec work next`.
- **Pure Repository-Native CLI Mode**: Run `ospec init` → `ospec change` (fast everyday changes) or `ospec goal` (controller-backed task graphs) → `ospec verify` → `ospec finalize`.
