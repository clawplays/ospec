# プロジェクト概要 (Ospec 3.0)

[English](project-overview.md) | [中文](project-overview.zh-CN.md) | **日本語** | [العربية](project-overview.ar.md)

**Ospec 3.0** は、リポジトリ内の軽量な仕様プロトコル（`.ospec/*.md`）と、事前バンドル済みの **Ospec Web 協業ワークベンチ** を一体化した、仕様駆動のマルチ AI 開発基盤です。

- **ゼロ API キー & ログインメンバー別開発機ルーティング**: クラウドデプロイ時もサーバーに API キーを持たず、ログインした各メンバー自身の PC のローカル AI CLI（Claude Code / Codex / Gemini CLI / Cursor / T3 Code）を安全に呼び出します。
- **Spec-to-DAG 3階層タスク分解 (`L1 → L2 → L3`) & CPM 波次計画**: 依存グラフから並列実行可能な Wave とクリティカルパスを自動算出します。
- **分離 Git Worktree 実行・Diff レビュー・4段階 RBAC・`v4.0` 5ステージ標準テンプレート・6種類のデスクトップテーマ**を標準搭載しています。
