# Server Deployment & Team CLI / Skill Onboarding Guide

Ospec uses a **Cloud/Intranet Control Plane + Local Developer CLI** hybrid architecture:

- **On the Server (Ospec Web Workbench)**: Hosts multi-project dashboards, `v4.0` 5-stage SDLC templates, `L1 → L2 → L3` task trees, DAG wave scheduling, manual gate approvals, shared living knowledge, and 4-tier RBAC member authentication. **The server requires no GPU and zero LLM API keys**—a lightweight 1-vCPU / 2-GB Linux VM or container easily serves an entire engineering organization.
- **On Each Teammate's Machine (`ospec` CLI + Global Skill)**: Every developer installs `@clawplays/ospec-cli` and the `ospec-workbench` global skill on their macOS, Windows, or Linux workstation, reusing their own authenticated local **Claude Code, OpenAI Codex, Gemini CLI, Antigravity, Cursor, or T3 Code** to plan specs, claim tasks, run tests in isolated Git Worktrees, and submit verification evidence back to the server.

---

## Part 1: Deploy Ospec Workbench on Your Server

### Option A: 2-Command Native Linux Deployment via npm (Zero Build Required)

Because `@clawplays/ospec-cli` ships the pre-compiled Workbench (`dist/workbench-app/server.mjs` + `dist/workbench-app/public/`), any Linux host with **Node.js `>= 22.5`** can launch it directly without cloning or compiling source code:

```bash
sudo mkdir -p /var/lib/ospec
npm install -g @clawplays/ospec-cli

# Start background daemon:
ospec server start --port 3456 --db /var/lib/ospec/workbench.db
ospec server status
```

Or register a `systemd` service at `/etc/systemd/system/ospec.service` (check `npm root -g` if your global `node_modules` directory differs):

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

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ospec
```

### Option B: Docker Compose Production Deployment

The repository root includes a lightweight `Dockerfile` (`node:22-slim` + `git` + healthcheck) that runs `dist/workbench-app/server.mjs` directly:

```bash
git clone https://github.com/clawplays/ospec.git
cd ospec

# Build and start in background (persists SQLite DB in the ospec_data volume at /data/workbench.db)
docker compose up -d --build

# Check container health and logs
docker compose ps
docker compose logs -f
```

### Option C: Nginx / Caddy HTTPS Reverse Proxy

Disable proxy buffering on `/api/events` (SSE live stream) and enable WebSocket `Upgrade` on `/api/bridge/ws`:

```nginx
server {
    listen 443 ssl http2;
    server_name ospec.your-company.com;

    ssl_certificate     /etc/nginx/ssl/fullchain.pem;
    ssl_certificate_key /etc/nginx/ssl/privkey.pem;

    location /api/bridge/ws {
        proxy_pass http://127.0.0.1:3456;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
    }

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

Or with **Caddy**:

```caddyfile
ospec.your-company.com {
    reverse_proxy 127.0.0.1:3456
}
```

### Option D: Deploy on Floo (Managed Hosting, No VM to Operate)

[Floo](https://getfloo.com) runs web apps in production for agents, with hosting, managed Postgres, sign-in, scheduled jobs, file storage, secrets, and logs managed through its MCP server and API. If you would rather not operate the VM, Docker host, and reverse proxy from Options A-C yourself, deploy the same Workbench server on Floo instead:

1. Connect your agent to the Floo MCP server at `https://api.getfloo.com/mcp` (Streamable HTTP, OAuth or an `Authorization: Bearer` header carrying your Floo API key from the `FLOO_KEY` environment variable). See the [Floo MCP guide](https://getfloo.com/docs/guides/mcp).
2. Ask the agent to deploy this repository's root `Dockerfile` as a Floo app, with persistent storage mounted at `/data` so the SQLite database survives redeploys, the same role the `ospec_data` volume plays in Option B.
3. Set the same environment variables as the Docker Compose deployment, storing any tokens as Floo secrets rather than committing them:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `HOST` | `0.0.0.0` |
   | `PORT` | `3456` |
   | `WORKBENCH_DB_PATH` | `/data/workbench.db` |

   The optional `WORKBENCH_AUTH_PASSWORD`, `GITHUB_TOKEN`, `GITLAB_TOKEN`, `GITEE_TOKEN`, `GITEA_TOKEN`, and `GIT_WEBHOOK_SECRET` variables from `docker-compose.yml` carry over unchanged.
4. Deploy, then verify `GET /api/health` on the app's Floo URL returns OK, and that the live stream (`/api/events`) and workstation bridge (`/api/bridge/ws`) connect, before inviting the team.

Floo serves the app over HTTPS, so the Nginx/Caddy reverse proxy in Option C is not needed. Continue with Part 2 below using your Floo app URL in place of `https://ospec.your-company.com`, including in the `ospec connect` pairing commands in Part 3.

---

## Part 2: First-Time Server Security & Team RBAC Initialization

No container restart or environment variable is required to secure your server:

1. Open `https://ospec.your-company.com` in your browser;
2. Navigate to **Connection & Settings → Members & Login Auth**;
3. Set a **Team Shared Initial Password** and/or personal `scrypt`-encrypted passwords for admin accounts, then toggle **"Enable Team Account Login Auth"** ON (built-in anti-lockout guards prevent locking out the last active `owner`);
4. Add team members (`@username`), assign 4-tier RBAC roles (`owner / maintainer / member / viewer`), and copy each member's one-line pairing command directly from the table.

---

## Part 3: Developer Workstation Setup (Install CLI + Skill + Pair in 3 Commands)

Each developer runs **3 commands** on their macOS, Windows, or Linux machine (Node.js `>= 18`):

```bash
# 1. Install Ospec CLI globally
npm install -g @clawplays/ospec-cli

# 2. Install all 4 global Ospec skills across Codex, Claude Code, Antigravity/Gemini & Cursor
ospec skill install --all

# 3a. Pair your workstation to your cloud account (even outside any project folder):
ospec connect https://ospec.your-company.com \
  --member "alice" \
  --password "<personal-or-team-password>" \
  --host-only

# 3b. Or pair + bind a local repository (or use `ospec clone <git-url>` to clone & bind in 1 step):
cd /path/to/your-project
ospec connect https://ospec.your-company.com \
  --member "alice" \
  --password "<personal-or-team-password>" \
  --name "CorePlatform" \
  --industry saas
```

What happens automatically:
- Your personal member credential is saved privately to `~/.ospec/credentials.json` (never committed to Git);
- A detached **personal workstation bridge daemon** starts in the background ("whoever logs into the Web UI uses their own computer") and silently auto-wakes after OS reboots whenever any `ospec` command runs;
- A secret-free `.ospec/project.json` is written to the project folder. For existing brownfield repos with no KB, run `ospec kb init` (1s auto-scan to 100% module coverage); for repos with rules from Claude/Cursor/OpenSpec/Spec-Kit/ADR, run `ospec kb migrate --apply`.

Verify status & manage your personal bridge:

```bash
ospec status
ospec bridge status
ospec bridge start --read-only   # Optional: restrict remote Web UI to read-only file/diff browsing
```

### Mixed-OS Team Workspace Isolation (Windows + macOS + Linux / WSL2)

When developers across Windows (`E:\Project\app`), macOS (`~/code/app` or `/Users/alice/code/app`), and Linux (`/home/bob/app`) collaborate on the same cloud project:
- Ospec stores per-member workspace bindings in `project_member_paths` on the server and caches local bindings in `~/.ospec/project-paths.json` on each workstation, automatically filtering out foreign-OS paths so teammates never overwrite each other's local directory binding;
- `ospec clone` and Web UI **1-Click Clone / Pull** automatically detect system proxies across Windows Registry, macOS `scutil --proxy` (HTTP/HTTPS/SOCKS5), and Linux `http_proxy` / GNOME `gsettings`.
