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

**Ospec**（官方 CLI 包 `@clawplays/ospec-cli`，命令 `ospec`）是一套面向**多人研发团队**与**一人公司（OPC 全 AI 编排）**的 **规范驱动（Spec-Driven）AI 研发协同框架与本地优先可视化工作台**。它将**四层渐进式活知识库（`L0 ~ L3`）**、**`Change × Goal` 双轨工作流**与预打包免编译的 **Ospec Web 协同工作台**（`dist/workbench-app/`）深度合一——**无需填写任何大模型 API Key，也无需手配 Token 或 MCP JSON**，直接复用项目电脑本地已安装登录的 AI CLI（**Claude Code、OpenAI Codex、Gemini CLI、Antigravity、Cursor、T3 Code**）。

<p align="center">
  <a href="legacy-migration.zh-CN.md"><strong>新开项目 / 存量无知识库接入 / 跨工作流迁移</strong></a> |
  <a href="deployment.zh-CN.md"><strong>服务器部署与团队接入</strong></a> |
  <a href="usage.zh-CN.md">使用说明与 CLI 手册</a> |
  <a href="installation.zh-CN.md">安装说明</a> |
  <a href="skills-installation.zh-CN.md">Skills 安装说明</a> |
  <a href="prompt-guide.zh-CN.md">提示词指南</a> |
  <a href="project-overview.zh-CN.md">项目介绍</a>
</p>

---

## 核心特性（Ospec 3.0）

- **零 API Key ·「谁登录网页，就调用谁的电脑」**：Ospec 绝不索要任何大模型 API Key。单机开箱即用；部署到云服务器时，每位成员一行 `ospec connect` 自动拉起**个人开发机常驻桥接守护进程**（电脑重启后执行任意 `ospec` 命令静默自动唤醒重连），按登录账号严格路由到成员自己的电脑与本地 AI CLI。
- **四层渐进式活知识库（`L0 必读 → L1 活目录 → L2 按路径切片 → L3 沉睡归档`）**：
  - 彻底解决大项目几百篇文档撑爆上下文问题：AI 仅加载 `≤ 150` 行的 **L0 红线/架构基线** + 通过 **L1 活目录** 按 `#L起-止` 行号精准命中的 **L2 章节切片**（实测节省 **90%+ Token**），历史结项沉入 **L3** 默认 `0 Token`。
  - 修改绑定了 `affects:` 的源码时自动触发 **`Docs Obligations`（文档同步义务）**，未更新对应模块活规范将被独立验收器拦截。
  - **无知识库存量项目 1 秒破局（`ospec kb init`）**：自动识别技术栈、测试命令与源码分区，一键把代码文档覆盖率从 `0%` 拉升至 `100%`。
  - **10 类外部工作流无损迁移（`ospec kb migrate`）**：一键无损识别并迁移 **Claude Code (`CLAUDE.md`)、Codex (`AGENTS.md`)、Cursor (`.mdc`)、GitHub Copilot、Antigravity (`GEMINI.md`)、Windsurf/Cline、OpenSpec (`openspec/`)、Spec-Kit (`specs/`)、ADR 与 OSpec 2.x** 知识库（原文件 100% 保留）。
- **2D 无限画布 DAG + `Change × Goal` 双轨编排 + 大规模任务限高视口**：
  - 小改动走 `ospec plan change` 极速闭环；大目标走 `ospec plan spec` 一键编译阶段流水线、`L1 → L2 → L3` 三级任务树、拓扑并发波次（`Wave 1..N`）、CPM 关键路径与手动门禁。
  - 内置 **2D 无限画布 DAG**（鼠标左键拖拽平移、滚轮缩放、`聚焦未完成`、`全屏`）及全站分栏独立滚动、阶段自动折叠与分页设计，百项任务亦无需整页无限下拉。
- **零拷贝隔离 Worktree、文件冲突雷达、行级 Diff 规则自进化与独立验收**：
  - 隔离 `git worktree` 自动通过软链/Junction **零拷贝共享主仓 `node_modules` / `.venv`**（0 秒免重装、0 磁盘膨胀）；`ospec work radar` 实时预警多人并发改同一文件。
  - 彩色 Git Diff 支持**行级打回批注并一键升格为 `.ospec/rules.md` 防呆规则**；内置生成与评估分权的独立 **`ospec work evaluate [--cross]`** 盲审与 **`ospec work handoff`** 跨客户端接力单。
- **远端 Git 仓库免克隆直读 + 一键拉取纳管**：支持只填 Git 仓库 URL 在线免克隆浏览源码树与四层知识库，或通过 `ospec clone` / 网页端一键克隆到个人电脑并自动绑定。
- **4 套 `v4.0` 五阶段工程模板 + 四级 RBAC 权限 + 6 套 macOS/桌面主题皮肤**：内置全栈软件、企业 ERP、移动小程序、游戏研发 4 套深度模板，账号口令与 `owner / maintainer / member / viewer` 权限管控，以及 6 套亮暗主题皮肤。

---

## 安装与全局技能同步

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

验证安装与全平台 Skill 同步状态（Codex / Claude Code / Antigravity / Cursor）：

```bash
ospec --version
ospec skill status --all
```

---

## 三大常见场景快速上手

> 完整分步实操请阅读：**[新开项目立项、存量项目接入与跨工作流知识库迁移指南](legacy-migration.zh-CN.md)**

### 场景 1：新开项目（从 0 到 1 立项）

```bash
# 1. 单机启动工作台（若连接团队云服务器则跳过此步）
ospec server start

# 2. 初始化工程、四层活知识库并绑定工作台
mkdir my-app && cd my-app && git init
ospec init . --name "新一代SaaS平台" --industry saas --workbench http://localhost:3456

# 3. 双轨推进：轻量需求用 change，大版本用 spec 编译三级任务树与并发波次
ospec plan change "实现健康检查接口" --affects src/api/health.ts --verify "npm test"
# 或：
ospec plan spec docs/spec.md && ospec plan waves
```

### 场景 2：接入现有存量项目（即使完全没有知识库）

```bash
# 方式 A：本地已有代码目录（仅生成无密钥的 .ospec/project.json）
cd /path/to/existing-repo
ospec connect https://ospec.your-company.com --member "<账号>" --password "<口令>" --name "核心订单系统" --industry erp

# 方式 B：只有远端 Git 地址，一键克隆（自动识别本机代理）并绑定工作台
ospec clone https://github.com/your-org/existing-repo.git ./existing-repo --branch main --industry erp

# ★ 若存量项目完全没有知识库：1 秒自动扫描技术栈、测试命令与源码模块，生成 L0+L2+L1（覆盖率直达 100%）
ospec kb init
ospec kb audit
```

### 场景 3：从其他 AI 工作流无损迁移知识库（Claude / Cursor / OpenSpec / Spec-Kit / ADR / 2.x）

```bash
cd /path/to/existing-repo
ospec kb migrate            # 1. 只读预览检测到的外部工作流文件与 L0/L2/L3 映射关系（不改任何文件）
ospec kb migrate --apply    # 2. 一键无损转换落盘（原文件 100% 保留，自动补齐未覆盖模块并生成 L1 索引）
ospec kb locate --file src/core/engine.ts
```

---

## 日常多 AI 领单、验收与归档命令速查

```bash
ospec work next --client claude-code              # 按优先级 (P0>P1>P2) 自动认领就绪任务并锁单
ospec work radar                                  # 检查多人/多波次并发修改同一文件冲突雷达
ospec work heartbeat --pct 60 --note "完成核心实现" # 续租并上报进度（自动读取当前项目活跃租约）
ospec work done --cmd "npm test" --summary "通过"  # 提交变更文件清单与测试通过证据
ospec work evaluate <任务编号> [--cross]           # 独立验收（红线 + 文档同步义务 + 可选异构 CLI 盲审）
ospec work handoff <任务编号> --out handoff.md     # 导出跨客户端 / 跨成员无缝接力单 (@-handoff)
ospec plan archive --track goal --title "v1.0 结项"# 确认归档至 L3 .ospec/records/ 并刷新 L1 活目录
```

---

## 将工作台部署到服务器 & 团队成员接入

1. **服务器端两行命令免编译启动（无需 GPU、无需填写任何大模型 API Key）**：
   ```bash
   npm install -g @clawplays/ospec-cli
   ospec server start --port 3456 --db /var/lib/ospec/workbench.db
   # 或使用仓库自带免编译容器：docker compose up -d --build
   ```
2. **团队成员电脑端一行命令实名配对（自动后台常驻个人开发机桥接）**：
   ```bash
   npm install -g @clawplays/ospec-cli && ospec skill install --all
   ospec connect https://ospec.your-company.com --member "<账号>" --password "<口令>" --host-only
   ```
   完整 Nginx / Caddy / systemd 生产部署配置详见 **[服务器部署工作台与团队 CLI / Skill 接入指南](deployment.zh-CN.md)**。

---

## 核心文档索引

- **[新开项目立项、存量项目接入与跨工作流知识库迁移指南](legacy-migration.zh-CN.md)** · [English Onboarding & Migration](legacy-migration.md)
- **[服务器部署工作台与团队 CLI / Skill 接入指南](deployment.zh-CN.md)** · [Server Deployment (EN)](deployment.md)
- **[使用说明与 CLI / MCP 全命令手册](usage.zh-CN.md)** · [Usage & CLI Reference (EN)](usage.md)
- [安装说明](installation.zh-CN.md) · [Installation (EN)](installation.md)
- [Skills 全局技能安装说明](skills-installation.zh-CN.md) · [Skills Installation (EN)](skills-installation.md)
- [提示词指南（新旧项目 / 拆单 / 双轨 / 盲审）](prompt-guide.zh-CN.md) · [Prompt Guide (EN)](prompt-guide.md)
- [项目介绍与架构对标](project-overview.zh-CN.md) · [Project Overview (EN)](project-overview.md)

## License

本项目采用 [MIT License](../LICENSE) 开源许可。
