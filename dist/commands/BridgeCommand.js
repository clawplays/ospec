"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BridgeCommand = void 0;
exports.createLocalFileHandlers = createLocalFileHandlers;
exports.startBackgroundBridgeLoop = startBackgroundBridgeLoop;

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawn } = require("child_process");
const { BaseCommand } = require("./BaseCommand");
const { resolveWorkbenchAuth } = require("../workbench/config");

const IGNORED_DIRS = new Set([
    ".git",
    ".ospec",
    "node_modules",
    "dist",
    "build",
    "out",
    "coverage",
    ".next",
    ".vite",
    ".turbo",
    "__pycache__",
    ".venv",
    "venv",
    "target",
    "bin",
    "obj",
]);
const IGNORED_FILES = new Set([".skillrc"]);
const FORBIDDEN_PATTERNS = [
    /^\.env($|\.)/i,
    /\.pem$/i,
    /\.key$/i,
    /\.p12$/i,
    /^id_rsa/i,
    /^id_ed25519/i,
    /^credentials\.json$/i,
    /^\.npmrc$/i,
];
const IMAGE_MIMES = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
};

function isSensitive(seg) {
    return seg === ".git" || FORBIDDEN_PATTERNS.some((re) => re.test(seg));
}

function isInsideRoot(root, target) {
    const rel = path.relative(root, target);
    return !rel || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function normalizeRel(raw) {
    const norm = String(raw || "").trim().replace(/\\/g, "/").replace(/^\/+/, "");
    if (!norm || norm.includes("\0") || /^[a-zA-Z]:/.test(norm)) {
        throw new Error("Invalid relative path");
    }
    const segs = norm.split("/").filter(Boolean);
    for (const s of segs) {
        if (s === "." || s === ".." || isSensitive(s)) {
            throw new Error(`Blocked path segment: ${s}`);
        }
    }
    return segs.join("/");
}

function classifyKind(fileName) {
    const ext = path.extname(fileName).toLowerCase();
    if (ext === ".md" || ext === ".mdx") return { kind: "markdown", mimeType: "text/markdown; charset=utf-8" };
    if (ext === ".csv") return { kind: "table", mimeType: "text/csv; charset=utf-8" };
    if (ext === ".tsv") return { kind: "table", mimeType: "text/tab-separated-values; charset=utf-8" };
    if (ext === ".xlsx") return { kind: "table", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
    if (IMAGE_MIMES[ext]) return { kind: "image", mimeType: IMAGE_MIMES[ext] };
    if ([".ts", ".tsx", ".js", ".jsx", ".json", ".yaml", ".yml", ".py", ".cs", ".go", ".rs", ".css", ".html", ".sql"].includes(ext)) {
        return { kind: "code", mimeType: "text/plain; charset=utf-8" };
    }
    return { kind: "text", mimeType: "text/plain; charset=utf-8" };
}

function parseCsvSimple(text, delimiter) {
    const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let i = 0; i < clean.length; i += 1) {
        const ch = clean[i];
        if (inQuotes) {
            if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i += 1; }
            else if (ch === '"') { inQuotes = false; }
            else { cell += ch; }
        } else if (ch === '"') { inQuotes = true; }
        else if (ch === delimiter) { row.push(cell); cell = ""; }
        else if (ch === "\r" || ch === "\n") {
            if (ch === "\r" && clean[i + 1] === "\n") i += 1;
            row.push(cell); rows.push(row); row = []; cell = "";
        } else { cell += ch; }
    }
    if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
    while (rows.length > 0 && rows[rows.length - 1].every((c) => !c.trim())) rows.pop();
    if (rows.length === 0) return { format: delimiter === "\t" ? "tsv" : "csv", headers: [], rows: [], totalRows: 0, truncated: false };
    return {
        format: delimiter === "\t" ? "tsv" : "csv",
        headers: rows[0],
        rows: rows.slice(1, 501),
        totalRows: rows.length - 1,
        truncated: rows.length - 1 > 500,
    };
}

function createLocalFileHandlers(projectDir, projectId, options = {}) {
    const canonicalRoot = fs.realpathSync(path.resolve(projectDir));
    const allowRunner = Boolean(options.allowRunner);
    const SAFE_MODEL_RE = /^[A-Za-z0-9._:/-]{1,80}$/;

    function handleTree() {
        let totalFiles = 0;
        let truncated = false;
        function walk(dir, prefix, depth) {
            if (depth > 6 || truncated) return [];
            let items = [];
            try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
            const dirs = [];
            const files = [];
            for (const entry of items) {
                if (totalFiles >= 500) { truncated = true; break; }
                if (isSensitive(entry.name)) continue;
                const full = path.join(dir, entry.name);
                const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
                let real;
                let st;
                try {
                    real = fs.realpathSync(full);
                    if (!isInsideRoot(canonicalRoot, real)) continue;
                    st = fs.statSync(real);
                } catch { continue; }
                if (st.isDirectory()) {
                    if (IGNORED_DIRS.has(entry.name)) continue;
                    dirs.push({ name: entry.name, path: rel, type: "dir", children: walk(real, rel, depth + 1) });
                } else if (st.isFile()) {
                    if (IGNORED_FILES.has(entry.name)) continue;
                    totalFiles += 1;
                    files.push({
                        name: entry.name,
                        path: rel,
                        type: "file",
                        kind: classifyKind(entry.name).kind,
                        sizeBytes: st.size,
                        updatedAt: st.mtime.toISOString(),
                    });
                }
            }
            dirs.sort((a, b) => a.name.localeCompare(b.name));
            files.sort((a, b) => a.name.localeCompare(b.name));
            return [...dirs, ...files];
        }
        const tree = walk(canonicalRoot, "", 0);
        return {
            projectId,
            localPath: canonicalRoot,
            bound: true,
            exists: true,
            totalFiles,
            truncated,
            tree,
        };
    }

    function handleKbList() {
        const ospecDir = path.join(canonicalRoot, ".ospec");
        const entries = [];
        const seen = new Set();
        if (fs.existsSync(ospecDir)) {
            for (const item of fs.readdirSync(ospecDir, { withFileTypes: true })) {
                if (!item.isFile() || !/\.md$/i.test(item.name) || item.name === "SKILL.md") continue;
                const abs = path.join(ospecDir, item.name);
                const st = fs.statSync(abs);
                const rel = `.ospec/${item.name}`;
                const raw = fs.readFileSync(abs, "utf8").slice(0, 1024);
                const title = raw.match(/^#\s+(.+)$/m)?.[1]?.trim() || item.name.replace(/\.md$/i, "");
                const lower = item.name.toLowerCase();
                const category =
                    lower === "rules.md" ? "rules" :
                    lower === "architecture.md" ? "architecture" :
                    lower === "api.md" ? "api" :
                    lower === "decisions.md" ? "decisions" : "custom";
                seen.add(rel);
                entries.push({ path: rel, name: item.name, title, category, sizeBytes: st.size, updatedAt: st.mtime.toISOString(), source: "ospec_dir" });
            }
        }
        return {
            projectId,
            localPath: canonicalRoot,
            bound: true,
            exists: true,
            hasOspecDir: fs.existsSync(ospecDir),
            entries,
            recommendedTemplates: [
                { path: ".ospec/rules.md", title: "项目执行规则", category: "rules", description: "本项目专属规范与红线", exists: seen.has(".ospec/rules.md") },
                { path: ".ospec/architecture.md", title: "项目框架与技术栈", category: "architecture", description: "核心框架与模块边界", exists: seen.has(".ospec/architecture.md") },
                { path: ".ospec/api.md", title: "API 与数据契约", category: "api", description: "接口与数据结构定义", exists: seen.has(".ospec/api.md") },
                { path: ".ospec/decisions.md", title: "关键决策记录", category: "decisions", description: "手动门禁与关键拍板历史", exists: seen.has(".ospec/decisions.md") },
            ],
        };
    }

    function handleContent(params) {
        const rel = normalizeRel(params.path);
        const abs = path.resolve(canonicalRoot, ...rel.split("/"));
        if (!fs.existsSync(abs)) throw new Error(`File not found: ${rel}`);
        const real = fs.realpathSync(abs);
        if (!isInsideRoot(canonicalRoot, real)) throw new Error("Path escape blocked");
        const st = fs.statSync(real);
        const { kind, mimeType } = classifyKind(rel);
        const ext = path.extname(rel).toLowerCase();
        if (kind === "image") {
            return {
                projectId,
                path: rel,
                name: path.basename(rel),
                kind,
                mimeType,
                sizeBytes: st.size,
                updatedAt: st.mtime.toISOString(),
                editable: false,
                content: null,
                table: null,
                rawUrl: `/api/projects/${encodeURIComponent(projectId)}/files/raw?source=bridge&path=${encodeURIComponent(rel)}`,
            };
        }
        const buf = fs.readFileSync(real);
        if (buf.includes(0)) throw new Error("Binary file preview not supported via bridge");
        const content = buf.toString("utf8");
        const table = kind === "table" && (ext === ".csv" || ext === ".tsv")
            ? parseCsvSimple(content, ext === ".tsv" ? "\t" : ",")
            : null;
        return {
            projectId,
            path: rel,
            name: path.basename(rel),
            kind,
            mimeType,
            sizeBytes: st.size,
            updatedAt: st.mtime.toISOString(),
            editable: false,
            content,
            table,
            rawUrl: null,
        };
    }

    function handleRaw(params) {
        const rel = normalizeRel(params.path);
        const abs = path.resolve(canonicalRoot, ...rel.split("/"));
        const real = fs.realpathSync(abs);
        if (!isInsideRoot(canonicalRoot, real)) throw new Error("Path escape blocked");
        const { kind, mimeType } = classifyKind(rel);
        if (kind !== "image") throw new Error("Image only");
        const buf = fs.readFileSync(real);
        return { base64: buf.toString("base64"), mimeType, isSvg: mimeType === "image/svg+xml" };
    }

    const activeRunners = new Map();

    function safeGit(args) {
        try {
            return execFileSync("git", args, {
                cwd: canonicalRoot,
                encoding: "utf8",
                timeout: 8000,
                maxBuffer: 4 * 1024 * 1024,
                stdio: ["ignore", "pipe", "pipe"],
            });
        } catch {
            return null;
        }
    }

    function handleGitDiff() {
        const isRepo = safeGit(["rev-parse", "--is-inside-work-tree"]);
        if (!isRepo || isRepo.trim() !== "true") {
            return {
                source: "bridge",
                branch: null,
                commitSha: null,
                clean: true,
                truncated: false,
                files: [],
                diffText: "",
                message: "桥接目录尚未初始化 Git 仓库",
            };
        }
        const branch = safeGit(["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || null;
        const commitSha = safeGit(["rev-parse", "--short", "HEAD"])?.trim() || null;
        const statusRaw = safeGit(["status", "--porcelain=v1"]) || "";
        const files = [];
        for (const line of statusRaw.split(/\r?\n/)) {
            if (!line || line.length < 4) continue;
            const status = line.slice(0, 2).trim() || "M";
            const filePath = line.slice(3).trim().replace(/^"|"$/g, "").replace(/\\/g, "/");
            if (!filePath || isSensitive(path.basename(filePath))) continue;
            files.push({ status, path: filePath, additions: 0, deletions: 0 });
        }
        let diffText = "";
        const tracked = files.filter((f) => f.status !== "??").map((f) => f.path).slice(0, 50);
        if (tracked.length > 0) {
            diffText =
                safeGit(["diff", "--no-color", "--unified=3", "HEAD", "--", ...tracked]) ||
                safeGit(["diff", "--no-color", "--unified=3", "--", ...tracked]) ||
                "";
        } else if (files.length === 0 && commitSha) {
            diffText = safeGit(["show", "--no-color", "--unified=3", "--stat", "--patch", "-n", "1", "HEAD"]) || "";
        }
        let truncated = false;
        if (diffText.length > 160000) {
            diffText = diffText.slice(0, 160000) + "\n... [Diff truncated]";
            truncated = true;
        }
        return { source: "bridge", branch, commitSha, clean: files.length === 0, truncated, files, diffText };
    }

    function assertRunnerAllowed() {
        if (!allowRunner) {
            throw new Error(
                "安全限制：本机 Bridge 默认处于只读安全模式（仅开放文件预览与 Git Diff）。如需允许远端工作台拉起本机 AI CLI，请在本地显式执行 ospec bridge --allow-runner",
            );
        }
    }

    function pruneBridgeRunners() {
        if (activeRunners.size <= 30) return;
        for (const [id, rec] of activeRunners.entries()) {
            if (activeRunners.size <= 30) break;
            if (rec.status !== "running") {
                activeRunners.delete(id);
            }
        }
    }

    function handleRunnerSpawn(params) {
        assertRunnerAllowed();
        const runnerId = params.runnerId || `brgrun-${Date.now().toString(36)}`;
        const runner = params.runner || "claude";
        if (runner === "custom" || params.customCommand) {
            throw new Error("安全限制：本机 Bridge 永久禁止执行远端下发的 custom 自定义 Shell 命令");
        }
        if (!["claude", "codex", "agy"].includes(runner)) {
            throw new Error(`不支持的受管 AI CLI 类型: ${runner}`);
        }

        const prompt = String(params.prompt || "");
        const model = params.model ? String(params.model).trim() : "";
        if (model && (!SAFE_MODEL_RE.test(model) || model.startsWith("-"))) {
            throw new Error("模型参数包含非法字符");
        }

        // Enrich PATH on macOS/Linux so Homebrew (/opt/homebrew/bin) & ~/.local/bin CLIs always resolve
        const home = os.homedir();
        const currentPath = process.env.PATH || "";
        const enrichedPath =
            process.platform === "win32"
                ? currentPath
                : [
                      "/opt/homebrew/bin",
                      "/usr/local/bin",
                      path.join(home, ".local", "bin"),
                      path.join(home, "Library", "pnpm"),
                      path.join(home, ".npm-global", "bin"),
                      path.join(home, ".bun", "bin"),
                      currentPath,
                  ]
                      .filter(Boolean)
                      .join(path.delimiter);

        // Pipe prompt safely via child stdin — NEVER concatenate multi-line prompt into shell args!
        let command = "claude";
        let args = ["-p"];
        const shell = process.platform === "win32";
        if (runner === "codex") {
            command = "codex";
            args = ["exec", "-"];
        } else if (runner === "agy") {
            const locator = process.platform === "win32" ? "where" : "which";
            let hasAgy = false;
            let hasGemini = false;
            try {
                execFileSync(locator, ["agy"], {
                    stdio: "ignore",
                    timeout: 2500,
                    env: { ...process.env, PATH: enrichedPath },
                });
                hasAgy = true;
            } catch {
                try {
                    execFileSync(locator, ["gemini"], {
                        stdio: "ignore",
                        timeout: 2500,
                        env: { ...process.env, PATH: enrichedPath },
                    });
                    hasGemini = true;
                } catch {
                    // neither installed
                }
            }
            command = hasAgy ? "agy" : hasGemini ? "gemini" : "agy";
            args = ["-p"];
        }
        if (model) {
            args.push("--model", model);
        }

        const state = {
            status: "running",
            exitCode: null,
            finishedAt: null,
            logs: [{ ts: new Date().toISOString(), stream: "system", text: `桥接端安全启动 ${runner} (stdin 管道)` }],
            child: null,
        };
        const pushLog = (stream, text) => {
            for (const line of String(text).split(/\r?\n/)) {
                if (!line) continue;
                state.logs.push({ ts: new Date().toISOString(), stream, text: line.slice(0, 1500) });
                if (state.logs.length > 250) state.logs.shift();
            }
        };
        const child = spawn(command, args, {
            cwd: canonicalRoot,
            shell,
            detached: process.platform !== "win32",
            stdio: ["pipe", "pipe", "pipe"],
            env: { ...process.env, PATH: enrichedPath },
        });
        state.child = child;
        if (child.stdin) {
            child.stdin.on("error", () => undefined);
            child.stdin.end(prompt, "utf8");
        }
        child.stdout?.on("data", (d) => pushLog("stdout", d.toString("utf8")));
        child.stderr?.on("data", (d) => pushLog("stderr", d.toString("utf8")));
        child.on("error", (err) => {
            pushLog("stderr", err.message);
            state.status = "failed";
            state.exitCode = -1;
            state.finishedAt = new Date().toISOString();
        });
        child.on("close", (code) => {
            if (state.status === "running") state.status = code === 0 ? "completed" : "failed";
            state.exitCode = code ?? 0;
            state.finishedAt = new Date().toISOString();
        });
        activeRunners.set(runnerId, state);
        pruneBridgeRunners();
        return {
            runnerId,
            commandPreview: `${command} ${args.join(" ")} <stdin:${prompt.length} chars>`.slice(0, 120),
            workingDir: canonicalRoot,
            worktreePath: null,
            branchName: null,
        };
    }

    function handleRunnerLogs(params) {
        assertRunnerAllowed();
        const rec = activeRunners.get(params.runnerId);
        if (!rec) return { status: "completed", exitCode: 0, finishedAt: new Date().toISOString(), logs: [] };
        return { status: rec.status, exitCode: rec.exitCode, finishedAt: rec.finishedAt, logs: rec.logs };
    }

    function handleRunnerStop(params) {
        assertRunnerAllowed();
        const rec = activeRunners.get(params.runnerId);
        if (rec && rec.child && rec.child.pid) {
            try {
                if (process.platform === "win32") {
                    execFileSync("taskkill", ["/PID", String(rec.child.pid), "/T", "/F"], { stdio: "ignore" });
                } else {
                    process.kill(-rec.child.pid, "SIGTERM");
                }
            } catch {
                try { rec.child.kill("SIGTERM"); } catch { /* ignore */ }
            }
            rec.status = "stopped";
            rec.finishedAt = new Date().toISOString();
        }
        return { stopped: true };
    }

    return {
        dispatch(method, params) {
            if (method === "files.tree") return handleTree();
            if (method === "kb.list") return handleKbList();
            if (method === "files.content") return handleContent(params || {});
            if (method === "files.raw") return handleRaw(params || {});
            if (method === "git.diff") return handleGitDiff();
            if (method === "runner.spawn") return handleRunnerSpawn(params || {});
            if (method === "runner.logs") return handleRunnerLogs(params || {});
            if (method === "runner.stop") return handleRunnerStop(params || {});
            throw new Error(`Unsupported bridge method: ${method}`);
        },
    };
}

function startBackgroundBridgeLoop({
    workbenchUrl,
    token,
    projectId,
    projectDir,
    silent = true,
    allowRunner = false,
}) {
    let stopped = false;
    let bridgeId = null;
    const handlers = createLocalFileHandlers(projectDir, projectId, { allowRunner });
    const base = workbenchUrl.replace(/\/+$/, "");
    const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };

    async function loop() {
        while (!stopped) {
            try {
                if (!bridgeId) {
                    const regRes = await fetch(`${base}/api/bridge/register`, {
                        method: "POST",
                        headers,
                        body: JSON.stringify({
                            projectId,
                            machineName: os.hostname(),
                            localPath: path.resolve(projectDir),
                        }),
                    });
                    if (!regRes.ok) {
                        await new Promise((r) => setTimeout(r, 5000));
                        continue;
                    }
                    const regJson = await regRes.json();
                    bridgeId = regJson.bridge?.bridgeId || null;
                    if (!silent && bridgeId) {
                        console.log(`✓ 本机工作区桥接已上线：${bridgeId} (${os.hostname()}) -> ${base}`);
                    }
                }

                const pollRes = await fetch(
                    `${base}/api/bridge/poll?bridgeId=${encodeURIComponent(bridgeId)}&timeoutMs=20000`,
                    { headers },
                );
                if (pollRes.status === 404) {
                    bridgeId = null;
                    continue;
                }
                if (!pollRes.ok) {
                    await new Promise((r) => setTimeout(r, 3000));
                    continue;
                }
                const pollJson = await pollRes.json();
                const req = pollJson.request;
                if (!req) continue;

                let reply;
                try {
                    const data = handlers.dispatch(req.method, req.params);
                    reply = { bridgeId, requestId: req.requestId, ok: true, data };
                } catch (err) {
                    reply = {
                        bridgeId,
                        requestId: req.requestId,
                        ok: false,
                        error: err instanceof Error ? err.message : String(err),
                    };
                }
                await fetch(`${base}/api/bridge/reply`, {
                    method: "POST",
                    headers,
                    body: JSON.stringify(reply),
                });
            } catch {
                bridgeId = null;
                await new Promise((r) => setTimeout(r, 4000));
            }
        }
    }

    const promise = loop();
    return {
        stop() {
            stopped = true;
        },
        promise,
    };
}

class BridgeCommand extends BaseCommand {
    async execute(args = []) {
        let projectDir = process.cwd();
        let allowRunner = false;
        for (let i = 0; i < args.length; i += 1) {
            if (args[i] === "--path" && args[i + 1]) {
                projectDir = path.resolve(args[i + 1]);
                i += 1;
            } else if (args[i] === "--allow-runner") {
                allowRunner = true;
            }
        }
        const auth = resolveWorkbenchAuth(projectDir);
        if (!auth.workbenchUrl || !auth.projectId || !auth.token) {
            throw new Error(
                "尚未配置工作台连接或 PAT。请先执行：ospec connect <workbench-url> --token <pat>",
            );
        }
        this.info(
            `正在将本机目录 ${projectDir} 桥接到远端工作台 ${auth.workbenchUrl} (${allowRunner ? "已授权远端 AI CLI 执行" : "默认只读安全模式"}) ...`,
        );
        const runner = startBackgroundBridgeLoop({
            workbenchUrl: auth.workbenchUrl,
            token: auth.token,
            projectId: auth.projectId,
            projectDir,
            silent: false,
            allowRunner,
        });
        process.on("SIGINT", () => {
            runner.stop();
            process.exit(0);
        });
        await runner.promise;
    }
}

exports.BridgeCommand = BridgeCommand;
