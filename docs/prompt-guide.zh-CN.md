# 提示词指南（新开项目 / 存量接入 / 跨工作流迁移 / 拆单执行）

[English](prompt-guide.md) | **中文**

给 AI 助手（Claude Code / Codex / Antigravity / Gemini CLI / Cursor / T3 Code）发送指令时只需直接表达业务意图，已安装的 `ospec-workbench` / `ospec` 全局技能会自动展开四层知识检索、三级拆单、隔离并发与验证闭环。

---

## 一、新开项目（从 0 到 1 立项）提示词

```text
我们要新开一个【填写项目名称与类型，例如：Three.js 3D 竞速游戏 / 多租户 SaaS 平台】。请用 ospec 初始化四层活知识库并绑定工作台，将首期目标编写为结构化 Spec Markdown，按阶段流水线编译为 L1 -> L2 -> L3 三级任务树（配置真实 fileRefs 与关键手动门禁），并运行 ospec plan waves 输出并发波次。
```

AI 会自动执行：`ospec init` / `ospec connect` → `ospec kb init` → 编写 `docs/spec.md` → `ospec plan spec docs/spec.md` → `ospec plan waves`。

---

## 二、存量项目（没有任何知识库）一键接入提示词

```text
这是一个没有任何知识文档的存量项目。请先执行 ospec connect 关联工作台，再运行 ospec kb init 自动扫描技术栈、测试命令与源码模块生成四层知识库骨架；接着阅读核心入口代码，把不可破坏的历史接口兼容约定与业务红线补充到 .ospec/rules.md 和 .ospec/modules/*.md 并执行 ospec kb index。不要录入历史已完成的老功能，只针对我们接下来的【填写本次新需求/重构目标】拆解 L1->L2->L3 增量任务。
```

---

## 三、从其他工作流（Claude / Cursor / OpenSpec / Spec-Kit / ADR / 2.x）迁移知识库提示词

```text
请在这个项目运行 ospec kb migrate 预览现有的外部工作流规则与规范文件，确认无误后执行 ospec kb migrate --apply 无损迁移至 Ospec 四层活知识库（保留原文件不删），随后运行 ospec kb audit 确认代码模块覆盖率达到 100%。
```

---

## 四、日常开发双轨（轻量 Change vs 多波次 Goal）与跨端接力提示词

### 1. 轻量 `Change`（单点修复 / 小特性闭环）

```text
用 ospec plan change 为【填写小需求或 Bug】建单并标注受影响文件，按需检索命中知识切片完成编码与测试，履行 Docs Obligations 更新对应 L2 模块文档，执行 ospec work done 与 ospec work evaluate 独立验收，通过后归档。
```

### 2. 自动抢单、冲突雷达检查与提交验收

```text
先运行 ospec work radar 检查并发文件冲突，再从 Ospec 抢单池认领下一个最高优先级待办任务（ospec work next），按 TaskPacket 与 ospec kb locate 切片完成实现和测试验证，同步更新触发的模块文档后执行 ospec work done 提交证据。
```

### 3. 异构模型独立盲审与跨客户端无缝接力（`@-handoff`）

```text
对任务 <任务编号> 执行 ospec work evaluate --cross 进行异构 CLI 独立盲审；若需切换客户端继续处理，请导出 ospec work handoff <任务编号> --out .ospec/handoff.md。
```
