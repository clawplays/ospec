# 使い方ガイド (Ospec 3.0)

[English](usage.md) | [中文](usage.zh-CN.md) | **日本語** | [العربية](usage.ar.md)

最新バージョンのインストール / アップグレード：

```bash
npm install -g @clawplays/ospec-cli@3.0.0
```

---

## 1. Web ワークベンチ & マルチ AI オーケストレーション

```bash
# ローカルワークベンチの常駐管理
ospec server start [--port 3456] [--db <path>]
ospec server status [--json]
ospec server stop

# プロジェクト接続 & チームメンバー個人開発機のペアリング（バックグラウンドブリッジ自動起動）
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "<project>" --industry saas

# 個人ワークステーションブリッジの状態確認・管理
ospec bridge status [--json]
ospec bridge start
ospec bridge stop

# Spec Markdown からの L1->L2->L3 タスクツリー & 並列 Wave 計画
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md
ospec plan waves [--json]

# タスク自動取得（P0>P1>P2）・検証エビデンス提出
ospec work next --client claude-code --json
ospec work submit <runId> --lease <token> --files src/index.ts --note "All tests passed"

# 生きた知識ベース (.ospec/*.md) の検索・書き込み
ospec kb search --q "auth"
ospec kb write architecture --content "# Architecture\n..."
```

---

## 2. リポジトリ単体ワークフロー（`init / change / goal / verify / finalize`）

```bash
ospec init [path]
ospec change <change-name> [path]
ospec goal <goal-name> [path]
ospec verify [changes/active/<change>]
ospec finalize [changes/active/<change>]
```
