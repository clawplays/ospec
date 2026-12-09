# サーバーデプロイ & チーム接続ガイド

[English](deployment.md) | [中文](deployment.zh-CN.md) | **日本語** | [العربية](deployment.ar.md)

Ospec 3.0 Web ワークベンチ（`dist/workbench-app/`）は依存ゼロの単一バンドル（`server.mjs` + `public/`）として提供されており、**サーバー側に GPU や LLM API キーは一切不要**です。各メンバーは自分の PC を `ospec connect` でペアリングし、ログインしたメンバー自身の開発機上のローカル AI CLI が呼び出されます。

---

## 1. Linux サーバーへのデプロイ（Node.js >= 22.5 または Docker）

```bash
# 方法 A: npm グローバルインストール（コンパイル不要・2行で常駐起動）
npm install -g @clawplays/ospec-cli@3.0.0
ospec server start --port 3456 --db /var/lib/ospec/workbench.db

# 方法 B: Docker Compose
docker compose up -d --build
```

Nginx リバースプロキシを使用する場合は、`/api/events`（SSE）および `/mcp`（Streamable HTTP）で `proxy_buffering off;` を設定してください。起動後、Web UI の **「接続と設定 → メンバーとログイン権限」** から管理者パスワードを設定し、チームログイン認証を有効化します。

---

## 2. チームメンバーの開発機接続（「ログインした人が自分の PC を使う」）

各メンバーは自分の PC（Windows / macOS / Linux）で以下を実行します：

```bash
npm install -g @clawplays/ospec-cli@3.0.0
ospec skill install --all

# アカウント認証 + バックグラウンド個人ワークステーションブリッジの自動常駐起動
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "<project>" --industry saas
```

接続後、Web UI に自分のアカウントでログインすると、自分の PC の AI エンジン（`claude` / `codex` / `gemini` / `ospec`）とローカルディレクトリが自動的にバインドされます。
