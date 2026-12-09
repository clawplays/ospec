# 使用说明与 CLI / MCP 全命令手册

[English](usage.md) | **中文**

Ospec 3.0 提供 **可视化协同工作台命令组（`init / connect / bind / clone / server / bridge / plan / work / kb / mcp / skill / status`）**，并与 **单仓经典规范命令组（`change / goal / verify / finalize`）** 完全兼容。以下所有命令与参数均经过真实多模块项目端到端实测校验。

---

## 一、项目初始化、挂接与克隆命令

### 1. 新项目初始化（`ospec init`）

```bash
# 初始化 Ospec 3.0 四层活知识库（.ospec/project.json + L0 rules/architecture/routing + L2 模块扫描 + L1 活目录索引）
ospec init [dir] [--name "<项目名>"] [--industry <game|saas|erp|miniapp>] [--summary "<目标简述>"] [--workbench <url>]

# 如需初始化旧版 2.x 完整协议壳（.skillrc + changes/active + SKILL.index.json）：
ospec init [dir] --legacy
```

### 2. 连接工作台、多人实名配对与绑定存量项目（`ospec connect` / `ospec bind`）

```bash
# 单机关联当前目录（自动去重匹配已有 Git Remote 或本地目录，生成无密钥 .ospec/project.json）：
ospec connect http://localhost:3456 --name "<项目名>" --industry <game|saas|erp|miniapp>

# 别名：接入已有项目时也可直接写 ospec bind
ospec bind https://ospec.your-team.com --name "<项目名>"

# 多人云服务器：仅将当前开发机绑定到你的账号并启动后台个人常驻桥接（不在当前目录建项目）：
ospec connect https://ospec.your-team.com --member "<账号或姓名>" --password "<密码>" --host-only

# 多人云服务器：在项目 Git 目录一次性完成「账号配对 + 项目绑定 + 后台个人桥接启动」：
ospec connect https://ospec.your-team.com --member "<账号>" --password "<密码>" --name "<项目名>" --industry saas
```

### 3. 远端 Git 仓库一键克隆并关联工作台（`ospec clone`）

```bash
# 自动识别本机 Git / 系统代理克隆仓库，完成后自动关联工作台并写入 .ospec/project.json：
ospec clone <git-repo-url> [target-dir] [--branch <分支名>] [--name "<项目名>"] [--industry <game|saas|erp|miniapp>]
```

### 4. 查看项目、四层知识库覆盖率与冲突雷达总览（`ospec status`）

```bash
ospec status [dir] [--json]
```

---

## 二、工作台服务与个人开发机桥接（`ospec server` / `ospec bridge`）

```bash
# 独立常驻后台守护进程管理（基于预打包 dist/workbench-app/server.mjs，需 Node.js >= 22.5）：
ospec server start [--port 3456] [--db <sqlite-path>]
ospec server status [--port 3456] [--json]
ospec server logs [--lines 40]
ospec server stop [--port 3456]

# 个人开发机跨网反向桥接守护进程（连接远端工作台后任意 ospec 命令会自动静默唤醒，亦支持手动控制）：
ospec bridge start [--url <ospec-url>] [--allow-runner | --read-only]
ospec bridge status [--json]
ospec bridge stop
```

---

## 三、四层渐进式知识库与跨工作流迁移（`ospec kb`）

```bash
# 1. 无知识库存量项目 / 新项目一键扫描初始化（自动探测技术栈、测试命令与源码模块，覆盖率直达 100%）：
ospec kb init [--force] [--no-scan] [--path <dir>] [--json]

# 2. 跨工作流知识库无损迁移（支持 CLAUDE.md / AGENTS.md / Cursor .mdc / GEMINI.md / Copilot / Windsurf / OpenSpec / Spec-Kit / ADR / OSpec 2.x）：
ospec kb migrate                                    # 默认 dry-run 预览迁移映射明细，不写任何文件
ospec kb migrate --apply [--source cursor,openspec] # 执行无损转换落盘（原文件 100% 保留）+ 重建 L1 索引

# 3. 查看 L0/L1/L2/L3 分层列表与 Token 预算、审计覆盖率、重建 L1 活目录索引：
ospec kb list [--json]
ospec kb audit [--json]                             # 检查代码模块覆盖率 (%) 与 L0 ≤150 行预算健康度
ospec kb index [--json]                             # 重建 docs/project/feature-catalog.md 与 .ospec/index.json 并同步工作台

# 4. 按修改文件路径 / 功能标识 / 关键词渐进式索取章节行段 (#L起-止) 与文档同步义务：
ospec kb locate --file src/core/physics.ts [--limit 5] [--json]
ospec kb locate --q "幂等状态机" [--include-archives]

# 5. 单篇活文档读写与向全局共享知识库提案：
ospec kb read <rules|architecture|decisions|modules/xxx>
ospec kb write <name-or-path> (--content "..." | --file <md>)
ospec kb promote [name] --title "<提案标题>" [--file <md>] [--category "<分类>"]   # 别名: ospec kb propose
```

---

## 四、`Change × Goal` 双轨规划、`L1 → L2 → L3` 拆单与归档（`ospec plan`）

```bash
# 1. 轻量 Change（自动创建变更单 + .ospec/changes/<slug>/proposal.md + 挂载受影响的 L2 文档同步义务）：
ospec plan change "<变更标题>" [--affects src/a.ts,src/b.ts] [--verify "npm test"] [--priority P0|P1|P2] [--json]

# 2. 完整 Goal：从结构化 Spec Markdown 编译阶段、L1-L3 任务树、DAG 依赖与手动门禁（支持 `fileRefs` 与 @files(...)）：
ospec plan spec docs/spec.md --preview              # 预览阶段、任务树、并发波次与关键路径
ospec plan spec docs/spec.md                        # 一键原子创建入库
ospec plan waves [--json]                           # 查看拓扑并发波次 (Wave 1..N) 与 CPM 关键路径

# 3. 从符号键 JSON 批量原子建树（key / parentKey / dependsOnKeys）：
ospec plan batch plan-tree.json [--json]

# 4. 单条创建阶段、补充任务或更新交付产物（位置参数与 --name/--title 均支持）：
ospec plan stage "1. 架构与接口契约" --gate "契约冻结门禁" [--status active|pending]
ospec plan task "订单幂等状态机实现" --stage <stageId> [--level 1|2|3] [--parent <父ID>] [--depends <前置ID>] [--days 1.5] [--priority P0] [--files src/order/fsm.ts] [--manual-gate]
ospec plan artifacts <任务编号或ID> --files src/order/fsm.ts,tests/fsm.test.ts [--status in_review] [--summary "..."]

# 5. 阶段或变更验收后确认归档至 L3 休眠记录库（.ospec/records/*.md）并自动刷新 L1 活目录：
ospec plan archive [--track goal|change] [--title "<里程碑标题>"] [--summary "<结项总结>"] [--json]
```

---

## 五、任务抢单、冲突雷达、独立验收与跨端接力（`ospec work`）

> 提示：`ospec work claim` 与 `ospec work next` 会将当前项目活跃租约缓存在本机 `~/.ospec/active-runs.json`（不污染 Git 仓库），后续执行 `heartbeat / done / release / block` 时**可省略 `<runId>` 与 `--lease`**！

```bash
# 1. 查看待办池、自动按 P0>P1>P2 抢单或指定任务锁单、拉取脱敏自包含 TaskPacket：
ospec work list [--claimable] [--status todo] [--json]
ospec work next [--client claude-code] [--branch feat/task-01] [--json]
ospec work claim <任务编号或ID> [--client codex] [--json]
ospec work packet <任务编号或ID> [--json]

# 2. 多人/多波次并发文件冲突雷达：
ospec work radar [--json]

# 3. 续租心跳、主动释放回池、上报阻塞风险或提交完成证据（自动识别 git status 变更文件）：
ospec work heartbeat [--pct 60] [--note "核心逻辑完成，正在跑单测"]
ospec work release [--reason "切换其他高优任务，释放回抢单池"]
ospec work block --reason "缺少第三方沙箱测试证书" [--severity high|medium|low]
ospec work done [--cmd "npx tsc --noEmit && npm test"] [--files a.ts,b.ts] [--summary "单测与 L2 文档均已同步"]

# 4. 生成与评估分权的独立验收（校验红线 + 仓库洁净度 + Docs Obligations + 可选异构 CLI 盲审）：
ospec work evaluate <任务编号或ID> [--cross] [--runner claude|codex|agy] [--json]

# 5. 导出跨 AI 客户端 / 跨成员无缝接力单（@-handoff）：
ospec work handoff <任务编号或ID> [--out .ospec/handoff.md] [--json]
```

---

## 六、零配置混合 MCP 代理（`ospec mcp` · 内置 23 项工具）

在任意支持 MCP 的客户端配置 `{"command": "ospec", "args": ["mcp"]}` 即可免 Token 使用全部 **23 项混合 MCP 工具**：
- **本地直通工具（7 项）**：`ospec_status`、`ospec_connect`、`ospec_kb_list`、`ospec_kb_read`、`ospec_kb_write`、`ospec_kb_locate`、`ospec_usage_sync`。
- **工作台协同工具（16 项）**：`project_list`、`project_brief`、`project_bind_or_create`、`stage_create`、`task_create_plan`、`task_list`、`task_claim`、`task_claim_next`、`task_get_packet`、`task_heartbeat`、`task_submit`、`task_release`、`task_report_blocker`、`knowledge_search`、`knowledge_locate`、`knowledge_get`、`doc_propose`。

---

## 七、全局技能同步（`ospec skill`）与网页端高效视图

```bash
ospec skill install --all       # 一键同步 ospec / ospec-change / ospec-goal / ospec-workbench 至 Codex、Claude Code、Antigravity、Cursor
ospec skill status --all        # 只读检查四大平台共 16 项全局技能同步状态
```

### 网页端高密度项目操作技巧
- **2D 无限画布 DAG**：在「进度与任务 → DAG 拓扑连线图」中按住鼠标左键任意拖拽平移、滚轮以光标为中心无级缩放，支持 **`聚焦未完成`** 与 **`全屏 (Esc)`**。
- **百项任务零下拉刷屏**：顶栏支持一键 **`隐藏已完成`** 与 **`紧凑密度`**；看板四列锁高独立滚动（已完成列默认仅展开最近 8 项）；派单树按阶段自动折叠 `100% 已完成` 历史阶段；门禁列表支持 **`仅待审批`** 与历史门禁单行懒加载。
- **零拷贝 Worktree 定制**：可在仓库添加 `.ospec/worktree.json` 自定义 `{"sharedDirs": ["node_modules", ".venv"], "copyFiles": [".env"], "setupCommand": ""}`。
