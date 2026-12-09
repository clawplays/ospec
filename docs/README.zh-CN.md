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
  <img src="https://img.shields.io/badge/workbench-免密钥本机直连-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <strong>中文</strong> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.ar.md">العربية</a>
</p>

**Ospec**（官方 CLI 包 `@clawplays/ospec-cli`，命令 `ospec`）是一套面向**多人研发团队**与**一人公司（OPC 全 AI 编排）**的 **规范驱动（Spec-Driven）AI 研发协同框架与本地优先可视化工作台**。它将仓库内轻量活规范协议（`.ospec/*.md`）与预打包免编译的 **Ospec Web 协同工作台**（`dist/workbench-app/`）深度合一——**无需填写任何大模型 API Key，也无需手配 Token 或 MCP JSON**，直接复用项目电脑本地已安装登录的 AI CLI（**Claude Code、OpenAI Codex、Gemini CLI、Antigravity、Cursor、T3 Code**）。

<p align="center">
  <a href="deployment.zh-CN.md"><strong>服务器部署与团队接入</strong></a> |
  <a href="legacy-migration.zh-CN.md"><strong>旧项目接入与 2.x 升级</strong></a> |
  <a href="installation.zh-CN.md">安装说明</a> |
  <a href="skills-installation.zh-CN.md">Skills 安装说明</a> |
  <a href="usage.zh-CN.md">使用说明</a> |
  <a href="prompt-guide.zh-CN.md">提示词指南</a> |
  <a href="project-overview.zh-CN.md">项目介绍</a>
</p>

---

## 为什么选择 Ospec？

- **零 API Key · 免配直连本机 CLI**：Ospec 不托管任何大模型密钥，不要求复制粘贴假 Token 或手写 MCP JSON。自动探测并调用电脑上已登录的本地 CLI（`claude`、`codex`、`gemini` / `agy`），启动时自动签发本机直连凭据（`~/.ospec/credentials.json`）。
- **Spec-to-DAG 拓扑波次与 `L1 → L2 → L3` 三级拆单引擎**：支持把结构化 Markdown 规范或单次符号键 JSON（`key` / `parentKey` / `dependsOnKeys`）一键编译为阶段流水线、`L1`（主模块）→ `L2`（子系统）→ `L3`（原子可执行坑位）三级任务树、拓扑并发波次（`Wave 1..N`）、CPM 关键路径工期与**手动门禁**。
- **隔离 Git Worktree 沙箱、实时 Diff 审查与一键合入**：每次 AI 派单均在独立 Git Worktree 分支中执行，自动注入含规范切片、上游产物与历史打回意见的 `TaskPacket`；异常退出自动保存快照防丢代码；网页端直接查看实时 SSE 日志、彩色 Git Diff 与测试证据，一键合入主分支并清场（冲突自动回滚）。
- **多人跨电脑一行命令配对 + 人员账号与四级 RBAC 权限**：局域网/内网团队成员仅需一行 `ospec connect http://<团队IP>:3456 --member "<姓名或账号>"` 即可实名接入；工作台内置 **「人员与登录权限」** 中心，支持一键开关团队登录鉴权、设置团队口令与成员独立 `@账号` + `scrypt` 加密个人密码、四级角色权限（`owner / maintainer / member / viewer`）及防锁死保护。
- **正规传统软件工程 `v4.0` 五阶段深度模板库**：内置 **全栈软件工程、企业 ERP/管理系统、移动与小程序、游戏研发管线** 4 套 `v4.0` 标准模板（每套均含 **5 标准工程阶段、15~16 项三级任务树、真实 DAG 依赖、具体交付路径 `fileRefs`、关键手动门禁与 2 份配套工程 SOP**），支持可视化编辑定制与从项目反向提取模板。
- **6 套桌面主题皮肤 + macOS 全栈适配**：提供 **晶透浅色（macOS Light）、暖砂纸感、极光冰川、曜石深色（macOS Dark）、星夜紫晶、松石暗林** 6 套皮肤；自动适配 macOS `⌘K` 快捷键、Safari 毛玻璃顶栏、Homebrew/pnpm/bun `PATH` 自动补全及 `/private/var` Worktree 软链规范化。
- **兼容仓库原生 `ospec change` 与 `ospec goal` 工作流**：不启动网页端时，依然可在任意 Git 仓库使用 `ospec init`、`ospec change`（日常轻量闭环）与 `ospec goal`（多子代理循环与独立审查闭环）。

---

## 安装与全局技能同步

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

一键同步 `ospec-workbench` 等全局技能至本机 Codex、Claude Code、Antigravity (`~/.gemini`) 与 Cursor。验证安装：

```bash
ospec --version
ospec --help
```

---

## 快速开始（一）：Ospec 可视化协同工作台与多 AI 编排

### 1. 一键后台启动 Ospec 工作台（预打包免编译）

```bash
# 直接运行内置预打包产物 dist/workbench-app/server.mjs，无需二次构建
# 默认监听 http://localhost:3456，数据持久化于 ~/.ospec/data/workbench.db（需 Node.js >= 22.5）
ospec server start
ospec server status
```

### 2. 关联项目与多人跨电脑实名配对

```bash
# 单机关联当前业务目录（仅生成无密钥的 .ospec/config.json）：
ospec connect http://localhost:3456 --name "核心业务系统" --industry saas

# 多人跨电脑协同（验证身份并将专属凭据静默写入本机 ~/.ospec/credentials.json）：
ospec connect http://192.168.1.10:3456 --member "linzhiyuan" --password "<个人密码或团队口令>"
```

### 3. `L1 → L2 → L3` 结构化拆单与并发波次规划

使用 `0 / 2 / 4 空格缩进` 编写 Spec Markdown（自动识别 `[P0|P1|P2]`、`[1.5d]`、`[dep:序号]`、`[手动门禁]` 与 `` `文件路径` ``）：

```bash
ospec plan spec docs/spec.md --preview   # 预览阶段、L1-L3 任务树、并发波次与关键路径
ospec plan spec docs/spec.md             # 一键原子创建阶段、三级任务树、DAG 依赖与手动门禁
ospec plan waves                         # 查看拓扑并发波次 (Wave 1..N) 与 CPM 关键路径
```

### 4. 多 AI 并发领单、门禁审批与代码合并

- **在浏览器工作台（`http://localhost:3456`）**：可按单个任务或按就绪波次一键拉起本机 Claude Code / Codex / Gemini CLI 在隔离 Worktree 中并发开发，实时查看日志与彩色 Git Diff，审批手动门禁并一键合入主分支。
- **在任意终端 / IDE AI 会话中**：
  ```bash
  ospec work next --client claude-code --branch feat/task-101
  ospec work packet <taskId>
  ospec work submit <runId> --summary "完成实现与单测验证" --cmd "pnpm test:0:86 passed"
  ```

### 5. 将工作台部署到服务器 & 团队成员安装 CLI / Skill 接入

Ospec 工作台支持直接部署到云服务器或公司内网 Linux 主机（**服务器上无需 GPU，也无需填写任何大模型 API Key**，AI 算力完全复用各成员开发机本地 CLI）：

1. **服务器端两行命令免编译部署（`npm` 直装或 `Docker Compose`）**：
   ```bash
   # 方式 A：Linux 服务器 Node.js (>= 22.5) 两行命令直接后台启动：
   npm install -g @clawplays/ospec-cli
   ospec server start --port 3456 --db /var/lib/ospec/workbench.db

   # 方式 B：使用仓库自带免编译 Dockerfile 一键容器化启动：
   docker compose up -d --build
   ```
   浏览器打开服务器工作台 → **「连接与设置 → 人员与登录权限」**，设置口令并一键开启 **「团队账号登录鉴权」**，添加成员 `@账号` 与四级 RBAC 权限（`owner / maintainer / member / viewer`）。
2. **团队成员电脑端 3 条命令完成 CLI + 全局 Skill 安装与实名接入**：
   ```bash
   npm install -g @clawplays/ospec-cli          # 1. 安装 Ospec CLI
   ospec skill install --all                    # 2. 一键同步全局 Skill 至 Codex/Claude/Antigravity/Cursor
   ospec connect https://ospec.your-company.com --member "<账号或姓名>" --password "<口令>" --name "<项目名>" --industry saas
   ```
   *（可选）* 在项目目录执行 `ospec bridge` 即可免公网 IP 建立反向安全桥接，让云端网页实时浏览本机文件树与彩色 Git Diff。完整 Nginx / Caddy / systemd 生产配置详见 **[服务器部署与团队接入指南](deployment.zh-CN.md)**。

---

## 快速开始（二）：仓库原生 `ospec init` / `change` / `goal` 流程

如果你在纯命令行或单仓模式下使用 Ospec 文档驱动工作流：

### 1. 初始化项目

```bash
ospec init .
# 或仅创建极简 .ospec/*.md 活知识库（零样板污染）：
ospec init . --lean
```

### 2. 创建并推进 Change 或 Goal

```bash
# 日常轻量需求/修复（proposal -> tasks -> 实现 -> verify -> review）：
ospec change fix-login-timeout .

# 复杂多模块工作（design -> plan -> task-graph -> 并行子代理 -> 独立审查）：
ospec goal refactor-payment-pipeline .
```

### 3. 验收通过后归档

```bash
ospec verify changes/active/<change-name>
ospec finalize changes/active/<change-name>
```

---

## 核心文档索引

- [服务器部署工作台与团队 CLI / Skill 接入指南](deployment.zh-CN.md) · [Server Deployment (EN)](deployment.md)
- [安装说明](installation.zh-CN.md) · [Installation (EN)](installation.md)
- [使用说明与 CLI 全命令手册](usage.zh-CN.md) · [Usage (EN)](usage.md)
- [项目介绍与架构对标](project-overview.zh-CN.md) · [Project Overview (EN)](project-overview.md)
- [Skills 全局技能安装说明](skills-installation.zh-CN.md) · [Skills Installation (EN)](skills-installation.md)
- [提示词指南（拆单 / 协同 / Change / Goal）](prompt-guide.zh-CN.md) · [Prompt Guide (EN)](prompt-guide.md)

## 仓库目录结构

```text
dist/                       编译后的 Ospec CLI 运行时与预打包 Web 工作台（dist/workbench-app/）
assets/                     协议模板与多平台全局技能包（ospec-workbench / ospec / ospec-change / ospec-goal）
docs/                       中 / 英 / 日 / 阿多语言官方文档
releases/                   结构化版本发布说明元数据
scripts/                    安装、安全内容扫描与冒烟验证脚本
Dockerfile / docker-compose.yml  免编译生产容器部署配置
```

## License

本项目采用 [MIT License](../LICENSE) 开源许可。
