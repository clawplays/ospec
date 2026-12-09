# Skills 安装说明

Ospec 提供 4 个托管全局技能，适配主流 AI 编程客户端：

- **`ospec-workbench`**（默认核心协同技能）：面向 Ospec 可视化工作台的本机免密钥直连、阶段流水线设计、`L1 → L2 → L3` 三级拆单、Spec-to-DAG 并发波次规划、原子抢单与防测试占盘规范。
- **`ospec`**：仓库级协议路由、初始化、索引查询与归档门禁。
- **`ospec-change`**：日常需求与缺陷修复的快速单变更闭环（`proposal -> tasks -> 实现 -> verify -> review`）。
- **`ospec-goal`**：面向大型跨模块目标的任务图控制器、子代理派发与独立审查闭环。

---

## 一键全平台安装（推荐）

执行一条命令即可把 `ospec-workbench` 同步安装到本机所有主流 AI 工具目录：

```bash
ospec skill install --all
```

查看全平台安装状态：

```bash
ospec skill status --all
```

在网页工作台 **「连接与设置 → 本机 AI 引擎」** 中点击 **「一键同步本机全局技能」** 也会自动完成上述同步与本机直连凭据写入。

---

## 按客户端单独安装或检查

### 1. Codex (`~/.codex/skills/`)

```bash
ospec skill install-codex ospec-workbench
ospec skill install ospec
ospec skill install ospec-change
ospec skill install ospec-goal
ospec skill status ospec-workbench
```

### 2. Claude Code (`~/.claude/skills/`)

```bash
ospec skill install-claude ospec-workbench
ospec skill install-claude ospec
ospec skill install-claude ospec-change
ospec skill install-claude ospec-goal
ospec skill status-claude ospec-workbench
```

### 3. Antigravity / Gemini CLI (`~/.gemini/config/skills/`)

```bash
ospec skill install-agy ospec-workbench
ospec skill status-agy ospec-workbench
```

### 4. Cursor (`~/.cursor/skills/`)

```bash
ospec skill install-cursor ospec-workbench
ospec skill status-cursor ospec-workbench
```

---

## 推荐触发方式

- **接入 Ospec 工作台拆单与多 AI 协同**：直接告诉 AI「按 `ospec-workbench` 规范将当前需求拆解为阶段与 L1-L3 任务树并规划波次」或「通过 `ospec work next` 认领下一个待办任务并在独立分支完成验证提交」。
- **单仓轻量需求**：使用 `/ospec-change 为这个需求创建并推进一个 change`。
- **单仓复杂目标**：使用 `/ospec-goal 为这个需求创建并推进一个完整 goal`。
