# 服务器部署工作台与团队 CLI / Skill 接入指南

Ospec 采用 **「轻量控制面上云/入内网 + AI 算力留在本机 CLI」** 的混合协同架构：

- **服务器端（Ospec Web 工作台）**：托管多项目进度、五阶段工程模板、`L1 → L2 → L3` 任务树与并发波次、手动门禁审批、团队知识库、人员账号与四级 RBAC 权限。**服务器无需 GPU，也无需配置任何大模型 API Key**，单台 1C2G 轻量云主机或内网服务器即可流畅承载百人团队。
- **成员开发机端（`ospec` CLI + 全局 Skill）**：每位成员在各自 macOS / Windows / Linux 电脑安装 `@clawplays/ospec-cli` 与 `ospec-workbench` 技能，直接调用成员电脑本地已登录的 **Claude Code / OpenAI Codex / Gemini CLI / Antigravity / Cursor / T3 Code** 拆单、抢单、在隔离 Git Worktree 编码测试并把验证证据回写至服务器。

```text
                ┌──────────────────────────────────────────────────────┐
                │   云服务器 / 内网主机：Ospec Web 工作台 (:3456/HTTPS) │
                │  • 项目总览 / v4.0 五阶段模板 / L1-L3 DAG 波次引擎   │
                │  • 手动门禁审批 / 活知识库提案审核 / IM & Git 通知   │
                │  • 人员管理 / @账号密码登录 / 四级 RBAC 权限管控     │
                └───────────────▲──────────────────────▲───────────────┘
         HTTPS (REST / MCP / SSE)│                      │Outbound Bridge WS (免公网 IP)
        ┌────────────────────────┴─────┐        ┌───────┴────────────────────────┐
        │ 成员 A 开发机 (macOS)        │        │ 成员 B 开发机 (Windows/Linux)  │
        │ • @clawplays/ospec-cli       │        │ • @clawplays/ospec-cli         │
        │ • ospec-workbench 全局 Skill │        │ • ospec-workbench 全局 Skill   │
        │ • 本机 Claude Code / Codex   │        │ • 本机 Gemini CLI / Cursor     │
        └──────────────────────────────┘        └────────────────────────────────┘
```

---

## 第一部分：在服务器上部署 Ospec 工作台

### 方式一：Linux 服务器两行命令直接部署（推荐 · 零编译开箱即用）

`@clawplays/ospec-cli` 安装包内已自带预编译打包好的 Web 工作台产物（`dist/workbench-app/server.mjs` + `dist/workbench-app/public/`），在装有 **Node.js `>= 22.5`** 的 Linux 服务器上无需拉取源码或构建前端，两行命令即可启动：

```bash
sudo mkdir -p /var/lib/ospec
npm install -g @clawplays/ospec-cli

# 方式 A：使用 ospec 内置后台守护进程启动
ospec server start --port 3456 --db /var/lib/ospec/workbench.db
ospec server status
```

若希望注册为 Linux **`systemd` 开机自启服务**，创建 `/etc/systemd/system/ospec.service`：

```ini
[Unit]
Description=Ospec AI Collaboration Workbench
After=network.target

[Service]
Type=simple
Environment=NODE_ENV=production
Environment=HOST=0.0.0.0
Environment=PORT=3456
Environment=WORKBENCH_DB_PATH=/var/lib/ospec/workbench.db
ExecStart=/usr/bin/env node /usr/local/lib/node_modules/@clawplays/ospec-cli/dist/workbench-app/server.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

> 若全局 npm 目录不在 `/usr/local/lib/node_modules`，可通过 `npm root -g` 查看实际路径并替换 `ExecStart`。

启用并启动服务：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ospec
sudo systemctl status ospec
```

---

### 方式二：Docker Compose 一键容器化部署（免编译秒级构建）

仓库根目录内置了直接运行预打包产物的轻量 `Dockerfile`（基于 `node:22-slim`，内置 `git` 与健康检查）与 `docker-compose.yml`：

```bash
git clone https://github.com/clawplays/ospec.git
cd ospec

# 构建并后台常驻启动（默认映射 3456 端口，SQLite 自动持久化在 ospec_data 卷）
docker compose up -d --build

# 查看容器状态与实时日志
docker compose ps
docker compose logs -f
```

如需自定义宿主机端口（例如 `8080`）：

```bash
PORT=8080 docker compose up -d --build
```

---

### 方式三：配置 Nginx / Caddy HTTPS 反向代理（公网或企业域名推荐）

Ospec 同时使用 **SSE 实时事件流（`/api/events`）**、**Streamable HTTP MCP（`/mcp`）** 与 **反向桥接 WebSocket（`/api/bridge/ws`）**。配置 Nginx 时请务必关闭 SSE 缓冲并放行 WebSocket Upgrade：

```nginx
server {
    listen 443 ssl http2;
    server_name ospec.your-company.com;

    ssl_certificate     /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    # 1. 跨机反向桥接 WebSocket 通道
    location /api/bridge/ws {
        proxy_pass http://127.0.0.1:3456;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
    }

    # 2. SSE 实时日志与看板推送（必须关闭缓冲）
    location /api/events {
        proxy_pass http://127.0.0.1:3456;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_buffering off;
        proxy_cache off;
        chunked_transfer_encoding off;
        proxy_read_timeout 3600s;
    }

    # 3. Web UI、REST API 与 /mcp
    location / {
        proxy_pass http://127.0.0.1:3456;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

若使用 **Caddy**，仅需两行即可自动签发 HTTPS 并原生透传 SSE 与 WebSocket：

```caddyfile
ospec.your-company.com {
    reverse_proxy 127.0.0.1:3456
}
```

---

## 第二部分：服务器首次上线安全与人员权限初始化

部署完成后，**无需重启容器或修改服务器环境变量**，直接在浏览器完成安全锁开启：

1. 打开 `https://ospec.your-company.com`（或 `http://<服务器IP>:3456`）；
2. 点击左侧导航 **「连接与设置 → 人员与登录权限」**；
3. **设置口令并开启登录锁**：
   - 先为管理员本人设置独立 `@登录账号`（如 `linzhiyuan`）与个人加密密码，或设置 **「团队共享初始口令」**；
   - 点击开启 **「团队账号登录鉴权」**（系统内置防锁死校验，开启后所有未登录会话立即失效，必须凭账号口令登录）；
4. **添加团队成员与分配四级 RBAC 角色**：
   - **管理员 (`owner`)**：人员与密码管理、安全策略开关、项目删除与全部门禁审批；
   - **维护者 (`maintainer`)**：立项、手动门禁审批、代码分支合并、维护 SOP 模板库；
   - **协作成员 (`member`)**：拆单建单、抢单开发、提交测试证据与评论协作；
   - **只读观察 (`viewer`)**：产品/管理层只读查看进度、文档与代码 Diff；
5. 在成员行右侧可直接点击 **「复制配对命令」** 发给对应同事。

---

## 第三部分：团队成员电脑安装 CLI 与全局 Skill 并连入服务器

每位开发人员在自己的开发电脑（macOS / Windows / Linux，要求 Node.js `>= 18`）上只需依次执行以下 **3 步**：

### 第 1 步：全局安装 Ospec CLI

```bash
npm install -g @clawplays/ospec-cli
ospec --version
```

### 第 2 步：一键安装全平台全局 AI Skill

```bash
ospec skill install --all
ospec skill status --all
```

该命令会自动将 `ospec-workbench` 协同与拆单技能安装到成员本机所有主流 AI 编程工具：
- **OpenAI Codex**：`~/.codex/skills/ospec-workbench`
- **Claude Code**：`~/.claude/skills/ospec-workbench`
- **Antigravity / Gemini CLI**：`~/.gemini/config/skills/ospec-workbench`
- **Cursor**：`~/.cursor/skills/ospec-workbench`

> 若只需为单个客户端安装，也可执行 `ospec skill install-claude`、`ospec skill install-codex`、`ospec skill install-agy` 或 `ospec skill install-cursor`。

### 第 3 步：一行命令实名配对远端服务器并关联本地代码仓

进入本地业务 Git 仓库目录（或先用 `--host-only` 仅绑定开发机），执行配对命令：

```bash
# 方式 A：尚未进入项目目录时，仅把当前开发机绑定到你的云端账号并启动后台常驻桥接：
ospec connect https://ospec.your-company.com \
  --member "suwan" \
  --password "<你的个人密码或团队初始口令>" \
  --host-only

# 方式 B：在本地项目目录一次完成「账号配对 + 项目绑定 + 后台个人桥接启动」：
cd /path/to/your-project
ospec connect https://ospec.your-company.com \
  --member "suwan" \
  --password "<你的个人密码或团队初始口令>" \
  --name "核心交易系统" \
  --industry saas

# 方式 C：只有远端 Git 地址时，一键克隆（自动识别本机代理）并关联服务器项目：
ospec clone https://github.com/your-org/core-trade.git ./core-trade --branch main --industry saas
```

执行成功后会自动完成三件事：
1. **私密身份凭据落盘本机**：成员专属访问凭据持久化写入成员自己电脑的 `~/.ospec/credentials.json`（权限隔离，绝不污染 Git 仓库）；
2. **自动启动个人开发机常驻桥接（「谁登录网页，就调用谁的电脑」）**：后台守护进程自动上线，即使电脑关机重启，下次在任意终端或 AI 客户端运行任意 `ospec` 命令（如 `ospec status`、`ospec work next`）也会静默自动唤醒重连；
3. **项目非敏感配置与四层活知识库初始化**：在项目目录写入无密钥的 `.ospec/project.json`；若是无知识库的存量项目执行 `ospec kb init` 即可 1 秒生成 100% 模块覆盖的四层知识库，若已有其他工作流规则执行 `ospec kb migrate --apply` 即可无损迁入。

验证连通与知识库状态：

```bash
ospec status
ospec bridge status
```

---

## 第四部分：跨机协同日常实操与常驻桥接管理（`ospec bridge`）

接入完成后，团队即可进入高效协同闭环：

1. **架构师 / 主程双轨规划拆单**：
   - 日常小改动执行 `ospec plan change`；大型里程碑执行 `ospec plan spec docs/spec.md` 一键生成 `L1 → L2 → L3` 任务树与 DAG 波次（`ospec plan waves`），在网页 **2D 无限画布** 审视全局依赖。
2. **成员多 AI 客户端零拷贝 Worktree 并发开发**：
   - 成员登录网页点击波次并发派发（直接路由至该登录成员自己的开发机本地 CLI，零拷贝共享 `node_modules`），或在本地 AI 客户端通过 `ospec work next` 原子抢单、`ospec work radar` 检查文件冲突雷达、`ospec work done` 回传证据、`ospec work evaluate [--cross]` 独立盲审。
3. **个人开发机桥接守护管理（`ospec bridge`）**：
   ```bash
   ospec bridge status               # 查看当前后台常驻桥接 PID 与在线状态
   ospec bridge start --read-only    # 切换为仅允许浏览文件树与 Git Diff 的只读桥接模式
   ospec bridge stop                 # 手动停止后台桥接守护进程
   ```
4. **行级 Diff 规则自进化、门禁审批与备份容灾**：
   - 维护者在网页端查看彩色 Git Diff，行级打回批注可一键升格为 `.ospec/rules.md` 永久防呆规则；通过后一键合入主分支并解锁手动门禁；支持飞书 / 钉钉 / 企业微信 / Slack Webhook 推送及工作区全量 JSON 快照导出。
5. **跨操作系统（Windows + macOS + Linux / WSL2）混合团队无冲突协同**：
   - 同一云端项目下，Windows 成员（如 `E:\Project\core-trade`）、macOS 成员（如 `~/code/core-trade` 或 `/Users/suwan/code/core-trade`）与 Linux 成员（如 `/home/zhouye/core-trade`）各自绑定本机路径后，服务端通过 `project_member_paths` 按登录账号独立映射并在客户端维护 `~/.ospec/project-paths.json`，网页文件预览、知识库读写、Git 克隆/拉取（自动适配 Windows 注册表、macOS `scutil --proxy` 与 Linux `http_proxy`/`gsettings` 代理）及 AI 波次派发始终精准命中当前登录成员自己的操作系统目录。
