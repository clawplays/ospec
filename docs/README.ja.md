<h1><a href="https://ospec.ai/" target="_blank" rel="noopener noreferrer">Ospec</a></h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/badge/version-v3.0.0-CB3837?style=for-the-badge&logo=npm&label=ospec" alt="Ospec v3.0.0"></a>
  <a href="https://www.npmjs.com/package/@clawplays/ospec-cli"><img src="https://img.shields.io/npm/dm/%40clawplays%2Fospec-cli?style=for-the-badge&logo=npm&label=downloads&cacheSeconds=300" alt="npm downloads"></a>
  <a href="https://github.com/clawplays/ospec/stargazers"><img src="https://img.shields.io/github/stars/clawplays/ospec?style=for-the-badge&logo=github" alt="GitHub stars"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/github/license/clawplays/ospec?style=for-the-badge&color=green" alt="License"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18%2B%20%2F%2022.5%2B-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/workbench-Local--First%20Zero%20API%20Key-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <a href="README.zh-CN.md">中文</a> |
  <strong>日本語</strong> |
  <a href="README.ar.md">العربية</a>
</p>

**Ospec**（公式 CLI パッケージ `@clawplays/ospec-cli`、コマンド `ospec`）は、**複数人の開発チーム**および**1人スタジオ（OPC・AI オーケストレーション）**向けの **仕様駆動（Spec-Driven）AI 協業フレームワーク & ローカルファースト Web ワークベンチ** です。リポジトリ内の軽量な生きた知識プロトコル（`.ospec/*.md`）と、事前バンドル済み・依存ゼロの **Ospec Web ワークベンチ**（`dist/workbench-app/`）を統合し、**LLM の API キー入力や手動の MCP JSON 設定なし**で、各開発者の PC にログイン済みのローカル AI CLI（**Claude Code、OpenAI Codex、Gemini CLI、Antigravity、Cursor、T3 Code**）をそのまま呼び出して並列実行します。

<p align="center">
  <a href="deployment.ja.md"><strong>サーバーデプロイ & チーム接続</strong></a> |
  <a href="legacy-migration.ja.md"><strong>既存プロジェクト導入 & 2.x 移行</strong></a> |
  <a href="installation.ja.md">インストール</a> |
  <a href="skills-installation.ja.md">Skills 設定</a> |
  <a href="usage.ja.md">使い方</a> |
  <a href="prompt-guide.ja.md">プロンプト集</a> |
  <a href="project-overview.ja.md">概要</a>
</p>

---

## Ospec 3.0 の主な特徴

- **API キー不要・ログインした人の開発機 CLI を直接利用**：サーバーに LLM の API キーを保存する必要はありません。ローカルやクラウドのワークベンチにログインすると、各メンバー自身の PC 上で常駐する個人ワークステーションブリッジ経由で、自分の PC の `claude` / `codex` / `gemini` CLI が安全に呼び出されます。
- **Spec-to-DAG ウェーブエンジン（`L1 → L2 → L3`）**：構造化 Markdown 仕様書や JSON から、ステージパイプライン、3階層タスクツリー（`L1` エピック → `L2` サブシステム → `L3` 原子タスク）、並列実行ウェーブ（`Wave 1..N`）、クリティカルパス（CPM）、**手動ゲート**を一括生成します。
- **分離 Git Worktree 実行 & ワンクリックマージ**：各 AI タスクは独立した `git worktree` ブランチで実行され、Web UI 上でリアルタイムログ、カラー Git Diff、検証エビデンスを確認してワンクリックで安全にマージ（競合時は自動ロールバック）できます。
- **マルチメンバー協業 & 4段階 RBAC 権限管理**：1行の `ospec connect` コマンドでメンバー認証とバックグラウンド個人ブリッジ接続が完了。`@username` + `scrypt` 個人パスワードと4段階ロール（`owner / maintainer / member / viewer`）を内蔵しています。
- **伝統的ソフトウェア工学 `v4.0` 5ステージ標準テンプレート & 6種類のデスクトップテーマ**：フルスタック開発、ERP/業務システム、モバイル/ミニアプリ、ゲーム開発の4種類の `v4.0` 深い WBS テンプレートと、macOS / Windows / Linux に最適化した6つのテーマスキンを搭載しています。

---

## クイックスタート

```bash
# 1. CLI のインストールと全 AI クライアント向けグローバル Skill 同期
npm install -g @clawplays/ospec-cli
ospec skill install --all

# 2. ローカル Web ワークベンチの起動（Node.js >= 22.5、http://localhost:3456）
ospec server start
ospec server status

# 3. クラウド/チームサーバーへの個人 PC ペアリング（バックグラウンドブリッジ自動起動）
ospec connect https://ospec.your-team.com --member <username> --password "<password>" --name "MyProject" --industry saas

# 4. 仕様書から L1->L2->L3 タスクツリーと並列 Wave を生成
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md
ospec plan waves
```

既存プロジェクトへのゼロ侵襲導入や OSpec 2.x からの移行手順については **[既存プロジェクト導入 & 2.x 移行ガイド](legacy-migration.ja.md)** を参照してください。
