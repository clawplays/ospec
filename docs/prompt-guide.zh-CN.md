# 提示词指南

给 AI 助手发送 Ospec 指令时只需表达业务意图，已安装的 `ospec-workbench` / `ospec` 技能会自动展开拆单层级、波次依赖与验证闭环规则。

---

## 一、Ospec 协同工作台常用提示词

### 1. 连接工作台并将需求拆解为 `L1 → L2 → L3` 任务树与并发波次

```text
连接本机 Ospec 工作台，把当前需求按阶段流水线拆解为 L1 -> L2 -> L3 三级任务树，配置真实前置依赖与关键手动门禁，并输出并发执行波次。
```

AI 会自动执行：
1. 检查 `ospec server status` 与 `ospec workbench status`（未绑定则执行 `ospec connect`）；
2. 生成结构化 Spec Markdown 或符号键 JSON，划分 2~5 个清晰阶段，`L3` 叶节点细化到单 Git Worktree 一次可开发并自测通过的粒度，附带关联路径 `fileRefs`；
3. 调用 `ospec plan spec` 原子入库并运行 `ospec plan waves` 校验并发波次与关键路径。

### 2. 自动抢单并在独立分支完成开发与提交验收

```text
从 Ospec 抢单池认领下一个最高优先级的待办任务，读取 TaskPacket 规范与前置上下文，完成代码实现与测试验证后提交回写。
```

AI 会自动执行：`ospec work next` → `ospec work packet` → `ospec kb locate` → 编码与运行测试命令 → `ospec work submit`（携带变更文件清单与测试退出码证据）。

### 3. 沉淀踩坑经验至团队知识库

```text
将刚才排查出的架构经验整理成一条 Ospec 知识提案提交审核。
```

### 4. 存量旧项目（或旧版 OSpec 2.x 扁平 `tasks.md`）零侵入接入与拆单迁移

```text
请按 ospec-workbench 扫描当前旧项目的真实目录与架构边界写入 ospec kb（architecture 与 rules），保留历史已完成项与验证证据不动，仅针对本次增量需求（或旧 tasks.md 中未完成的 [ ] 缺口）规划阶段流水线与 L1->L2->L3 短平快原子任务（绑定真实 fileRefs 与校验命令），并输出并发波次。
```

> 完整旧项目四步接入与旧版平滑升级实操详见 **[存量旧项目接入与 OSpec 2.x 平滑升级指南](legacy-migration.zh-CN.md)**。

---

## 二、单仓规范工作流提示词（`init / change / goal`）

### 1. 初始化仓库规范层

```text
使用 /ospec 初始化这个项目。
```

### 2. 推进日常轻量需求或缺陷修复

```text
使用 /ospec-change 为这个需求创建并推进一个 change。
```

### 3. 推进跨模块复杂目标（含独立规划审查与并行子代理）

```text
使用 /ospec-goal 为这个需求创建并推进一个完整 goal，直到测试通过并准备好归档。
```

### 4. 验收通过后归档

```text
使用 /ospec 归档这个已验收通过的 change。
```
