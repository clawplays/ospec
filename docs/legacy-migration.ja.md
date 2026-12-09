# 既存プロジェクト導入 & OSpec 2.x 移行ガイド

[English](legacy-migration.md) | [中文](legacy-migration.zh-CN.md) | **日本語** | [العربية](legacy-migration.ar.md)

既存のコードベースや旧 OSpec 1.x / 2.x（フラットな `tasks.md`）で運用中のプロジェクトを、既存ファイルや検証エビデンスを一切壊さずに Ospec 3.0 ワークベンチへ移行する手順です。

---

## 1. 既存（ブラウンフィールド）プロジェクトの4ステップ導入

1. **リポジトリを接続（秘密情報を含まない `.ospec/project.json` のみ作成）**：
   ```bash
   cd /path/to/legacy-repo
   ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "CoreSystem" --industry saas
   ```
2. **既存アーキテクチャ境界を生きた知識ベース（`.ospec/*.md`）に抽出**：
   AI クライアントに以下を送信します：
   ```text
   ospec-workbench を使って既存リポジトリのディレクトリ構造、モジュール境界、DB/API 規約、テスト実行コマンドを走査し、ospec kb write で architecture と rules を記録してください。
   ```
3. **今後の増分機能・リファクタリングのみを `L1 → L2 → L3` に分解**（過去の完了済み機能は転記しない）。
4. **分離 `git worktree` で並列実行し、高リスク箇所は手動ゲートで承認**。

---

## 2. 旧 OSpec 1.x / 2.x（長大な `tasks.md`）からの無損失アップグレード

既存の `.ospec/docs/project/*`、完了済みの `[x]` 項目、検証エビデンスをすべて保持したまま、未完了の `[ ]` のみを 5〜15 分で完結する `L3` 原子タスクと並列 Wave に再編成します（30分超の長大チャットによるタイムアウトやコンテキスト圧縮によるルール忘却を解消します）。
