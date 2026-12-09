# 新开项目立项、存量项目接入与跨工作流知识库迁移指南

[English](legacy-migration.md) | **中文**

无论你是**从 0 到 1 新开项目**、接手一个**没有任何知识文档的存量老代码仓**，还是希望把 **Claude Code (`CLAUDE.md`)、Codex (`AGENTS.md`)、Cursor (`.cursor/rules/*.mdc`)、GitHub Copilot、Antigravity (`GEMINI.md`)、Windsurf/Cline、OpenSpec (`openspec/`)、Spec-Kit (`specs/`)、ADR 或旧版 OSpec 1.x/2.x** 的知识库平滑迁入 Ospec 3.0，本指南均提供经过真机实测的标准操作步骤。

---

## 一、新开项目（从 0 到 1 立项）完整标准流程

### 第 1 步：启动本地工作台或连接团队云端工作台

- **单机个人 / 一人公司（OPC）模式**：
  ```bash
  # 启动内置免编译工作台守护进程（默认 http://localhost:3456，需 Node.js >= 22.5）
  ospec server start

  # 新建项目目录并一键初始化四层活知识库 + 绑定工作台
  mkdir my-new-app && cd my-new-app
  git init
  ospec init . --name "新一代业务系统" --industry saas --workbench http://localhost:3456
  ```
- **多人团队云服务器模式（「谁登录网页，就调用谁的电脑」）**：
  ```bash
  mkdir my-new-app && cd my-new-app
  git init
  # 一行命令完成：实名账号配对 + 云端建项（也可在网页选用 v4.0 五阶段行业模板建项后绑定）+ 启动本机常驻桥接
  ospec connect https://ospec.your-team.com --member <你的账号> --password "<你的登录密码>" --name "新一代业务系统" --industry <saas|erp|game|miniapp>
  ospec kb init
  ```
  > 提示：你也可以先在网页端点击 **「+ 新建」**，从 **全栈软件工程 / 企业 ERP / 移动与小程序 / 游戏研发管线** 4 套 `v4.0` 五阶段标准工程模板立项，随后在本地目录执行 `ospec connect` 自动按项目名或 Git Remote 绑定去重。

### 第 2 步：四层渐进式知识库基线自动就绪

`ospec init`（或 `ospec kb init`）会自动生成精简、零空壳的四层渐进式知识架构（严格遵循按需索取，**即使后期增长到 500+ 篇文档，AI 单次也只消耗约 5%~10% Token**）：

| 层级 | 目录与核心文件 | 加载策略 | 作用说明 |
| :--- | :--- | :--- | :--- |
| **L0 必读层** | `.ospec/rules.md`<br>`.ospec/architecture.md`<br>`.ospec/for-ai/routing.md` | **每次必读**（单篇严控 `≤ 150` 行） | 项目专属红线、强制测试构建命令、技术栈与顶层模块地图、双轨流程路由 |
| **L1 活目录层** | `docs/project/feature-catalog.md`<br>`.ospec/index.json` | **先查目录与索引**（严禁全库通读） | 自动生成的一行一功能指针表与章节行号倒排索引（`#L起-止`） |
| **L2 专项按需层** | `.ospec/modules/<module>.md`<br>`.ospec/api.md` · `.ospec/decisions.md`<br>`docs/specs/*.md` | **按修改文件路径 `affects` 精准切片加载** | 声明 YAML `affects: [src/...]` 绑定源码目录；修改对应代码时自动挂载 **`Docs Obligations`（文档同步义务）** |
| **L3 沉睡归档层** | `.ospec/records/*.md`<br>`changes/archive/**` | **默认沉睡 `0 Token`** | 经人工确认结项归档的历史里程碑与验证证据记录，仅在追溯历史根因时按需检索 |

### 第 3 步：按需求体量选择「Change × Goal 双轨工作流」

- **轨道 A —— 轻量 `Change`（日常小需求 / Bug 修复 / 局部优化，`≤ 1 天`）**：
  ```bash
  # 自动生成变更任务 + .ospec/changes/<slug>/proposal.md + 自动识别受影响的 L2 文档同步义务
  ospec plan change "支持登录页通行密钥快捷验证" --affects src/auth/login.ts,src/ui/LoginForm.tsx --verify "npm test"
  ```
- **轨道 B —— 完整 `Goal`（新版本研发 / 跨模块复杂特性）**：
  编写结构化 Spec Markdown（`0 / 2 / 4 空格缩进` 对应 `L1 主模块 / L2 子系统 / L3 单 Worktree 原子任务`，支持 `[P0|P1|P2]`、`[1.5d]`、`[dep:序号]`、`[手动门禁]` 与 `` `文件路径` `` 或 `@files(...)`）：
  ```bash
  ospec plan spec docs/spec-v1.md --preview   # 预览阶段、L1-L3 任务树、DAG 依赖与关键路径
  ospec plan spec docs/spec-v1.md             # 原子创建阶段流水线、三级任务树与手动门禁
  ospec plan waves                            # 检查拓扑并发波次 (Wave 1..N) 与 CPM 关键路径加速比
  ```
  在网页端 **「进度与任务 → DAG 拓扑连线图」** 中，可直接使用 **2D 无限画布**（鼠标左键自由拖拽平移、滚轮无级缩放、`聚焦未完成`、`全屏`）审视全局依赖。

### 第 4 步：零拷贝 Worktree 并发执行、独立验收与归档闭环

1. **多 AI 并发执行**：网页端点击波次一键派发，或在多个 AI 客户端会话执行 `ospec work next` 原子抢单锁单；底层自动创建隔离 `git worktree` 并通过软链/Junction **零拷贝共享主仓 `node_modules` / `.venv`**（0 秒免重装依赖、0 额外磁盘膨胀）；多人并发时可随时运行 `ospec work radar` 检查**实时文件冲突雷达**。
2. **代码同步更新文档 + 独立 `Evaluator` 验收**：
   ```bash
   ospec work done --cmd "npx tsc --noEmit && npm test" --summary "完成实现并同步更新 L2 模块文档"
   ospec work evaluate <任务编号> [--cross]   # 确定性校验红线 + Docs Obligations + 可选异构模型盲审
   ```
3. **行级 Diff 审查与规则自进化**：在网页端审查彩色 Git Diff 时，对具体代码行打回批注并勾选 **「沉淀为防呆规则」**，批注将自动写入 `.ospec/rules.md` 让全体 AI 永久免疫同类错误；通过后**一键合入主干分支**并自动回收临时 Worktree。
4. **阶段结项归档**：里程碑全部验收后执行 `ospec plan archive --track <goal|change> --title "..."`，自动将任务与验证记录沉淀至 L3 `.ospec/records/` 并刷新 L1 索引。

---

## 二、接入现有存量项目 & 「项目没有任何知识库」如何处理？

接手存量老项目时，**无需改动原有源码目录结构，也严禁把过去几年已完成的历史老功能重录进任务面板**。

### 1. 两种零侵入挂接现有项目方式

- **方式 A：本地电脑已有项目代码目录**
  ```bash
  cd /path/to/existing-project
  # 仅生成无密钥的 .ospec/project.json（亦可写 ospec bind ...）
  ospec connect https://ospec.your-team.com --member <账号> --password "<密码>" --name "核心订单中台" --industry erp
  ```
- **方式 B：只有远端 Git 仓库地址（本机尚未拉取代码）**
  - **命令行一键克隆并绑定**（自动识别本机系统/客户端代理）：
    ```bash
    ospec clone https://github.com/your-org/existing-project.git ./existing-project --branch main --industry saas
    ```
  - **网页端免克隆直连预览**：在网页点击 **「+ 新建 → 从远端 Git 仓库获取」** 填入仓库 URL 与分支（私有库可填只读 Token，数据库自动脱敏不回显），**无需克隆即可在线直读远端源码树、四层知识库与切片检索**；需要编码时在网页点击 **「克隆到我的电脑」** 即可通过你的个人桥接拉取到本地开发机并自动绑定。

### 2. 现有项目「完全没有知识库」时的 1 秒初始化方案（`ospec kb init`）

当存量项目里只有业务代码、没有任何规范文档（运行 `ospec kb audit` 显示覆盖率 `0%`）时，直接在项目根目录执行：

```bash
ospec kb init
```
*(或者在网页端进入 **「项目文件与知识库 → ⚡ 扫描源码补齐知识库」** 一键触发)*

`ospec kb init` 会在 1 秒内自动扫描真实代码仓并完成以下 4 件事（默认不覆盖任何已有文档）：
1. **自动探测技术栈与校验命令**：解析 `package.json`（自动识别 `pnpm/yarn/bun/npm` 及 React/Vue/Next/Three.js/Hono/Express/NestJS/Prisma/Vitest/Playwright 等依赖）、`tsconfig.json`、`pyproject.toml`、`go.mod`、`Cargo.toml`、`pom.xml`、Unity/Godot 工程与 `README.md`，生成包含真实校验命令的 **L0** `.ospec/rules.md` 与 `.ospec/architecture.md`。
2. **自动按源码目录生成带 `affects:` 绑定的 L2 模块文档**：扫描 `src/*`、`server/*`、`shared/*`、`app/*`、`packages/*`、`lib/*` 下的全部业务模块与核心导出符号（`export function/class/interface`、`def`、`func`、`pub fn`），自动创建 `.ospec/modules/<模块名>.md` 并写入 `affects: [<代码路径>]`，使 **`ospec kb audit` 代码覆盖率直接从 `0%` 提升至 `100%`**。
3. **自动构建 L1 活目录与倒排索引**：生成 `docs/project/feature-catalog.md` 与 `.ospec/index.json`，并自动同步至工作台检索库。
4. **（推荐可选）让 AI 补充深层业务隐性红线**：骨架生成后，可在任意 AI 客户端发送一句提示词深化业务细节：
   ```text
   我已通过 ospec kb init 生成了本项目的四层知识库骨架。请阅读核心入口代码，把不可破坏的历史接口兼容约定、数据库事务红线与核心状态机约束补充进对应的 .ospec/modules/*.md 与 .ospec/rules.md，然后运行 ospec kb index 刷新索引。
   ```

此后只需针对**本次二期新需求 / 重构专项 / 缺陷修复**使用 `ospec plan change` 或 `ospec plan spec` 拆单推进即可。

---

## 三、其他工作流的知识库如何无损迁移？（`ospec kb migrate`）

如果项目此前已经使用过其他 AI 编程工具或规范工作流，Ospec 内置了**跨工作流无损知识迁移引擎**，支持 **10 类主流工作流**自动转换为 Ospec 四层渐进式活知识库，**100% 保留原文件不删除**，并智能防止长文档撑爆 L0 上下文预算。

### 1. 支持自动识别与迁移的 10 类外部工作流映射表

| 原工作流 / 工具 | 自动识别的源文件 | 迁入 Ospec 3.0 目标层级与智能转换策略 |
| :--- | :--- | :--- |
| **Claude Code** | `CLAUDE.md`、`.claude/CLAUDE.md`<br>`.claude/rules/*.md` (`paths:`) | 根文件前 45 行核心红线提炼入 **L0** `.ospec/rules.md`；超出部分自动下沉至 **L2** `.ospec/modules/claude-guide.md`（防止撑爆 L0 150 行上限）；带 `paths:` 的局部规则自动转为绑定 `affects:` 的 **L2** `.ospec/modules/claude-*.md` |
| **Codex / 通用 Agent** | `AGENTS.md`、`AGENT.md` | 核心指令合入 **L0** `.ospec/rules.md`；长篇细则自动分流至 **L2** `.ospec/modules/agents-guide.md` |
| **Cursor** | `.cursorrules`<br>`.cursor/rules/*.mdc` / `*.md` | 解析 `.mdc` Frontmatter：`alwaysApply: true` 合入 **L0** `.ospec/rules.md`；带 `globs:`（如 `src/ui/**/*.tsx`）自动提取代码前缀转为 **L2** `affects: [src/ui]`（`.ospec/modules/cursor-*.md`） |
| **Antigravity / Gemini** | `GEMINI.md`、`.gemini/GEMINI.md`<br>`.agent/rules/*.md`、`.agents/rules/*.md` | 全局规则合入 **L0** `.ospec/rules.md`；专项规则转为 **L2** `.ospec/modules/agy-*.md` |
| **GitHub Copilot** | `.github/copilot-instructions.md`<br>`.github/instructions/*.instructions.md` | 全局指令合入 **L0** `.ospec/rules.md`；解析 `applyTo: "src/api/**"` 自动转为绑定 `affects: [src/api]` 的 **L2** `.ospec/modules/copilot-*.md` |
| **Windsurf / Cline / Roo** | `.windsurfrules`、`.clinerules`<br>`.windsurf/rules/*.md`、`.roo/rules/*.md` | 根规则合入 **L0** `.ospec/rules.md`；目录级规则转为 **L2** `.ospec/modules/editor-*.md` |
| **OpenSpec** | `openspec/project.md`、`openspec/AGENTS.md`<br>`openspec/specs/<domain>/spec.md`<br>`openspec/changes/archive/<slug>/**` | `project.md` 转为 **L0** `.ospec/architecture.md`；`specs/<domain>/spec.md` 自动匹配仓库同名代码目录绑定 `affects:` 转为 **L2** `.ospec/modules/<domain>.md`；历史归档转入 **L3** `.ospec/records/openspec-<slug>.md`（默认沉睡 0 Token） |
| **GitHub Spec-Kit** | `.specify/memory/constitution.md`<br>`specs/<feature>/spec.md` + `plan.md` | `constitution.md` 合入 **L0** `.ospec/rules.md`；特性 `spec.md` 与 `plan.md` 摘要合并并自动匹配代码路径转为 **L2** `.ospec/modules/spec-<feature>.md` |
| **传统 ADR 决策库** | `docs/adr/*.md`、`doc/adr/*.md`<br>`docs/architecture/decisions/*.md` | 自动提取全部历史 ADR 摘要与来源路径，汇总生成 **L2** `.ospec/decisions.md` |
| **OSpec 1.x / 2.x** | `.ospec/docs/project/*.md`<br>`.ospec/for-ai/*.md`、`changes/archived/**` | 将 2.x 多文件样板浓缩为精简 **L0** `.ospec/architecture.md` 与 `.ospec/rules.md`，原历史证据与 `[x]` 清单原封保留；若有未完成的 `tasks.md` `[ ]` 项可继续按需拆入 3.0 工作台 |

### 2. 三步执行无损迁移（支持 CLI 与网页端一键操作）

```bash
# 第 1 步：只读预览迁移计划（默认 dry-run，列出识别到的工作流、源路径、目标层级与自动推断的 affects，不改任何文件）
ospec kb migrate

# （可选）仅指定迁移某一类来源，如仅迁移 cursor 与 openspec：
ospec kb migrate --source cursor,openspec

# 第 2 步：确认无误后执行无损迁移（自动转换落盘 + 原文件保留 + 自动补齐剩余未覆盖代码模块 + 重建 L1 索引并同步工作台）
ospec kb migrate --apply

# 第 3 步：审计代码模块覆盖率与测试按需切片索取
ospec kb audit
ospec kb locate --file src/ui/Button.tsx
```

> **网页端可视化迁移**：打开项目 **「项目文件与知识库」**，点击右上角 **「🔀 迁移外部工作流」** 即可弹窗预览全部识别到的外部规则映射明细，点击 **「✓ 立即执行无损迁移并同步索引」** 一键完成。

---

## 四、云端服务器多人协同机制：「谁登录网页，就调用谁的电脑」

当工作台部署在云服务器（例如 `https://ospec.your-team.com`）时：
1. **零 API Key、按登录账号严格隔离**：每位成员在自己电脑执行一次 `ospec connect https://ospec.your-team.com --member <账号> --password "<密码>"` 后，凭证持久化保存在本机 `~/.ospec/credentials.json`，并在后台启动常驻**个人开发机桥接守护进程**。
2. **电脑关机重启免重连**：即使开发机重启，只要你在 T3 Code / Claude Code / Codex / Antigravity / Cursor 或终端中运行任意 `ospec` 命令（如 `ospec status`、`ospec work next`），CLI 都会在后台**静默自动唤醒个人桥接重连云端**（也可随时通过 `ospec bridge status | start | stop` 查看管理）。
3. **跨端/跨人无缝接力**：任务做到一半需要换另一台电脑、换另一个 AI 客户端或转交同事时，一行 `ospec work handoff <任务编号> --out .ospec/handoff.md`（或网页端点击导出接力包）即可生成包含已完成进展、未提交分支状态、必读知识切片与文档同步义务的自包含接力单。
