# 使用说明

Ospec 支持 **可视化协同工作台命令组（`server / connect / plan / work / kb / bridge / mcp`）** 与 **单仓规范驱动命令组（`init / change / goal / verify / finalize`）**，两套体系可独立使用，也可在同一项目中联动运行。

---

## 一、Ospec 协同工作台与多 AI 编排命令

### 1. 服务管理（`ospec server`）

```bash
ospec server start [--port 3456] [--dir <workbench-path>]   # 后台守护启动 Ospec 工作台
ospec server status [--json]                                # 查看运行状态、PID 与端口
ospec server logs                                           # 查看后台运行日志
ospec server stop                                           # 停止后台服务
```

### 2. 项目关联与多人实名配对（`ospec connect`）

```bash
# 单机一键建项或关联当前目录（生成无密钥的 .ospec/config.json）：
ospec connect http://localhost:3456 --name "<项目名>" --industry <game|saas|erp|miniapp>

# 多人跨电脑一行命令配对（校验身份并自动写入本机 ~/.ospec/credentials.json）：
ospec connect http://<团队IP>:3456 --member "<姓名或账号>" [--password "<口令>"] [--role "<岗位>"] [--dept "<部门>"]

# 查看当前目录与工作台的连通状态及阶段概要：
ospec workbench status [--json]
```

### 3. 阶段流水线、`L1 → L2 → L3` 拆单与波次规划（`ospec plan`）

```bash
# 从结构化 Spec Markdown 一键预览或编译阶段、三级任务树、DAG 依赖与手动门禁（最推荐）：
ospec plan spec docs/spec.md --preview
ospec plan spec docs/spec.md

# 查看当前项目的拓扑并发波次（Wave 1..N）与 CPM 关键路径：
ospec plan waves [--json]

# 从 JSON 文件批量原子建树（支持符号键 key / parentKey / dependsOnKeys）：
ospec plan batch plan.json

# 单条添加阶段或逐级任务：
ospec plan stage "1. 需求与契约设计" --gate "数据库与接口契约冻结门禁"
ospec plan task "核心订单领域模型" --stage <stageId> --priority P0 --days 3
ospec plan task "订单幂等状态机实现" --stage <stageId> --parent <父任务ID或编号> --depends <前置编号> --days 1.5 --files src/order/fsm.ts,tests/fsm.test.ts
ospec plan task "生产支付切流审批" --stage <stageId> --manual-gate --priority P0
```

### 4. 任务抢单、上下文拉取与证据提交（`ospec work`）

```bash
# 按优先级（P0 > P1 > P2）自动认领下一条前置依赖已满足的待办任务：
ospec work next --client claude-code --branch feat/order-fsm --worktree <path>

# 查看任务列表、手动锁单、拉取完整 TaskPacket（含规范切片与历史打回意见）：
ospec work list [--claimable] [--status todo] [--json]
ospec work claim <taskId> --client codex --branch feat/task-102
ospec work packet <taskId> [--json]

# 上报心跳、提交验证证据或上报阻塞风险：
ospec work heartbeat <runId> --pct 60 --note "已完成核心逻辑，正在跑单测"
ospec work submit <runId> --summary "完成幂等状态机与单测" --files src/order/fsm.ts,tests/fsm.test.ts --cmd "pnpm test:0:86 passed"
ospec work blocker <runId> --title "第三方沙箱证书过期" --severity high
```

### 5. 活知识库检索、提案与跨机桥接（`ospec kb / bridge / mcp`）

```bash
# 渐进式按章节精准检索本地 .ospec/*.md 与工作台共享规范（严禁全库倾倒）：
ospec kb locate --q "多租户权限" --file "server/auth.ts"

# 向工作台提交 AI 经验沉淀提案（经人工审核后入库）：
ospec kb propose --title "SQLite WAL 并发写锁规避" --category "架构基线" --file ./note.md

# 跨机器反向桥接（无需公网 IP，让团队工作台远程浏览本机文件树、Git Diff 或可选拉起 Runner）：
ospec bridge [--allow-runner]

# 本地自动重连 MCP Stdio 代理：
ospec mcp
```

### 6. 全局技能一键同步（`ospec skill`）

```bash
ospec skill install --all       # 一键同步至 Codex / Claude Code / Antigravity / Cursor
ospec skill status --all        # 检查全平台安装状态
```

---

## 二、网页端人员管理、登录权限与多皮肤说明

1. **人员与四级 RBAC 权限**：进入网页端 **「连接与设置 → 人员与登录权限」**：
   - **管理员 (`owner`)**：管理成员与个人密码、开关团队登录锁、删除项目及全部门禁审批。
   - **维护者 (`maintainer`)**：新建与维护项目、审批手动门禁、一键合并分支、维护行业模板。
   - **协作成员 (`member`)**：拆单建单、抢单领单、拉起本机 AI 执行、提交代码证据与评论。
   - **只读观察 (`viewer`)**：只读浏览项目总览、任务树、知识库与 Git Diff，禁止任何写入操作。
2. **6 套桌面主题皮肤**：点击左上角调色板图标或按 `⌘K`（macOS）/ `Ctrl+K`（Windows/Linux）唤起命令面板，可在 **晶透浅色、暖砂纸感、极光冰川、曜石深色、星夜紫晶、松石暗林** 之间实时切换。

---

## 三、单仓规范驱动命令（`init / change / goal / verify / finalize`）

在不启用 Web 工作台的纯仓库规范工作流中，常用命令如下：

```bash
ospec init [path] [--lean] [--summary "..."] [--document-language zh-CN]
ospec status [path]
ospec session [path]
ospec change <change-name> [path]
ospec goal <goal-name> [path] [--target codex|claude|gemini]
ospec docs locate --feature <slug> | --affects <path> [--json]
ospec verify [changes/active/<change>]
ospec finalize [changes/active/<change>]
ospec update [path]
```

- **轻量需求（`ospec change`）**：生成 `proposal.md`、`tasks.md`、`state.json`、`verification.md` 与 `review.md`，快速实现后通过 `ospec verify` 与 `ospec finalize` 归档并更新索引。
- **复杂目标（`ospec goal`）**：通过任务图控制器（`design.md` → `implementation-plan.md` → `task-graph.json` → 并发子代理与独立审查）推进闭环，高级控制器参数详见 [loop-engineering.md](loop-engineering.md)。
