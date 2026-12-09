# 项目介绍

## Ospec 是什么

**Ospec**（官方 CLI 包 `@clawplays/ospec-cli`，命令 `ospec`）是一套面向 **AI Coding Agents 与多人工程团队** 的规范驱动（Spec-Driven）研发协同系统。它由相互衔接的两层组成：

1. **仓库原生规范与活知识层（`.ospec/`）**：把架构约定、关键决策、变更提案与验证证据沉淀在代码仓库内，让不同 AI 助手切换会话也能无缝续接，绝不把核心上下文丢在聊天记录里。
2. **本地优先可视化协同工作台（`dist/workbench-app/`）**：随 CLI 预打包分发，提供项目总览、传统五阶段 SOP 模板库、`L1 → L2 → L3` 任务树与拓扑波次编排、隔离 Git Worktree 本机 CLI 主动派发、实时彩色 Diff 审查、一键合并、人员管理与四级 RBAC 权限管控。

---

## 核心设计原则

1. **零 API Key · 直接调用本机已登录 CLI**：不托管任何大模型密钥，不要求手写 MCP JSON。工作台直接检测并拉起本机 `claude`、`codex`、`gemini` / `agy` 进程，复用开发者已有的本地订阅/登录态。
2. **结构化拆单（`L1 → L2 → L3`）与 DAG 并发波次**：拒绝扁平笼统的大任务，通过 Markdown 缩进或符号键 JSON 一次性构建 `L1`（主模块）→ `L2`（子系统）→ `L3`（单 Worktree 原子可执行叶节点）及前置依赖，自动编排并发波次（Wave）并计算关键路径（CPM）。
3. **关键节点人工把关（手动门禁）**：常规编码与单测由 AI 自动流转；立项范围、数据库/接口契约、支付安全与生产上线等高风险节点通过 **手动门禁** 交由负责人审批解锁下游任务。
4. **多人实名协同与分级权限**：既支持单机零打扰开箱即用，也支持网页端一键开启团队登录鉴权（团队口令 + 个人加密密码 + `owner / maintainer / member / viewer` 四级 RBAC）及跨机一行命令配对。
5. **跨平台与高审美桌面体验**：内置 6 套精致桌面主题皮肤，原生适配 macOS（`⌘K`、毛玻璃顶栏、Homebrew/pnpm/bun `PATH` 自动发现与 `/private/var` 软链规范化）、Windows 与 Linux。

---

## 与主流开源方案对比

| 维度 | Spec Kit / 纯文档流 | Vibe Kanban / 纯看板派单 | **Ospec（CLI + Web 工作台）** |
| :--- | :--- | :--- | :--- |
| **规范到任务编译** | 仅生成静态 Markdown | 需手工逐条建卡片 | **Spec Markdown 一键编译为阶段 + L1-L3 任务树 + DAG 波次 + CPM 关键路径** |
| **执行隔离与代码合入** | 无 Worktree 编排 | 有 Worktree 但缺规范回灌 | **隔离 Git Worktree + TaskPacket 历史打回闭环 + 未提交快照 + 彩色 Diff + 一键合并/冲突回滚** |
| **密钥与接入成本** | 纯本地文件 | 常需配置 API Key 或复杂 MCP | **零 API Key、免配 MCP JSON，跨机一行 `ospec connect --member` 实名配对** |
| **工程模板深度** | 无行业模板 | 空看板 | **内置 4 套 `v4.0` 正规传统软件工程五阶段深度模板（15~16 项三级任务 + 双 SOP）** |
| **团队权限管理** | 依赖 Git 仓库权限 | 多为单人无鉴权 | **内置人员管理、个人加密密码与四级 RBAC（管理员/维护者/协作成员/只读观察）** |

---

## 双模式按需使用

- **可视化多项目 / 多人 / 多 AI 波次协同**：启动 `ospec server start`，通过浏览器 `http://localhost:3456` 与 `ospec connect / plan / work` 全流程驱动。
- **单仓纯命令行规范工作流**：直接使用 `ospec init` → `ospec change`（轻量变更）或 `ospec goal`（多子代理闭环）→ `ospec verify` → `ospec finalize`。
