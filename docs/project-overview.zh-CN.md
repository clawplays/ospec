# 项目介绍与架构设计

[English](project-overview.md) | **中文**

## Ospec 是什么

**Ospec**（官方 CLI 包 `@clawplays/ospec-cli`，命令 `ospec`）是一套面向 **AI Coding Agents 与多人工程团队** 的规范驱动（Spec-Driven）研发协同框架与可视化工作台。它由深度融合的三层核心能力组成：

1. **四层渐进式仓库活知识库（`L0 必读 → L1 活目录 → L2 按路径切片 → L3 沉睡归档`）**：既支持 `ospec kb init` 1 秒扫描无文档存量代码仓生成 100% 模块绑定基线，也支持 `ospec kb migrate` 从 Claude / Cursor / Copilot / OpenSpec / Spec-Kit / ADR / 2.x 无损迁入；即使增长至 500+ 文档，每次任务也仅按 `#L起-止` 行号注入约 5%~10% Token，并通过 `Docs Obligations` 强制保障代码与文档同步演进。
2. **`Change × Goal` 双轨编排与零拷贝 Worktree 并发引擎**：日常小改动走 `Change` 极速提案闭环；跨模块里程碑走 `Goal`（Spec Markdown 一键编译阶段流水线、`L1 → L2 → L3` 任务树、拓扑并发波次与 CPM 关键路径），在零拷贝共享 `node_modules` 的隔离 `git worktree` 中并发执行。
3. **预打包免编译可视化协同工作台（`dist/workbench-app/`）**：提供 **2D 无限画布 DAG**、高密度锁高分栏看板/阶段折叠树、远端 Git 仓库免克隆浏览、并发文件冲突雷达、彩色行级 Diff 打回升格防呆规则、异构 CLI 独立盲审（`Evaluator`）、`@-handoff` 跨端接力、4 套 `v4.0` 五阶段工程模板与四级 RBAC 团队权限。

---

## 与主流开源方案对比

| 维度 | 纯文档规范工具 | 纯看板 Worktree 工具 | **Ospec 3.0（CLI + 四层活知识库 + Web 工作台）** |
| :--- | :--- | :--- | :--- |
| **大项目知识库扩展性** | 全量 Markdown 易撑爆上下文 | 无结构化知识层与同步约束 | **L0~L3 四层渐进式切片检索（省 90%+ Token）+ `Docs Obligations` 强制同步** |
| **无文档老项目 & 跨工作流迁移** | 需手工从零编写大量模板 | 无知识迁移能力 | **`ospec kb init` 1 秒扫描源码达 100% 覆盖；`ospec kb migrate` 无损迁移 10 类外部工作流** |
| **规范到任务编译与视图** | 静态扁平 `tasks.md` | 需手工逐张建卡 | **Spec 一键编译阶段 + L1-L3 树 + DAG 波次 + 2D 无限画布 + 高密度不刷屏分栏** |
| **执行隔离与磁盘开销** | 无 Worktree 隔离 | 每个 Worktree 重复安装依赖占盘 | **零拷贝软链/Junction 复用 `node_modules`（0 秒准备、0 磁盘膨胀）+ 实时文件冲突雷达** |
| **审查与防呆自进化** | 人工改文档 | 仅查看 Diff | **行级 Diff 打回批注一键升格 `.ospec/rules.md` 永久防呆 + 生成/评估分权独立 `Evaluator`** |
| **云服务器多人协同** | 仅限本地文件 | 常需在服务器填大模型 API Key | **零 API Key ·「谁登录网页就调用谁的电脑」（后台常驻个人桥接 + 重启自动唤醒）+ 四级 RBAC** |
