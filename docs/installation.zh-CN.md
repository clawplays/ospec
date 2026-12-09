# 安装说明

安装 Ospec 时，请使用官方 CLI 包 `@clawplays/ospec-cli`（命令为 `ospec`）。安装包内已直接集成预编译好的 **Ospec Web 协同工作台**（`dist/workbench-app/`），无需下载源码或二次构建即可直接启动。

## 环境要求

- **Ospec CLI 基础命令**：Node.js `>= 18`，npm `>= 8`
- **Ospec Web 协同工作台（`ospec server start`）**：Node.js `>= 22.5`（使用 Node 原生 `node:sqlite`，零外部数据库与编译依赖）
- **支持操作系统**：macOS（Apple Silicon / Intel，自动注入 Homebrew / pnpm / bun `PATH`）、Windows、Linux

---

## 1. 安装 Ospec CLI 与全局技能

```bash
npm install -g @clawplays/ospec-cli
ospec skill install --all
```

安装后验证：

```bash
ospec --version
ospec --help
```

`ospec skill install --all` 会一键将 `ospec-workbench` 协同技能安装到本机以下 AI 客户端目录：
- **Codex**：`~/.codex/skills/ospec-workbench`
- **Claude Code**：`~/.claude/skills/ospec-workbench`
- **Antigravity / Gemini CLI**：`~/.gemini/config/skills/ospec-workbench`
- **Cursor**：`~/.cursor/skills/ospec-workbench`

---

## 2. 启动内置 Ospec Web 协同工作台

无需克隆源码或运行构建，安装 `@clawplays/ospec-cli` 后在任意目录即可一键后台守护启动：

```bash
ospec server start          # 默认监听 http://localhost:3456，数据持久化于 ~/.ospec/data/workbench.db
ospec server status         # 查看运行 PID、端口、数据文件与日志路径
ospec server stop           # 停止后台服务
```

> **零 API Key 原则**：Ospec 工作台启动时会自动探测你电脑上已安装并登录的 `claude`、`codex`、`gemini` / `agy` CLI，无需在任何环境变量或网页里填写大模型 API Key。

---

## 3. 多人局域网 / 内网协同接入

当团队主机已启动 Ospec 工作台（例如 `http://192.168.1.10:3456`），团队其他成员在各自电脑安装 `@clawplays/ospec-cli` 后，只需执行一行配对命令即可绑定实名身份并落盘本机凭据（`~/.ospec/credentials.json`）：

```bash
# 开放局域网模式（若成员不存在将自动入册为协作成员）：
ospec connect http://192.168.1.10:3456 --member "苏晚" --role "主策"

# 团队已在网页开启「账号登录鉴权」模式：
ospec connect http://192.168.1.10:3456 --member "suwan" --password "<个人密码或团队口令>"
```

若需要将 Ospec 工作台部署在云服务器 / Docker / Nginx HTTPS 域名下供远程团队共享，请参阅完整的 **[服务器部署工作台与团队 CLI / Skill 接入指南](deployment.zh-CN.md)**。
