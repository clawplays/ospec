---
name: ospec-workbench
description: "Ospec 通用研发协同与任务拆单技能（适配 Antigravity / Codex / Claude Code / Gemini CLI / Cursor / T3 Code）：本机免密钥直连、阶段流水线规划、L1→L2→L3 逐级拆单与 DAG 波次并发编排、开放抢单池与手动门禁、防测试占盘红线。"
---

# Ospec 研发协同与任务拆单规范（`ospec-workbench`）

> **定位与零配置原则**：Ospec 直接调用本机已安装登录的 AI CLI（Claude Code / Codex / Gemini CLI），**无需填写任何大模型 API Key，也无需手配 Token / 复制 MCP JSON**；本机启动 Ospec 后自动完成本地直连凭据写入（`~/.ospec/credentials.json`）。业务项目仅按需维护 `.ospec/project.json` 与极简 `.ospec/*.md` 活知识库，**禁止拷贝 `for-ai/`、`.skillrc`、`tools/` 或空壳模板**。

---

## 1. 启动、多人跨机配对与关联项目（第一步）
1. 检查 Ospec 服务与当前目录绑定状态：
   ```bash
   ospec server status --json
   ospec workbench status --json
   ```
2. **单机本地开发**：若本机 Ospec 未启动，执行 `ospec server start`（默认 `http://localhost:3456` 常驻守护，自动为本机签发免密钥直连凭据）。
3. **多人跨电脑 / 云服务器协同开发（「谁登录网页，就调用谁的电脑」· 用到 Ospec 即自动唤醒重连）**：连接团队服务器（公网 HTTPS 域名 / 局域网 IP / Tailscale），自动绑定成员身份、持久化写入 `~/.ospec/credentials.json`，并自动在当前成员电脑后台拉起个人开发机常驻桥接守护进程；**即使电脑关机重启，下次在 T3 Code / Claude Code / Codex / Gemini / Cursor 中继续对话并运行任意 `ospec` 命令（如第一步 `ospec workbench status` 或 `ospec status`）时，CLI 也会在后台静默自动唤醒桥接重连，无需重新配对**（`ospec bridge status|start|stop` 可随时查看管理）：
   ```bash
   # 仅将当前个人电脑绑定到你的云端账号（无需先进具体项目目录）：
   ospec connect https://<团队域名或IP> --member "<你的姓名或登录账号>" --password "<个人密码或团队口令>" --host-only
   # 在具体项目目录完成成员配对 + 项目绑定 + 自动启动后台个人开发机桥接：
   ospec connect https://<团队域名或IP> --member "<你的姓名或登录账号>" --password "<个人密码或团队口令>" --name "<项目名>" --industry <game|saas|erp|miniapp>
   ```
4. 若当前业务目录尚未关联项目，一键建项/绑定（自动写入无密钥的 `.ospec/project.json`）：
   ```bash
   ospec connect http://localhost:3456 --name "<项目名>" --industry <game|saas|erp|miniapp>
   ```

---

## 2. 阶段流水线与 `L1 → L2 → L3` 任务拆单规范（核心必读）

收到需求、策划案或研发目标时，**严禁只建 1~2 条扁平 L1 大任务应付**，也**严禁建出 `0/0` 无任务的空壳阶段**，必须严格执行以下 4 步拆单法：

### 2.1 阶段流水线（Stage Pipeline）设计
- **先查后建**：先看 `ospec workbench status --json` 返回的 `brief.stages`。若已有匹配阶段（如 `1. 策划与分析`），直接往该阶段填任务，不要重复新建近似阶段导致前序阶段 `0/0` 闲置。
- **阶段划分标准**：按交付生命周期保持 **2~4 个清晰阶段**，并为每个阶段定义明确的准出门禁（`--gate`）：
  - 示例（游戏）：`1. 策划与世界观基线` → `2. 核心战斗与数值实现` → `3. 关卡联调与体验验收`
  - 示例（SaaS/ERP）：`1. 领域建模与接口契约` → `2. 后端服务与前端交互实现` → `3. 回归验证与上线准出`

### 2.2 逐级派单层级（`L1 → L2 → L3`）粒度标准
| 层级 | 定位 | 建议工期 | 拆单要求 |
| :--- | :--- | :--- | :--- |
| **`L1`** | 主模块 / Epic 里程碑 | `2~5d` | 阶段内的核心交付域（如「核心战斗与受苦机制系统」）。复杂模块必须继续向下拆解 L2/L3。 |
| **`L2`** | 子系统 / 功能子单 | `1~2d` | 挂载在 `L1` 下（`parentKey` / `--parent` / Markdown 2 空格缩进），代表可独立评审的功能块（如「架势条与弹反判定」、「武器与敌人数值配置表」）。 |
| **`L3`** | **原子可执行坑位（Leaf）** | `0.5~1.5d` | 挂载在 `L2` 下（4 空格缩进），**单 AI 在独立 Git Worktree 一次即可开发+自测提交的最小闭环单元**。**必填**明确验收标准（`description`）与关联业务路径（`fileRefs`）。 |

### 2.3 DAG 前置依赖与并发波次（Wave Engine）编排
- **真依赖才连线**：仅当任务 B 必须等待任务 A 的接口协议、数据 Schema 或核心基类落盘时，才设置前置依赖（`dependsOnKeys` / `--depends` / `[dep:1]`）。
- **最大化同波次并发**：修改不同文件/目录的同层 `L2` / `L3` 任务（如不同子系统、独立数值表、独立 UI 组件）**不要串成单链**，保持无依赖并列，使 Ospec 波次引擎将其编排入同一 **Wave**，供多 AI Worktree 并发执行并自动计算关键路径（CPM）。
- 拆单完成后可随时运行 `ospec plan waves` 检查并发波次与关键路径是否合理。

### 2.4 开放抢单池（未指派）vs 手动门禁（`--manual-gate`）
- **默认进入开放抢单池**：新建任务默认不指定执行人（`assigneeActorId: null`），自动进入**抢单池（未指派）**，支持工作台一键波次派发或多 AI 客户端通过 `ospec work next` 按优先级（`P0 > P1 > P2`）原子抢单锁单。
- **手动门禁（`--manual-gate`）触发红线**：仅在**核心玩法/架构定稿、核心数值平衡拍板、计费/安全权限边界、生产发布准出**等必须人类最终签字节点开启 `--manual-gate`（`[手动门禁]`）；常规代码实现与单测任务不要加手动门禁，避免流水线频繁卡住。

---

## 3. 三种标准建单与拆单实操姿势

### 姿势 A：结构化 Spec Markdown 一键编译拆单（最推荐整块需求拆解）
编写或基于项目文档用 `0 / 2 / 4 空格列表缩进` 表达 `L1 / L2 / L3`，支持标签 `[P0|P1|P2]`、`[1.5d]`、`[dep:序号]`、`[手动门禁]` 与反引号 `` `文件路径` ``：
```markdown
## 1. 策划与分析
- 核心战斗与受苦机制总案 [P0] [1.5d] [手动门禁] `docs/gdd/combat-core.md`
  - 角色受击硬直、体力与架势条规则定义 [P0] [1d] `docs/gdd/posture-rules.md`
  - 武器与敌人基础数值平衡表 [P1] [1d] [dep:1] `data/weapons.csv` `data/enemies.csv`

## 2. 核心战斗代码实现
- 战斗状态机与帧判定模块 [P0] [3d] [dep:1]
  - 架势条与完美弹反判定子系统 [P0] [1.5d] [dep:2]
    - 实现架势槽衰减与破防处决状态转换并补齐单测 [P0] [1d] `src/combat/posture.ts` `tests/posture.test.ts`
  - 武器伤害结算加载器 [P1] [1.5d] [dep:3]
    - 解析 CSV 数值表并校验暴击/削韧公式 [P1] [1d] `src/combat/damage-loader.ts`
```
执行预览与一键编译落盘：
```bash
ospec plan spec docs/spec.md --preview          # 预览识别出的阶段、L1-L3 层级、波次与关键路径
ospec plan spec docs/spec.md                    # 一键在 Ospec 创建阶段、L1-L3 任务树、DAG 依赖与手动门禁
ospec plan waves                                # 查看生成的拓扑并发波次 (Wave 1..N) 与 CPM 关键路径
```

### 姿势 B：`key` / `parentKey` / `dependsOnKeys` 单次 JSON 原子建树（适合 AI 程序化拆单或 MCP `task_create_plan`）
无需分多次请求换取父任务 ID，在单个 JSON 文件或单次 MCP `task_create_plan` 调用中直接用符号键一次性建成完整 L1→L2→L3 树与 DAG 依赖：
```json
{
  "tasks": [
    {
      "key": "epic-combat",
      "stageId": "<stageId>",
      "title": "核心战斗系统研发",
      "priority": "P0",
      "estimatedDays": 3
    },
    {
      "key": "sub-parry",
      "parentKey": "epic-combat",
      "stageId": "<stageId>",
      "title": "弹反与架势条判定模块",
      "priority": "P0",
      "estimatedDays": 1.5
    },
    {
      "key": "leaf-parry-impl",
      "parentKey": "sub-parry",
      "stageId": "<stageId>",
      "title": "实现弹反帧窗口判定与破防状态单测",
      "description": "验收标准：1. 支持可配置弹反帧窗口；2. 架势满值触发破防；3. pnpm test 全部通过。",
      "priority": "P0",
      "estimatedDays": 1,
      "fileRefs": ["src/combat/parry.ts", "tests/parry.test.ts"]
    },
    {
      "key": "gate-balance",
      "parentKey": "epic-combat",
      "stageId": "<stageId>",
      "title": "Boss 战受苦曲线与数值定稿评审",
      "priority": "P0",
      "estimatedDays": 0.5,
      "isHumanGate": true,
      "dependsOnKeys": ["leaf-parry-impl"],
      "fileRefs": ["data/boss-balance.xlsx"]
    }
  ]
}
```
```bash
ospec plan task --json-file .ospec/plan-tree.json --json
```

### 姿势 C：命令行单条敏捷建阶段 / 补子单 / 回写产物
```bash
ospec plan stage --name "1. 策划与分析" --gate "核心玩法定稿门禁" --status active --json
ospec plan task --stage <stageId> --parent <parentTaskId> --title "补充精英怪巡逻 AI 子单" --priority P1 --days 1 --depends <depTaskId> --files src/ai/patrol.ts --desc "完成状态切换与单测" --json
ospec plan artifacts <taskId> --files docs/gdd/core-loop.md,data/weapons.csv --status in_review --summary "已完成策划案与武器数值表"
```

---

## 4. 四层渐进式活知识库、Change/Goal 双轨与原子抢单执行闭环

1. **四层渐进式知识库规划（小项目零负担，大项目 500+ 文档恒定低 Token 按需索取）**：
   - **L0 必读层 (`Always-Read` · 每次开工必读，单篇严控 ≤150 行)**：`.ospec/rules.md`（项目红线与验证命令）、`.ospec/architecture.md`（框架与顶层模块地图）、`.ospec/for-ai/routing.md`（流程与语言路由）。
   - **L1 活目录与倒排索引层 (`Living Index` · 先查索引，严禁全库通读)**：`docs/project/feature-catalog.md`（一行一功能指针）与 `.ospec/index.json`（自动生成）。
   - **L2 专项业务与模块层 (`On-Demand Slices` · 按代码路径 `affects` 精准切片加载)**：
     - 模块细则放 `.ospec/modules/<module>.md`；业务需求/策划放 `docs/specs/` 或 `docs/`；接口表契约放 `.ospec/api/`；架构拍板放 `.ospec/decisions/`。
     - 每篇 L2 文档头部写极简 Frontmatter（`affects: [src/...]`、`status: active|deprecated`），使改动对应代码时自动唤醒并触发**文档同步义务（Docs Obligations）**。
   - **L3 变更与验收记录层 (`Sleeping Records` · 默认沉睡 0 Token)**：`.ospec/records/` 与 `changes/archive/`，由人工确认结项归档生成，仅在排查历史根因时按需检索。
   ```bash
   ospec kb index                                      # 一键生成/刷新 .ospec/index.json 与 docs/project/feature-catalog.md
   ospec kb locate --file src/core/physics.ts          # 按代码路径精准定位 Top-K 章节行段 (#L起-止) 与文档同步义务
   ospec kb audit                                      # 审计代码模块文档覆盖率与 L0 150 行预算健康度
   ```
2. **Change（快迭代）× Goal（多波次大目标）双轨协同与结项归档**：
   - **轻量 Change**：单点修复/局部需求 → `ospec plan change --title "..." --affects src/a.ts`（自动落盘 proposal 提案 + 验证清单 + 文档同步检查）。
   - **大目标 Goal**：跨模块复杂交付 → `ospec plan spec docs/spec.md`（L1→L2→L3 + DAG 波次 + Worktree 隔离并发 + 双审/手动门禁）。
   - **确认结项归档（绝不静默归档）**：阶段或变更验收后执行 `ospec plan archive --track <goal|change>`，自动汇总已完成任务与真实证据写入 `.ospec/records/` 并刷新活目录。
3. **从抢单池原子接单、隔离实现与验证提交**：
   ```bash
   ospec work next --client <antigravity|codex|claude-code|t3-code> --json   # 自动按 P0>P1>P2 抢占非门禁就绪任务并上锁
   ospec work radar                                                          # 多人/多波次并发开工前检查文件冲突雷达
   ospec work submit <runId> --lease <token> --files src/combat/parry.ts --note "单测、构建与绑定文档同步核查均已通过"
   ospec work evaluate <taskCodeOrId> [--cross]                              # 生成与评估分权：确定性红线验收 + 可选异构 CLI 独立盲审
   ospec work handoff <taskCodeOrId> [--out .ospec/handoff.md]               # 一键导出跨客户端/跨成员无缝接力单 (@-handoff)
   ospec work block <runId> --lease <token> --reason "缺少上游美术骨骼命名表" --severity high
   ```
4. **Worktree 零拷贝依赖共享与审查规则自进化**：
   - 并发隔离 Worktree 自动将主仓 `node_modules` / `.venv` 零拷贝软链挂载并同步 `.env`（亦可配置 `.ospec/worktree.json` 自定义 `sharedDirs` / `copyFiles` / `setupCommand`），回收时先安全卸载软链再移除临时目录，0 额外磁盘膨胀。
   - 审查代码 Diff 行级批注打回时，勾选「沉淀为防呆规则」即可将踩坑共识自动追加至 `.ospec/rules.md` 或对应 `.ospec/modules/*.md`，让全体 AI 永久免疫同类错误。

---

## 5. 仓库洁净度红线（防测试占盘）
- Playwright / E2E 强制 `--trace retain-on-failure --video retain-on-failure`；UI 截图压缩为 `webp`。
- 严禁提交 `playwright-report/**`、`test-results/**`、`coverage/**`、`*.webm`、`*.trace.zip`、`tmp_*`、`debug_*` 或任何 `> 500KB` 未授权二进制产物；合并结算后及时回收临时 Git Worktree（`git worktree remove --force <path> && git worktree prune`）。

---

## 6. 存量旧项目零侵入接入与 OSpec 1.x/2.x 平滑升级规范
- **普通存量旧项目（从未用过 Ospec）**：
  1. 严禁推翻或移动原有业务源码结构，仅通过 `ospec connect` 生成无密钥 `.ospec/project.json`；
  2. 拆单前必须先扫描旧项目真实目录、模块边界、数据库/接口约定与测试命令，调用 `ospec kb write architecture` 与 `ospec kb write rules` 建立防改坏基线；
  3. **严禁搬运旧项目已完成的历史旧账**，仅针对本次「二期增量功能 / 重构专项 / 缺陷修复」规划阶段与 `L1 → L2 → L3` 任务树，每个 `L3` 必须绑定要修改的真实旧文件路径 `fileRefs`。
- **旧版 OSpec 1.x / 2.x 项目（含 `.ospec/docs/project/*` 与扁平长列表 `.ospec/changes/active/*/tasks.md`）**：
  1. **原封不动保留**所有既有 `.ospec/docs/` 规范文档、历史已勾选 `[x]` 记录以及已有实测证据文件（如 `Evidence/**`）；
  2. 将旧项目核心工作流门槛（如五步校验脚本、回归门禁铁律）同步进 3.0 知识库并写入对应 `L3` 任务的验收标准（`verificationContract`）；
  3. 仅提取 `tasks.md` 中**尚未完成的 `[ ]` 缺口**，按业务域重构为 2~4 个清晰阶段与 `L1 → L2 → L3` 短平快原子坑位（单个 `L3` 控制在 5~15 分钟单窗口可闭环粒度，彻底避免单长线程跑 30 分钟超时断流或上下文压缩失忆），互不冲突的子系统并列编入同一并发波次（Wave）。
