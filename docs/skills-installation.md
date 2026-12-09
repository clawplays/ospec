# Skills Installation

Ospec ships 4 managed skills across major AI coding harnesses:

- **`ospec-workbench`** *(default collaboration skill)*: Local zero-API-key Workbench connection, stage pipeline planning, `L1 → L2 → L3` WBS task decomposition, Spec-to-DAG wave compilation, atomic task claiming, and repository hygiene rules.
- **`ospec`**: Repository protocol router, project initialization, knowledge locating, and archive gates.
- **`ospec-change`**: Everyday lightweight single-change workflow (`proposal -> tasks -> implement -> verify -> review`).
- **`ospec-goal`**: Controller-backed multi-task Goal workflow with independent planning/task/final reviews.

---

## One-Command All-Harness Install (Recommended)

Install `ospec-workbench` across Codex, Claude Code, Antigravity (`~/.gemini`), and Cursor at once:

```bash
ospec skill install --all
```

Check installation status across all harnesses:

```bash
ospec skill status --all
```

You can also click **"Sync Global Skills"** inside the Web Workbench under **Connection & Settings → Local AI Engines**.

---

## Per-Harness Commands

### 1. Codex (`~/.codex/skills/`)

```bash
ospec skill install-codex ospec-workbench
ospec skill install ospec
ospec skill install ospec-change
ospec skill install ospec-goal
ospec skill status ospec-workbench
```

### 2. Claude Code (`~/.claude/skills/`)

```bash
ospec skill install-claude ospec-workbench
ospec skill install-claude ospec
ospec skill install-claude ospec-change
ospec skill install-claude ospec-goal
ospec skill status-claude ospec-workbench
```

### 3. Antigravity / Gemini CLI (`~/.gemini/config/skills/`)

```bash
ospec skill install-agy ospec-workbench
ospec skill status-agy ospec-workbench
```

### 4. Cursor (`~/.cursor/skills/`)

```bash
ospec skill install-cursor ospec-workbench
ospec skill status-cursor ospec-workbench
```
