# Skills インストールガイド

[English](skills-installation.md) | [中文](skills-installation.zh-CN.md) | **日本語** | [العربية](skills-installation.ar.md)

1つのコマンドで、PC 上の全 AI コーディングクライアントに `ospec-workbench`（および `ospec-change` / `ospec-goal`）グローバル Skill を一括同期できます：

```bash
ospec skill install --all
ospec skill status --all
```

### 対応ターゲット

- **OpenAI Codex**: `~/.codex/skills/ospec-workbench`
- **Claude Code**: `~/.claude/skills/ospec-workbench`
- **Antigravity / Gemini CLI**: `~/.gemini/config/skills/ospec-workbench`
- **Cursor**: `~/.cursor/skills/ospec-workbench`

個別クライアントのみへ同期する場合：

```bash
ospec skill install          # Codex
ospec skill install-claude   # Claude Code
ospec skill install-agy      # Antigravity / Gemini CLI
ospec skill install-cursor   # Cursor
```
