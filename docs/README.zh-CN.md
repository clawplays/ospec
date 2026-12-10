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
  <img src="https://img.shields.io/badge/workbench-免填%20API%20Key%20本机直连-0F766E?style=flat-square" alt="Local-First Workbench">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-475569?style=flat-square" alt="Cross-Platform">
</p>

<p align="center">
  <a href="../README.md">English</a> |
  <strong>中文</strong> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.ar.md">العربية</a>
</p>

<p align="center">
  <strong>不写废话长文、不用填任何 API Key —— 用可视化画布和看板管好你电脑上的多个 AI 写项目。</strong>
</p>

![Ospec 2D 无限画布任务依赖图](images/01-dag-canvas.png)

<p align="center">
  <a href="legacy-migration.zh-CN.md"><strong>新项目 / 老项目接入 / 知识库迁移</strong></a> |
  <a href="deployment.zh-CN.md"><strong>服务器部署与多人协作</strong></a> |
  <a href="usage.zh-CN.md">CLI 命令手册</a> |
  <a href="installation.zh-CN.md">安装说明</a> |
  <a href="prompt-guide.zh-CN.md">提示词指南</a>
</p>

---

## 一句话讲明白 Ospec 解决什么痛点

平时用 AI 写稍微大一点的项目，最容易卡在 3 件事上：
1. **文档写成天书**：动不动生成一大坨几千行没人看的“AI 腔规范”，自己看着头疼，AI 读几轮就把上下文撑爆了；
2. **任务多了抓瞎**：十几个功能点混在聊天框里，不知道谁先做、谁后做，开两个窗口同时改还经常把代码互相覆盖；
3. **到处要填 API Key**：明明自己电脑上已经登录了 Claude Code、Codex、Gemini 或 Cursor，换个面板又要重新绑卡配密钥。

**Ospec（`@clawplays/ospec-cli`）把这三件事一次性做成了顺手的「Web 工作台 + 命令行」：**
- **免填任何 API Key**：直接调用你电脑上已经装好登录的 `Claude Code`、`Codex`、`Gemini CLI`、`Antigravity`、`Cursor`、`T3 Code`；
- **纯净开箱即用**：内置预打包 Web 工作台（默认全新空白数据库，零内置垃圾演示项目），一行命令启动；
- **支持单兵，也支持团队跨系统协作**：部署到公司服务器后，Windows、macOS、Linux 同事共用一个看板，**谁登录网页，就自动调用谁自己电脑上的 AI 和代码目录**。

---

## 30 秒极速启动（3 行命令）

> 环境要求：CLI 支持 Node.js `>= 18`；启动内置 Web 工作台需 Node.js `>= 22.5`（使用 Node 原生 SQLite，无需装任何数据库）。

```bash
# 1. 全局安装 Ospec（已内置编译好的 Web 前端工作台，无需拉源码编译）
npm install -g @clawplays/ospec-cli

# 2. 一键把协同技能装进本机 Claude / Codex / Gemini / Cursor
ospec skill install --all

# 3. 后台启动可视化工作台（浏览器打开 http://localhost:3456）
ospec server start
```

---

## 看图上手：4 步跑通完整项目开发

### 第 1 步：免填 API Key，自动识别你电脑上的 AI 工具

打开 `http://localhost:3456` 进入 **「连接与设置」**，Ospec 会自动扫描你电脑上已安装的 AI CLI 和全局 Skill 状态，全绿即可直接派单，**全程不需要填任何一个大模型 API Key**。

![免填 API Key 自动识别本机 AI 引擎](images/04-local-cli-connect.png)

---

### 第 2 步：告别几千行废话文档，只保留精简好读的「活知识库」

Ospec 直接读写项目里的 `.ospec/*.md`，不生成空洞模板：
- **核心红线和架构图（L0）** 限制在 150 行以内大白话，人看得懂，AI 每次必读；
- **模块细节（L2）** 按代码目录切片，AI 改哪个文件才按行号抽哪一段（省掉 **90%+ Token**）；
- **老项目完全没写过文档？** 执行一行 `ospec kb init`，1 秒自动扫描代码目录生成基础知识库；以前写过 `CLAUDE.md` / `.cursor/rules` / `openspec` 的，一行 `ospec kb migrate --apply` 无损迁入（原文件保留不动）。

![四层精简项目活知识库](images/03-living-kb.png)

---

### 第 3 步：2D 无限画布排先后顺序 + 四列看板盯实时进度

- **小修小补**点 **「⚡ 轻量 Change」** 直接开干，不走繁琐流程；
- **做新版本或大功能**点 **「🎯 Goal 拆单」**（或导入 Markdown 需求），自动拆成带先后依赖的任务图：
  - 在 **2D 无限画布** 上按住鼠标左键（或 Mac 触控板双指）自由拖拽、滚轮缩放，红线标出关键路径，没有前置冲突的任务可以点 **「并发派发就绪波次」** 让多个 AI 在各自隔离 Git Worktree 里同时写（自动零拷贝共享 `node_modules`，不重复装包）；
  - 切到 **看板视图**，待办、进行中、待评审、已完成四列独立滚动，几百个任务也清清楚楚。

![四列清爽任务看板视图](images/02-kanban-board.png)

---

### 第 4 步：彩色 Diff 审查、一键合入分支 —— 真实成品跑起来

AI 在独立分支写完并跑通单测后自动提交到「待评审」：
- 在网页里直接看**彩色 Git Diff**，哪里不满意点击代码行写一句批注打回返修，还能**一键把这条踩坑教训写进 `.ospec/rules.md`**，下次 AI 绝不再犯；
- 验收通过点 **「一键合并分支」** 合回主分支。下图就是用上面这套流程从 0 拆单、并发编码到验收做出来的 Three.js **《跑跑卡丁车 3D》** 实机运行画面：

![实战成品：用 Ospec 全流程开发的 Three.js 跑跑卡丁车 3D](images/05-kart-rider-demo.png)

---

## 三种项目怎么接入？

> 详细分步教程见：**[新开项目、存量老项目接入与知识库迁移指南](legacy-migration.zh-CN.md)**

### 1. 新开一个项目（从 0 到 1）

```bash
mkdir my-app && cd my-app && git init
ospec init . --name "我的新项目" --industry saas --workbench http://localhost:3456

# 小需求直接建轻量单：
ospec plan change "加上健康检查接口" --affects src/api/health.ts --verify "npm test"

# 大需求把写好的 spec.md 一键拆成任务树与并发波次：
ospec plan spec docs/spec.md && ospec plan waves
```

### 2. 接手老项目（哪怕一行文档都没有）

```bash
cd /path/to/your-old-project
ospec connect http://localhost:3456 --name "核心业务系统" --industry erp

# 1 秒自动扫描技术栈、测试命令与源码目录，生成精简四层知识库：
ospec kb init
```

### 3. 从其他工作流迁移（已有 `CLAUDE.md` / Cursor `.mdc` / `openspec` 等）

```bash
cd /path/to/your-project
ospec kb migrate            # 先只读预览能识别出哪些旧规则（不改任何文件）
ospec kb migrate --apply    # 确认无误后一键无损转换（旧文件 100% 原样保留）
```

---

## 部署到云服务器 & 多人跨系统协作

想让整个团队共用一个线上看板（支持 Windows + macOS + Linux 混用）？服务器**不需要 GPU，也不需要配任何大模型 API Key**：

1. **服务器上两行命令启动工作台**（或直接 `docker compose up -d --build`）：
   ```bash
   npm install -g @clawplays/ospec-cli
   ospec server start --port 3456 --db /var/lib/ospec/workbench.db
   ```
   打开网页 **「连接与设置 → 人员与登录权限」** 开启账号登录锁、添加团队成员账号。

2. **每位成员在自己电脑执行一行配对命令（一次连接，开机自动后台重连）**：
   ```bash
   ospec connect https://ospec.your-company.com --member "<账号>" --password "<密码>"
   ```
   配对后自动启动后台无窗口常驻桥接（支持 Windows / macOS / Linux 开机自启，各自维护本机代码目录，绝不跨系统串路径）。完整 Nginx HTTPS 配置见 **[服务器部署与团队接入指南](deployment.zh-CN.md)**。

---

## 常用命令速查表

| 你想做的事 | 执行命令 |
| :--- | :--- |
| 启动 / 查看 / 停止本地 Web 工作台 | `ospec server start` / `status` / `stop` |
| 连接工作台并绑定当前项目目录 | `ospec connect <工作台地址> [--member <账号>]` |
| 只有 Git 仓库地址，一键克隆并绑定项目 | `ospec clone <git-url> ./目录名` |
| 老项目 1 秒扫描代码生成知识库 | `ospec kb init` |
| 无损迁移 Claude / Cursor / OpenSpec 等旧文档 | `ospec kb migrate --apply` |
| 让 AI 自动认领当前最高优可做任务 | `ospec work next` |
| 检查多人并发是不是改到了同一个文件 | `ospec work radar` |
| 提交代码改动与测试通过证据 | `ospec work done --cmd "npm test" --summary "已完成"` |
| 独立校验红线、文档同步与跨模型盲审 | `ospec work evaluate <任务编号> [--cross]` |
| 查看 / 启停个人电脑后台桥接 | `ospec bridge status` / `start` / `stop` |

---

## 详细文档导航

- **[新开项目、存量项目接入与跨工作流知识库迁移](legacy-migration.zh-CN.md)** · [English Guide](legacy-migration.md)
- **[服务器部署工作台与团队 CLI / Skill 接入指南](deployment.zh-CN.md)** · [Server Deployment (EN)](deployment.md)
- **[CLI 与 23 项 MCP 工具完整手册](usage.zh-CN.md)** · [CLI & MCP Reference (EN)](usage.md)
- [安装与跨平台适配说明](installation.zh-CN.md) · [Skills 安装说明](skills-installation.zh-CN.md) · [提示词实战指南](prompt-guide.zh-CN.md)

## License

本项目采用 [MIT License](../LICENSE) 开源许可。
