const __ospecModuleTag = {};
void __ospecModuleTag;
Object.defineProperty(exports, "__esModule", { value: true });
exports.BridgeCommand = void 0;
exports.createLocalFileHandlers = createLocalFileHandlers;
exports.startBackgroundBridgeLoop = startBackgroundBridgeLoop;
exports.ensurePersonalBridgeDaemon = ensurePersonalBridgeDaemon;
exports.autoWakePersonalBridgeIfConfigured = autoWakePersonalBridgeIfConfigured;
exports.getPersonalBridgeStatus = getPersonalBridgeStatus;
exports.stopPersonalBridgeDaemon = stopPersonalBridgeDaemon;
exports.detectGitProxyArgs = detectGitProxyArgs;
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawn } = require("child_process");
const { BaseCommand } = require("./BaseCommand");
const { expandTildePath, getCredentialsPath, lookupLocalProjectPath, registerLocalProjectPath, resolveWorkbenchAuth, } = require("../workbench/config");
const { auditLocalKbCoverage, bootstrapLocalKb, locateLocalKbSlices, migrateExternalWorkflowKb, rebuildLocalLivingIndex, scanLocalFourLayerKb, } = require("../workbench/kb-engine");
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
function getPlatformDisplayName() {
    const arch = os.arch();
    if (process.platform === "win32")
        return `Windows (${arch})`;
    if (process.platform === "darwin") {
        return `macOS (${arch === "arm64" ? "Apple Silicon" : arch === "x64" ? "Intel" : arch})`;
    }
    if (process.platform === "freebsd")
        return `FreeBSD (${arch})`;
    if (process.platform === "linux") {
        let isWsl = Boolean(process.env.WSL_DISTRO_NAME || process.env.WSL_INTEROP);
        if (!isWsl) {
            try {
                isWsl = /microsoft|wsl/i.test(fs.readFileSync("/proc/version", "utf8"));
            }
            catch {
                isWsl = false;
            }
        }
        return isWsl ? `Linux (WSL2 · ${arch})` : `Linux (${arch})`;
    }
    return `${process.platform} (${arch})`;
}
function isForeignOsPath(rawPath) {
    const trimmed = String(rawPath || "").trim();
    if (!trimmed)
        return false;
    const looksWin = /^[A-Za-z]:[\\/]/.test(trimmed) || /^\\\\[^\\]+\\/.test(trimmed);
    if (process.platform === "win32") {
        // Pure POSIX root paths like /Users/alice/... or /home/bob/... are foreign on Windows
        return trimmed.startsWith("/") && !trimmed.startsWith("//");
    }
    return looksWin;
}
function detectGitProxyArgs(repoUrl, cwd) {
    if (!repoUrl || !/github\.com|gitlab\.com|bitbucket\.org/i.test(repoUrl))
        return [];
    if (process.env.HTTPS_PROXY ||
        process.env.https_proxy ||
        process.env.HTTP_PROXY ||
        process.env.http_proxy ||
        process.env.ALL_PROXY ||
        process.env.all_proxy) {
        return [];
    }
    try {
        const configured = execFileSync("git", ["config", "--get", "http.proxy"], {
            cwd: cwd && fs.existsSync(cwd) ? cwd : os.homedir(),
            encoding: "utf8",
            timeout: 2000,
            windowsHide: true,
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        if (configured)
            return [];
    }
    catch {
        // no explicit git http.proxy configured
    }
    if (process.platform === "win32") {
        try {
            const regOut = execFileSync("reg", ["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings"], { encoding: "utf8", timeout: 3000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
            const enabled = /ProxyEnable\s+REG_DWORD\s+0x1\b/i.test(regOut);
            if (!enabled)
                return [];
            const srvMatch = /ProxyServer\s+REG_SZ\s+([^\r\n]+)/i.exec(regOut);
            if (!srvMatch)
                return [];
            let proxyVal = srvMatch[1].trim();
            if (proxyVal.includes("=")) {
                const httpsPart = proxyVal.split(";").find((s) => s.startsWith("https=") || s.startsWith("http="));
                if (httpsPart)
                    proxyVal = httpsPart.split("=")[1].trim();
            }
            if (!proxyVal)
                return [];
            const proxyUrl = /^[a-zA-Z0-9+.-]+:\/\//.test(proxyVal) ? proxyVal : `http://${proxyVal}`;
            return ["-c", `http.proxy=${proxyUrl}`, "-c", `https.proxy=${proxyUrl}`];
        }
        catch {
            return [];
        }
    }
    if (process.platform === "darwin") {
        try {
            const scOut = execFileSync("scutil", ["--proxy"], {
                encoding: "utf8",
                timeout: 2500,
                stdio: ["ignore", "pipe", "ignore"],
            });
            const readField = (key) => {
                const m = new RegExp(`^\\s*${key}\\s*:\\s*([^\\r\\n]+)`, "m").exec(scOut);
                return m ? m[1].trim() : "";
            };
            if (readField("HTTPSEnable") === "1" && readField("HTTPSProxy") && readField("HTTPSPort")) {
                const p = `http://${readField("HTTPSProxy")}:${readField("HTTPSPort")}`;
                return ["-c", `http.proxy=${p}`, "-c", `https.proxy=${p}`];
            }
            if (readField("HTTPEnable") === "1" && readField("HTTPProxy") && readField("HTTPPort")) {
                const p = `http://${readField("HTTPProxy")}:${readField("HTTPPort")}`;
                return ["-c", `http.proxy=${p}`, "-c", `https.proxy=${p}`];
            }
            if (readField("SOCKSEnable") === "1" && readField("SOCKSProxy") && readField("SOCKSPort")) {
                const p = `socks5h://${readField("SOCKSProxy")}:${readField("SOCKSPort")}`;
                return ["-c", `http.proxy=${p}`, "-c", `https.proxy=${p}`];
            }
        }
        catch {
            return [];
        }
        return [];
    }
    if (process.platform === "linux") {
        try {
            const mode = execFileSync("gsettings", ["get", "org.gnome.system.proxy", "mode"], {
                encoding: "utf8",
                timeout: 2000,
                stdio: ["ignore", "pipe", "ignore"],
            })
                .trim()
                .replace(/^'|'$/g, "");
            if (mode === "manual") {
                const host = execFileSync("gsettings", ["get", "org.gnome.system.proxy.http", "host"], {
                    encoding: "utf8",
                    timeout: 2000,
                    stdio: ["ignore", "pipe", "ignore"],
                })
                    .trim()
                    .replace(/^'|'$/g, "");
                const port = execFileSync("gsettings", ["get", "org.gnome.system.proxy.http", "port"], {
                    encoding: "utf8",
                    timeout: 2000,
                    stdio: ["ignore", "pipe", "ignore"],
                }).trim();
                if (host && Number(port) > 0) {
                    const p = `http://${host}:${port}`;
                    return ["-c", `http.proxy=${p}`, "-c", `https.proxy=${p}`];
                }
            }
        }
        catch {
            return [];
        }
    }
    return [];
}
function getBridgeStatePath() {
    return path.join(path.dirname(getCredentialsPath()), "bridge-daemon.json");
}
function getBridgeLogPath() {
    return path.join(path.dirname(getCredentialsPath()), "logs", "bridge.log");
}
function readBridgeState() {
    const p = getBridgeStatePath();
    if (!fs.existsSync(p))
        return {};
    try {
        return JSON.parse(fs.readFileSync(p, "utf8")) || {};
    }
    catch {
        return {};
    }
}
function writeBridgeState(state) {
    const p = getBridgeStatePath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(state, null, 2) + "\n", "utf8");
}
function isPidAlive(pid) {
    if (!pid || !Number.isInteger(pid))
        return false;
    try {
        process.kill(pid, 0);
        return true;
    }
    catch {
        return false;
    }
}
function findLatestNvmBinDir(home) {
    const nvmDir = (process.env.NVM_DIR && process.env.NVM_DIR.trim()) || path.join(home, ".nvm");
    const versionsDir = path.join(nvmDir, "versions", "node");
    try {
        if (!fs.existsSync(versionsDir))
            return "";
        const entries = fs
            .readdirSync(versionsDir)
            .filter((n) => /^v?\d+\./.test(n))
            .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
        for (const ver of entries) {
            const binDir = path.join(versionsDir, ver, "bin");
            if (fs.existsSync(binDir))
                return binDir;
        }
    }
    catch {
        // ignore unreadable nvm directory
    }
    return "";
}
function getEnrichedPath() {
    const home = os.homedir();
    const currentPath = process.env.PATH || "";
    const nodeDir = path.dirname(process.execPath);
    const extraDirs = [nodeDir];
    if (process.platform === "win32") {
        extraDirs.push(path.join(home, "AppData", "Roaming", "npm"), path.join(home, "AppData", "Local", "pnpm"), path.join(home, "AppData", "Local", "Microsoft", "WinGet", "Links"));
        if (process.env.APPDATA)
            extraDirs.push(path.join(process.env.APPDATA, "npm"));
        if (process.env.PNPM_HOME)
            extraDirs.push(process.env.PNPM_HOME);
        if (process.env.LOCALAPPDATA) {
            extraDirs.push(path.join(process.env.LOCALAPPDATA, "pnpm"));
            extraDirs.push(path.join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Links"));
        }
        if (process.env.FNM_MULTISHELL_PATH)
            extraDirs.push(process.env.FNM_MULTISHELL_PATH);
        if (process.env.NVM_SYMLINK)
            extraDirs.push(process.env.NVM_SYMLINK);
        extraDirs.push(path.join(home, ".volta", "bin"), path.join(home, "scoop", "shims"), path.join(home, ".bun", "bin"), path.join(home, ".cargo", "bin"));
        if (process.env.ProgramFiles) {
            extraDirs.push(path.join(process.env.ProgramFiles, "nodejs"), path.join(process.env.ProgramFiles, "Git", "cmd"));
        }
    }
    else {
        if (process.env.PNPM_HOME)
            extraDirs.push(process.env.PNPM_HOME);
        if (process.env.FNM_MULTISHELL_PATH)
            extraDirs.push(process.env.FNM_MULTISHELL_PATH);
        const nvmBin = findLatestNvmBinDir(home);
        if (nvmBin)
            extraDirs.push(nvmBin);
        extraDirs.push("/opt/homebrew/bin", "/opt/homebrew/sbin", "/usr/local/bin", "/usr/local/sbin", "/opt/local/bin", "/home/linuxbrew/.linuxbrew/bin", "/snap/bin", path.join(home, ".local", "bin"), path.join(home, "Library", "pnpm"), path.join(home, ".local", "share", "pnpm"), path.join(home, ".volta", "bin"), path.join(home, ".asdf", "shims"), path.join(home, ".local", "share", "mise", "shims"), path.join(home, ".yarn", "bin"), path.join(home, ".config", "yarn", "global", "node_modules", ".bin"), path.join(home, ".npm-global", "bin"), path.join(home, ".bun", "bin"), path.join(home, ".cargo", "bin"));
    }
    const normKey = (p) => (process.platform === "win32" ? p.toLowerCase() : p);
    const existing = new Set(currentPath
        .split(path.delimiter)
        .map((s) => s.trim())
        .filter(Boolean)
        .map(normKey));
    const prepended = [];
    for (const d of extraDirs) {
        if (!d)
            continue;
        const k = normKey(d);
        if (existing.has(k))
            continue;
        try {
            if (fs.existsSync(d)) {
                existing.add(k);
                prepended.push(d);
            }
        }
        catch {
            // ignore unreadable entries
        }
    }
    return [...prepended, currentPath].filter(Boolean).join(path.delimiter);
}
function resolveLocalBinary(binName, enrichedPath) {
    const dirs = String(enrichedPath || "")
        .split(path.delimiter)
        .map((d) => d.trim().replace(/^"|"$/g, ""))
        .filter(Boolean);
    const exts = process.platform === "win32"
        ? [".exe", ".cmd", ".bat", ""]
        : [""];
    for (const dir of dirs) {
        for (const ext of exts) {
            const candidate = path.join(dir, ext && binName.toLowerCase().endsWith(ext) ? binName : `${binName}${ext}`);
            try {
                if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
                    return candidate;
                }
            }
            catch {
                // ignore unreadable PATH entries
            }
        }
    }
    return null;
}
function buildSafeCliSpawnSpec(binName, args, enrichedPath) {
    const resolved = resolveLocalBinary(binName, enrichedPath);
    const target = resolved || binName;
    if (process.platform !== "win32" || /\.exe$/i.test(target)) {
        return {
            command: target,
            args,
            shell: false,
            windowsVerbatimArguments: false,
        };
    }
    const comspec = process.env.ComSpec || "cmd.exe";
    const quoteWinToken = (tok) => /[\s"&|<>^()]/.test(tok) ? `"${tok.replace(/"/g, '""')}"` : tok;
    const innerCmd = [`"${target}"`, ...args.map(quoteWinToken)].join(" ");
    return {
        command: comspec,
        args: ["/d", "/s", "/c", `"${innerCmd}"`],
        shell: false,
        windowsVerbatimArguments: true,
    };
}
function listPersonalSkillTargets() {
    const home = os.homedir();
    return [
        {
            provider: "claude-code",
            label: "Claude Code",
            targetDir: path.join(home, ".claude", "skills", "ospec-workbench"),
        },
        {
            provider: "codex",
            label: "OpenAI Codex",
            targetDir: path.join(home, ".codex", "skills", "ospec-workbench"),
        },
        {
            provider: "gemini",
            label: "Gemini / Antigravity",
            targetDir: path.join(home, ".gemini", "config", "skills", "ospec-workbench"),
        },
        {
            provider: "cursor",
            label: "Cursor",
            targetDir: path.join(home, ".cursor", "skills", "ospec-workbench"),
        },
    ];
}
function isSensitive(seg) {
    return seg === ".git" || FORBIDDEN_PATTERNS.some((re) => re.test(seg));
}
function normalizeWinDriveCase(p) {
    if (process.platform === "win32" && /^[a-z]:[\\/]/i.test(p)) {
        return p[0].toUpperCase() + p.slice(1);
    }
    return p;
}
function isInsideRoot(root, target) {
    const rel = path.relative(normalizeWinDriveCase(root), normalizeWinDriveCase(target));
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
    if (ext === ".md" || ext === ".mdx")
        return { kind: "markdown", mimeType: "text/markdown; charset=utf-8" };
    if (ext === ".csv")
        return { kind: "table", mimeType: "text/csv; charset=utf-8" };
    if (ext === ".tsv")
        return { kind: "table", mimeType: "text/tab-separated-values; charset=utf-8" };
    if (ext === ".xlsx")
        return { kind: "table", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
    if (IMAGE_MIMES[ext])
        return { kind: "image", mimeType: IMAGE_MIMES[ext] };
    if ([".ts", ".tsx", ".js", ".jsx", ".json", ".yaml", ".yml", ".py", ".cs", ".go", ".rs", ".css", ".html", ".sql", ".lua"].includes(ext)) {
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
            if (ch === '"' && clean[i + 1] === '"') {
                cell += '"';
                i += 1;
            }
            else if (ch === '"') {
                inQuotes = false;
            }
            else {
                cell += ch;
            }
        }
        else if (ch === '"') {
            inQuotes = true;
        }
        else if (ch === delimiter) {
            row.push(cell);
            cell = "";
        }
        else if (ch === "\r" || ch === "\n") {
            if (ch === "\r" && clean[i + 1] === "\n")
                i += 1;
            row.push(cell);
            rows.push(row);
            row = [];
            cell = "";
        }
        else {
            cell += ch;
        }
    }
    if (cell.length > 0 || row.length > 0) {
        row.push(cell);
        rows.push(row);
    }
    while (rows.length > 0 && rows[rows.length - 1].every((c) => !c.trim()))
        rows.pop();
    if (rows.length === 0)
        return { format: delimiter === "\t" ? "tsv" : "csv", headers: [], rows: [], totalRows: 0, truncated: false };
    return {
        format: delimiter === "\t" ? "tsv" : "csv",
        headers: rows[0],
        rows: rows.slice(1, 501),
        totalRows: rows.length - 1,
        truncated: rows.length - 1 > 500,
    };
}
const SYSTEM_BLOCKED_PREFIXES_POSIX = [
    "/etc",
    "/private/etc",
    "/system",
    "/proc",
    "/sys",
    "/dev",
    "/boot",
    "/root/.ssh",
    "/var/root/.ssh",
    "/private/var/root/.ssh",
];
function isBlockedSystemDir(absPath) {
    const norm = absPath.toLowerCase();
    if (process.platform === "win32") {
        const winBlocked = [
            process.env.SystemRoot || "c:\\windows",
            process.env.ProgramFiles || "c:\\program files",
            process.env["ProgramFiles(x86)"] || "c:\\program files (x86)",
            process.env.ProgramData || "c:\\programdata",
        ]
            .filter(Boolean)
            .map((s) => String(s).toLowerCase().replace(/\\+$/, ""));
        return winBlocked.some((p) => norm === p || norm.startsWith(p + "\\"));
    }
    if (norm === "/")
        return true;
    return SYSTEM_BLOCKED_PREFIXES_POSIX.some((p) => norm === p || norm.startsWith(p + "/"));
}
function createLocalFileHandlers(projectDir, projectId, options = {}) {
    const expandedInitDir = expandTildePath(projectDir || os.homedir());
    const defaultRoot = fs.existsSync(path.resolve(expandedInitDir))
        ? fs.realpathSync(path.resolve(expandedInitDir))
        : os.homedir();
    const isHostBridge = !projectId || projectId === "*";
    const allowRunner = Boolean(options.allowRunner);
    const SAFE_MODEL_RE = /^[A-Za-z0-9._:/-]{1,80}$/;
    const SAFE_GIT_REF_RE = /^[A-Za-z0-9._/-]{1,120}$/;
    function resolveRoot(params) {
        const targetProjectId = (params && typeof params.projectId === "string" && params.projectId.trim()) ||
            (!isHostBridge ? projectId : "");
        if (isHostBridge) {
            const rawParamPath = params && typeof params.projectLocalPath === "string" ? params.projectLocalPath.trim() : "";
            if (rawParamPath && !isForeignOsPath(rawParamPath)) {
                const candidate = path.resolve(expandTildePath(rawParamPath));
                if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
                    const real = fs.realpathSync(candidate);
                    if (isBlockedSystemDir(real)) {
                        throw new Error(`安全限制：禁止将系统敏感目录作为项目目录 (${real})`);
                    }
                    if (targetProjectId) {
                        registerLocalProjectPath(targetProjectId, real);
                    }
                    return real;
                }
            }
            // Fallback to this workstation's own local project-paths.json registry (mixed-OS team isolation!)
            if (targetProjectId) {
                const registered = lookupLocalProjectPath(targetProjectId);
                if (registered && !isForeignOsPath(registered)) {
                    const candidate = path.resolve(expandTildePath(registered));
                    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
                        const real = fs.realpathSync(candidate);
                        if (!isBlockedSystemDir(real)) {
                            return real;
                        }
                    }
                }
            }
            if (rawParamPath && isForeignOsPath(rawParamPath)) {
                throw new Error(`该项目当前记录的路径 (${rawParamPath}) 属于其他操作系统的协作成员电脑。请在你的电脑 (${os.hostname()} · ${getPlatformDisplayName()}) 上绑定或克隆本机项目目录`);
            }
            if (rawParamPath) {
                throw new Error(`你的电脑上不存在该本地目录: ${path.resolve(expandTildePath(rawParamPath))}`);
            }
            throw new Error("该项目尚未绑定你电脑上的本地目录");
        }
        return defaultRoot;
    }
    function handleEnvStatus() {
        const enrichedPath = getEnrichedPath();
        const claudeBin = resolveLocalBinary("claude", enrichedPath);
        const codexBin = resolveLocalBinary("codex", enrichedPath);
        const agyBin = resolveLocalBinary("agy", enrichedPath);
        const geminiBin = resolveLocalBinary("gemini", enrichedPath);
        const ospecBin = resolveLocalBinary("ospec", enrichedPath);
        const agyResolved = agyBin ? "agy" : geminiBin ? "gemini" : null;
        const agyPath = agyBin || geminiBin || null;
        const runners = [
            {
                id: "claude",
                label: "Claude Code",
                available: Boolean(claudeBin),
                resolvedCommand: claudeBin ? "claude -p" : null,
                binaryPath: claudeBin,
                hint: claudeBin ? "你的电脑已就绪 · 直接复用本地登录态" : "未在你的电脑 PATH 检测到 claude CLI",
            },
            {
                id: "codex",
                label: "OpenAI Codex",
                available: Boolean(codexBin),
                resolvedCommand: codexBin ? "codex exec -" : null,
                binaryPath: codexBin,
                hint: codexBin ? "你的电脑已就绪 · 直接复用本地登录态" : "未在你的电脑 PATH 检测到 codex CLI",
            },
            {
                id: "agy",
                label: "Gemini CLI / Antigravity",
                available: Boolean(agyPath),
                resolvedCommand: agyResolved ? `${agyResolved} -p` : null,
                binaryPath: agyPath,
                fallbackUsed: Boolean(!agyBin && geminiBin),
                hint: agyBin
                    ? "你的电脑已就绪 (agy -p)"
                    : geminiBin
                        ? "你的电脑已就绪 · 自动调用 gemini -p 执行"
                        : "未在你的电脑 PATH 检测到 gemini 或 agy CLI",
            },
            {
                id: "ospec",
                label: "Ospec CLI",
                available: Boolean(ospecBin),
                resolvedCommand: ospecBin ? "ospec" : null,
                binaryPath: ospecBin,
                hint: ospecBin ? "你的电脑已就绪 · 后台个人开发机桥接在线" : "未在你的电脑 PATH 检测到 ospec CLI",
            },
        ];
        const installedSkills = listPersonalSkillTargets().map((t) => ({
            provider: t.provider,
            label: t.label,
            targetDir: t.targetDir,
            installed: fs.existsSync(path.join(t.targetDir, "SKILL.md")),
        }));
        return {
            checkedAt: new Date().toISOString(),
            bridgePlatform: getPlatformDisplayName(),
            runners,
            ospecCliAvailable: Boolean(ospecBin),
            ospecBinaryPath: ospecBin,
            localCredentialReady: true,
            installedSkills,
        };
    }
    function handleEnvSyncSkills(params) {
        const targets = listPersonalSkillTargets();
        const localBundledSkillCandidates = [
            path.resolve(__dirname, "..", "workbench-app", "skills", "ospec-workbench", "SKILL.md"),
            path.resolve(__dirname, "..", "..", "assets", "global-skills", "codex", "ospec-workbench", "SKILL.md"),
            path.resolve(__dirname, "..", "..", ".skills", "ospec-workbench", "SKILL.md"),
            path.resolve(__dirname, "..", "..", "skills", "ospec-workbench", "SKILL.md"),
        ];
        let skillContent = "";
        for (const c of localBundledSkillCandidates) {
            if (fs.existsSync(c)) {
                try {
                    skillContent = fs.readFileSync(c, "utf8").trim();
                    if (skillContent)
                        break;
                }
                catch { /* ignore */ }
            }
        }
        if (!skillContent && params && typeof params.skillMarkdown === "string") {
            skillContent = params.skillMarkdown.trim();
        }
        if (!skillContent) {
            throw new Error("未找到可同步的 ospec-workbench SKILL.md 模板");
        }
        const results = targets.map((t) => {
            try {
                fs.mkdirSync(t.targetDir, { recursive: true });
                fs.writeFileSync(path.join(t.targetDir, "SKILL.md"), `${skillContent}\n`, "utf8");
                return {
                    provider: t.provider,
                    label: t.label,
                    targetDir: t.targetDir,
                    ok: true,
                    message: "已同步至你的电脑",
                };
            }
            catch (err) {
                return {
                    provider: t.provider,
                    label: t.label,
                    targetDir: t.targetDir,
                    ok: false,
                    message: err instanceof Error ? err.message : "写入失败",
                };
            }
        });
        const okCount = results.filter((r) => r.ok).length;
        return {
            synced: okCount > 0,
            localCredentialReady: true,
            targets: results,
            message: `已在你的电脑 (${os.hostname()}) 同步 ${okCount}/${results.length} 个 AI 客户端 Skill`,
        };
    }
    function handleFsBrowse(params) {
        const rawDir = params && typeof params.dir === "string" ? params.dir.trim() : "";
        // On Windows, support virtual "::drives" root so users can switch between C:\, D:\, E:\, F:\
        if (process.platform === "win32" && rawDir === "::drives") {
            const entries = [];
            for (const code of "CDEFGHIJKLMNOPQRSTUVWXYZ") {
                const drive = `${code}:\\`;
                if (fs.existsSync(drive)) {
                    entries.push({ name: `${code}: 盘 (${drive})`, path: drive, hasGit: false, hasOspec: false });
                }
            }
            return {
                currentPath: "我的电脑 (磁盘列表)",
                parentPath: null,
                rootRestricted: false,
                entries,
            };
        }
        const fallback = os.homedir();
        let targetDir = rawDir ? path.resolve(expandTildePath(rawDir)) : fallback;
        if (!fs.existsSync(targetDir))
            targetDir = fallback;
        try {
            if (!fs.statSync(targetDir).isDirectory())
                targetDir = path.dirname(targetDir);
        }
        catch {
            targetDir = fallback;
        }
        const canonicalCurrent = fs.realpathSync(targetDir);
        const parsed = path.parse(canonicalCurrent);
        const isDriveRoot = canonicalCurrent === parsed.root;
        const parentPath = isDriveRoot
            ? (process.platform === "win32" ? "::drives" : null)
            : path.dirname(canonicalCurrent);
        const entries = [];
        let dirItems = [];
        try {
            dirItems = fs.readdirSync(canonicalCurrent, { withFileTypes: true });
        }
        catch {
            dirItems = [];
        }
        for (const item of dirItems) {
            if (!item.isDirectory())
                continue;
            if (item.name.startsWith(".") || item.name === "node_modules" || item.name === "$RECYCLE.BIN" || item.name === "System Volume Information") {
                continue;
            }
            const full = path.join(canonicalCurrent, item.name);
            let hasGit = false;
            let hasOspec = false;
            try {
                hasGit = fs.existsSync(path.join(full, ".git"));
                hasOspec = fs.existsSync(path.join(full, ".ospec"));
            }
            catch { /* ignore */ }
            entries.push({ name: item.name, path: full, hasGit, hasOspec });
            if (entries.length >= 120)
                break;
        }
        entries.sort((a, b) => {
            const aScore = (a.hasOspec ? 2 : 0) + (a.hasGit ? 1 : 0);
            const bScore = (b.hasOspec ? 2 : 0) + (b.hasGit ? 1 : 0);
            if (bScore !== aScore)
                return bScore - aScore;
            return a.name.localeCompare(b.name);
        });
        return {
            currentPath: canonicalCurrent,
            parentPath,
            rootRestricted: false,
            entries,
        };
    }
    function handleTree(params) {
        const canonicalRoot = resolveRoot(params);
        let totalFiles = 0;
        let truncated = false;
        function walk(dir, prefix, depth) {
            if (depth > 6 || truncated)
                return [];
            let items = [];
            try {
                items = fs.readdirSync(dir, { withFileTypes: true });
            }
            catch {
                return [];
            }
            const dirs = [];
            const files = [];
            for (const entry of items) {
                if (totalFiles >= 500) {
                    truncated = true;
                    break;
                }
                if (isSensitive(entry.name))
                    continue;
                const full = path.join(dir, entry.name);
                const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
                let real;
                let st;
                try {
                    real = fs.realpathSync(full);
                    if (!isInsideRoot(canonicalRoot, real))
                        continue;
                    st = fs.statSync(real);
                }
                catch {
                    continue;
                }
                if (st.isDirectory()) {
                    if (IGNORED_DIRS.has(entry.name))
                        continue;
                    dirs.push({ name: entry.name, path: rel, type: "dir", children: walk(real, rel, depth + 1) });
                }
                else if (st.isFile()) {
                    if (IGNORED_FILES.has(entry.name))
                        continue;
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
    function handleKbList(params) {
        const canonicalRoot = resolveRoot(params);
        return scanLocalFourLayerKb(projectId, canonicalRoot);
    }
    function handleKbLocate(params) {
        const canonicalRoot = resolveRoot(params);
        return locateLocalKbSlices(projectId, canonicalRoot, params || {});
    }
    function handleKbAudit(params) {
        const canonicalRoot = resolveRoot(params);
        return auditLocalKbCoverage(projectId, canonicalRoot);
    }
    function handleKbReindex(params) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const projName = (params && params.projectName) || path.basename(canonicalRoot);
        return rebuildLocalLivingIndex(projectId, projName, canonicalRoot);
    }
    function handleKbBootstrap(params) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const projName = (params && params.projectName) || path.basename(canonicalRoot);
        const res = bootstrapLocalKb(projectId, projName, canonicalRoot, {
            force: Boolean(params && params.force),
            scanModules: params && params.scanModules === false ? false : true,
        });
        const refreshed = scanLocalFourLayerKb(projectId, canonicalRoot);
        return { ...res, entries: refreshed.entries };
    }
    function handleKbMigrate(params) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const projName = (params && params.projectName) || path.basename(canonicalRoot);
        const res = migrateExternalWorkflowKb(projectId, projName, canonicalRoot, {
            apply: Boolean(params && params.apply),
            source: params && typeof params.source === "string" ? params.source : "auto",
            scanModules: params && params.scanModules === false ? false : true,
        });
        const refreshed = scanLocalFourLayerKb(projectId, canonicalRoot);
        return { ...res, entries: refreshed.entries };
    }
    function handleContent(params) {
        const canonicalRoot = resolveRoot(params);
        const rel = normalizeRel(params.path);
        const abs = path.resolve(canonicalRoot, ...rel.split("/"));
        if (!fs.existsSync(abs))
            throw new Error(`File not found: ${rel}`);
        const real = fs.realpathSync(abs);
        if (!isInsideRoot(canonicalRoot, real))
            throw new Error("Path escape blocked");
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
        if (buf.includes(0))
            throw new Error("Binary file preview not supported via bridge");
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
            editable: allowRunner && (kind === "markdown" || kind === "code" || kind === "text"),
            content,
            table,
            rawUrl: null,
        };
    }
    function handleSaveFile(params, requireMarkdown = false) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const rel = normalizeRel(params.path);
        if (requireMarkdown && !/\.md$/i.test(rel)) {
            throw new Error("项目知识库仅支持 .md 文档");
        }
        const abs = path.resolve(canonicalRoot, ...rel.split("/"));
        if (!isInsideRoot(canonicalRoot, abs))
            throw new Error("Path escape blocked");
        const parentDir = path.dirname(abs);
        if (!fs.existsSync(parentDir)) {
            fs.mkdirSync(parentDir, { recursive: true });
        }
        const realParent = fs.realpathSync(parentDir);
        if (!isInsideRoot(canonicalRoot, realParent))
            throw new Error("Symlink path escape blocked");
        fs.writeFileSync(abs, String(params.content ?? ""), "utf8");
        return handleContent({ ...params, path: rel });
    }
    function handleRaw(params) {
        const canonicalRoot = resolveRoot(params);
        const rel = normalizeRel(params.path);
        const abs = path.resolve(canonicalRoot, ...rel.split("/"));
        const real = fs.realpathSync(abs);
        if (!isInsideRoot(canonicalRoot, real))
            throw new Error("Path escape blocked");
        const { kind, mimeType } = classifyKind(rel);
        if (kind !== "image")
            throw new Error("Image only");
        const buf = fs.readFileSync(real);
        return { base64: buf.toString("base64"), mimeType, isSvg: mimeType === "image/svg+xml" };
    }
    const activeRunners = new Map();
    function safeGitIn(cwd, args) {
        try {
            return execFileSync("git", args, {
                cwd,
                encoding: "utf8",
                timeout: 12000,
                maxBuffer: 4 * 1024 * 1024,
                windowsHide: true,
                stdio: ["ignore", "pipe", "pipe"],
            });
        }
        catch {
            return null;
        }
    }
    function handleGitDiff(params) {
        const canonicalRoot = resolveRoot(params);
        const isRepo = safeGitIn(canonicalRoot, ["rev-parse", "--is-inside-work-tree"]);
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
        const requestedBranch = params && typeof params.branchName === "string" ? params.branchName.trim() : "";
        if (requestedBranch && SAFE_GIT_REF_RE.test(requestedBranch)) {
            const hasBranch = safeGitIn(canonicalRoot, ["rev-parse", "--verify", requestedBranch]);
            if (hasBranch) {
                const headBranch = safeGitIn(canonicalRoot, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || "HEAD";
                const commitSha = safeGitIn(canonicalRoot, ["rev-parse", "--short", requestedBranch])?.trim() || null;
                let branchIntegration = null;
                if (requestedBranch !== headBranch) {
                    const lrRaw = (safeGitIn(canonicalRoot, ["rev-list", "--left-right", "--count", `HEAD...${requestedBranch}`]) || "").trim();
                    const [behindStr, aheadStr] = lrRaw.split(/\s+/);
                    const behindCount = Number.parseInt(behindStr || "0", 10) || 0;
                    const aheadCount = Number.parseInt(aheadStr || "0", 10) || 0;
                    branchIntegration = {
                        branchName: requestedBranch,
                        targetBranch: headBranch,
                        aheadCount,
                        behindCount,
                        alreadyMerged: aheadCount === 0,
                        canMerge: aheadCount > 0,
                    };
                }
                const nameStatus = safeGitIn(canonicalRoot, ["diff", "--name-status", `HEAD...${requestedBranch}`]) || "";
                const files = [];
                for (const line of nameStatus.split(/\r?\n/)) {
                    if (!line.trim())
                        continue;
                    const parts = line.split("\t");
                    const st = parts[0]?.trim() || "M";
                    const fp = (parts[parts.length - 1] || "").trim().replace(/\\/g, "/");
                    if (!fp || isSensitive(path.basename(fp)))
                        continue;
                    files.push({ status: st, path: fp, additions: 0, deletions: 0 });
                }
                let diffText = safeGitIn(canonicalRoot, ["diff", "--no-color", "--unified=3", `HEAD...${requestedBranch}`]) || "";
                let truncated = false;
                if (diffText.length > 160000) {
                    diffText = diffText.slice(0, 160000) + "\n... [Diff truncated]";
                    truncated = true;
                }
                if (files.length > 0 || diffText.trim().length > 0) {
                    return { source: "bridge", branch: requestedBranch, commitSha, clean: files.length === 0, truncated, files, diffText, branchIntegration };
                }
            }
        }
        const branch = safeGitIn(canonicalRoot, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || null;
        const commitSha = safeGitIn(canonicalRoot, ["rev-parse", "--short", "HEAD"])?.trim() || null;
        const statusRaw = safeGitIn(canonicalRoot, ["status", "--porcelain=v1"]) || "";
        const files = [];
        for (const line of statusRaw.split(/\r?\n/)) {
            if (!line || line.length < 4)
                continue;
            const status = line.slice(0, 2).trim() || "M";
            const filePath = line.slice(3).trim().replace(/^"|"$/g, "").replace(/\\/g, "/");
            if (!filePath || isSensitive(path.basename(filePath)))
                continue;
            files.push({ status, path: filePath, additions: 0, deletions: 0 });
        }
        let diffText = "";
        const tracked = files.filter((f) => f.status !== "??").map((f) => f.path).slice(0, 50);
        if (tracked.length > 0) {
            diffText =
                safeGitIn(canonicalRoot, ["diff", "--no-color", "--unified=3", "HEAD", "--", ...tracked]) ||
                    safeGitIn(canonicalRoot, ["diff", "--no-color", "--unified=3", "--", ...tracked]) ||
                    "";
        }
        else if (files.length === 0 && commitSha) {
            diffText = safeGitIn(canonicalRoot, ["show", "--no-color", "--unified=3", "--stat", "--patch", "-n", "1", "HEAD"]) || "";
        }
        let truncated = false;
        if (diffText.length > 160000) {
            diffText = diffText.slice(0, 160000) + "\n... [Diff truncated]";
            truncated = true;
        }
        return { source: "bridge", branch, commitSha, clean: files.length === 0, truncated, files, diffText };
    }
    function handleGitMerge(params) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const branchName = String(params.branchName || "").trim();
        if (!branchName || !SAFE_GIT_REF_RE.test(branchName) || branchName.startsWith("-")) {
            throw new Error("非法的待合入 Git 分支名");
        }
        const strategy = params.strategy === "squash" ? "squash" : "no-ff";
        const commitMsg = String(params.commitMessage || `feat(ospec): merge ${branchName}`).trim();
        const targetBranch = safeGitIn(canonicalRoot, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || "HEAD";
        if (branchName === targetBranch) {
            throw new Error("目标分支与待合入分支相同");
        }
        let dirtyRaw = safeGitIn(canonicalRoot, ["status", "--porcelain=v1", "--untracked-files=no"]) || "";
        if (dirtyRaw.trim()) {
            const dirtyPaths = dirtyRaw
                .split(/\r?\n/)
                .filter((l) => l.trim().length > 0)
                .map((l) => l.replace(/^\s*[MADRCU?!]+\s+/, "").trim().replace(/^"|"$/g, "").replace(/\\/g, "/"))
                .filter(Boolean);
            const onlyOspecKb = dirtyPaths.length > 0 &&
                dirtyPaths.every((p) => p.startsWith(".ospec/") || p === "docs/project/feature-catalog.md");
            if (onlyOspecKb) {
                safeGitIn(canonicalRoot, ["add", "--", ...dirtyPaths]);
                safeGitIn(canonicalRoot, [
                    "-c",
                    "user.name=OSpec Workbench",
                    "-c",
                    "user.email=workbench@ospec.local",
                    "commit",
                    "-m",
                    "chore(ospec): sync living knowledge base before branch merge",
                ]);
                dirtyRaw = safeGitIn(canonicalRoot, ["status", "--porcelain=v1", "--untracked-files=no"]) || "";
            }
        }
        if (dirtyRaw.trim()) {
            throw new Error(`你电脑上的主分支 (${targetBranch}) 存在未提交改动，请先提交或暂存后再合入任务分支`);
        }
        const ahead = Number.parseInt((safeGitIn(canonicalRoot, ["rev-list", "--count", `HEAD..${branchName}`]) || "0").trim(), 10) || 0;
        if (ahead > 0) {
            try {
                if (strategy === "squash") {
                    execFileSync("git", ["merge", "--squash", branchName], { cwd: canonicalRoot, stdio: "pipe", timeout: 15000, windowsHide: true });
                    execFileSync("git", ["-c", "user.name=OSpec Workbench", "-c", "user.email=workbench@ospec.local", "commit", "-m", commitMsg], {
                        cwd: canonicalRoot,
                        stdio: "pipe",
                        timeout: 15000,
                        windowsHide: true,
                    });
                }
                else {
                    execFileSync("git", ["-c", "user.name=OSpec Workbench", "-c", "user.email=workbench@ospec.local", "merge", "--no-ff", "-m", commitMsg, branchName], {
                        cwd: canonicalRoot,
                        stdio: "pipe",
                        timeout: 15000,
                        windowsHide: true,
                    });
                }
            }
            catch {
                safeGitIn(canonicalRoot, strategy === "squash" ? ["reset", "--hard", "HEAD"] : ["merge", "--abort"]);
                throw new Error(`合入分支 ${branchName} 发生冲突，已自动安全回滚主分支`);
            }
        }
        const mergeCommitSha = safeGitIn(canonicalRoot, ["rev-parse", "--short", "HEAD"])?.trim() || null;
        let branchDeleted = false;
        if (params.deleteBranch !== false) {
            branchDeleted = safeGitIn(canonicalRoot, ["branch", "-D", branchName]) !== null;
        }
        return { targetBranch, mergeCommitSha, branchDeleted };
    }
    function handleGitClone(params) {
        assertRunnerAllowed();
        const repoUrl = String(params.repoUrl || "").trim();
        if (!repoUrl || (!/^https?:\/\//i.test(repoUrl) && !/^git@/i.test(repoUrl))) {
            throw new Error("非法的远端 Git 仓库 URL");
        }
        const branch = params.branch ? String(params.branch).trim() : "";
        if (branch && (!SAFE_GIT_REF_RE.test(branch) || branch.startsWith("-"))) {
            throw new Error("非法的分支名");
        }
        const rawRepoName = String(params.repoName || repoUrl.replace(/\.git$/i, "").split(/[/:]/).pop() || "repo")
            .replace(/[^A-Za-z0-9._-]/g, "-")
            .slice(0, 64);
        const targetDir = params.targetDir && String(params.targetDir).trim()
            ? path.resolve(expandTildePath(String(params.targetDir).trim()))
            : path.resolve(os.homedir(), "ospec-projects", rawRepoName);
        if (isBlockedSystemDir(targetDir)) {
            throw new Error(`安全限制：禁止克隆至系统目录 (${targetDir})`);
        }
        const proxyArgs = detectGitProxyArgs(repoUrl);
        if (!fs.existsSync(path.join(targetDir, ".git"))) {
            fs.mkdirSync(path.dirname(targetDir), { recursive: true });
            const cloneArgs = [...proxyArgs, "clone"];
            if (branch)
                cloneArgs.push("--branch", branch);
            cloneArgs.push(repoUrl, targetDir);
            execFileSync("git", cloneArgs, {
                stdio: "pipe",
                timeout: 120000,
                windowsHide: true,
            });
        }
        if (params.projectId) {
            registerLocalProjectPath(params.projectId, targetDir);
        }
        if (params.projectId && params.workbenchUrl) {
            const ospecDir = path.join(targetDir, ".ospec");
            fs.mkdirSync(ospecDir, { recursive: true });
            fs.writeFileSync(path.join(ospecDir, "project.json"), JSON.stringify({
                ospecVersion: "3.0",
                protocolVersion: "1.0.0",
                workbenchUrl: params.workbenchUrl,
                projectId: params.projectId,
                projectCode: params.projectCode || null,
                projectName: params.projectName || rawRepoName,
                industry: params.industry || "saas",
                localPath: targetDir,
                gitRemoteUrl: repoUrl,
                boundAt: new Date().toISOString(),
            }, null, 2), "utf8");
        }
        const activeBranch = safeGitIn(targetDir, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || branch || "main";
        const commitSha = safeGitIn(targetDir, ["rev-parse", "--short", "HEAD"])?.trim() || null;
        return { localPath: targetDir, branch: activeBranch, commitSha };
    }
    function handleGitPull(params) {
        assertRunnerAllowed();
        const canonicalRoot = resolveRoot(params);
        const remoteOrigin = safeGitIn(canonicalRoot, ["remote", "get-url", "origin"])?.trim() || "";
        const proxyArgs = detectGitProxyArgs(remoteOrigin);
        const out = execFileSync("git", [...proxyArgs, "pull", "--ff-only"], {
            cwd: canonicalRoot,
            encoding: "utf8",
            stdio: ["ignore", "pipe", "pipe"],
            timeout: 60000,
            windowsHide: true,
        }).trim();
        const branch = safeGitIn(canonicalRoot, ["rev-parse", "--abbrev-ref", "HEAD"])?.trim() || null;
        const commitSha = safeGitIn(canonicalRoot, ["rev-parse", "--short", "HEAD"])?.trim() || null;
        return { localPath: canonicalRoot, branch, commitSha, summary: out || "Already up to date." };
    }
    function assertRunnerAllowed() {
        if (!allowRunner) {
            throw new Error("安全限制：本机 Bridge 默认处于只读安全模式（仅开放文件预览与 Git Diff）。如需允许远端工作台拉起本机 AI CLI，请在本地显式执行 ospec bridge --allow-runner");
        }
    }
    function pruneBridgeRunners() {
        if (activeRunners.size <= 30)
            return;
        for (const [id, rec] of activeRunners.entries()) {
            if (activeRunners.size <= 30)
                break;
            if (rec.status !== "running") {
                activeRunners.delete(id);
            }
        }
    }
    const DEFAULT_SHARED_DIRS = ["node_modules", ".venv", "venv", "vendor", "client/node_modules", "server/node_modules", "web/node_modules", "workbench/node_modules"];
    const DEFAULT_COPY_FILES = [".env", ".env.local", ".env.development", ".env.development.local", ".npmrc"];
    function provisionBridgeWorktree(repoRoot, wtPath) {
        let sharedDirs = [...DEFAULT_SHARED_DIRS];
        let copyFiles = [...DEFAULT_COPY_FILES];
        const recipeFile = path.join(repoRoot, ".ospec", "worktree.json");
        if (fs.existsSync(recipeFile)) {
            try {
                const parsed = JSON.parse(fs.readFileSync(recipeFile, "utf8"));
                if (Array.isArray(parsed.sharedDirs))
                    sharedDirs = parsed.sharedDirs;
                if (Array.isArray(parsed.copyFiles))
                    copyFiles = parsed.copyFiles;
            }
            catch { /* ignore */ }
        }
        const wtInclude = path.join(repoRoot, ".worktreeinclude");
        if (fs.existsSync(wtInclude)) {
            try {
                for (const line of fs.readFileSync(wtInclude, "utf8").split(/\r?\n/)) {
                    const t = line.trim();
                    if (t && !t.startsWith("#"))
                        copyFiles.push(t);
                }
            }
            catch { /* ignore */ }
        }
        const linkedDirs = [];
        const copiedFiles = [];
        for (const rawRel of sharedDirs) {
            const rel = String(rawRel || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
            if (!rel || rel.includes("..") || rel.includes(".git"))
                continue;
            const src = path.resolve(repoRoot, ...rel.split("/"));
            const dst = path.resolve(wtPath, ...rel.split("/"));
            if (!isInsideRoot(repoRoot, src) || !isInsideRoot(wtPath, dst))
                continue;
            if (!fs.existsSync(src) || fs.existsSync(dst))
                continue;
            try {
                if (!fs.statSync(src).isDirectory())
                    continue;
                fs.mkdirSync(path.dirname(dst), { recursive: true });
                fs.symlinkSync(src, dst, process.platform === "win32" ? "junction" : "dir");
                linkedDirs.push(rel);
            }
            catch { /* ignore */ }
        }
        for (const rawRel of copyFiles) {
            const rel = String(rawRel || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
            if (!rel || rel.includes("..") || rel.includes(".git"))
                continue;
            const src = path.resolve(repoRoot, ...rel.split("/"));
            const dst = path.resolve(wtPath, ...rel.split("/"));
            if (!isInsideRoot(repoRoot, src) || !isInsideRoot(wtPath, dst))
                continue;
            if (!fs.existsSync(src) || fs.existsSync(dst))
                continue;
            try {
                const st = fs.lstatSync(src);
                if (!st.isFile() || st.isSymbolicLink() || st.size > 512 * 1024)
                    continue;
                fs.mkdirSync(path.dirname(dst), { recursive: true });
                fs.copyFileSync(src, dst);
                copiedFiles.push(rel);
            }
            catch { /* ignore */ }
        }
        try {
            if (linkedDirs.length > 0) {
                fs.writeFileSync(`${wtPath}..ospec-worktree-links.json`, JSON.stringify({ linkedDirs, copiedFiles }), "utf8");
            }
        }
        catch { /* ignore */ }
        return { linkedDirs, copiedFiles };
    }
    function teardownBridgeWorktree(wtPath) {
        if (!wtPath)
            return;
        const sidecar = `${wtPath}..ospec-worktree-links.json`;
        let tracked = [...DEFAULT_SHARED_DIRS];
        if (fs.existsSync(sidecar)) {
            try {
                const p = JSON.parse(fs.readFileSync(sidecar, "utf8"));
                if (Array.isArray(p.linkedDirs))
                    tracked = Array.from(new Set([...tracked, ...p.linkedDirs]));
            }
            catch { /* ignore */ }
        }
        if (fs.existsSync(wtPath)) {
            for (const rel of tracked) {
                const clean = String(rel || "").trim().replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
                if (!clean || clean.includes(".."))
                    continue;
                const dst = path.resolve(wtPath, ...clean.split("/"));
                if (!isInsideRoot(wtPath, dst))
                    continue;
                try {
                    if (fs.lstatSync(dst).isSymbolicLink()) {
                        try {
                            fs.unlinkSync(dst);
                        }
                        catch {
                            if (process.platform === "win32") {
                                fs.rmdirSync(dst);
                            }
                        }
                    }
                }
                catch { /* ignore */ }
            }
        }
        if (fs.existsSync(sidecar)) {
            try {
                fs.unlinkSync(sidecar);
            }
            catch { /* ignore */ }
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
        const canonicalRoot = resolveRoot(params);
        const prompt = String(params.prompt || "");
        const model = params.model ? String(params.model).trim() : "";
        if (model && (!SAFE_MODEL_RE.test(model) || model.startsWith("-"))) {
            throw new Error("模型参数包含非法字符");
        }
        const enrichedPath = getEnrichedPath();
        let workingDir = canonicalRoot;
        let worktreePath = null;
        let branchName = null;
        let provisionSummary = null;
        if (params.useWorktree && safeGitIn(canonicalRoot, ["rev-parse", "--is-inside-work-tree"])?.trim() === "true") {
            const safeTask = String(params.taskCode || "task").toLowerCase().replace(/[^a-z0-9-]+/g, "-");
            const labelSlug = params.branchLabel
                ? String(params.branchLabel).toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 14)
                : "";
            const suffix = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 4);
            const dirTag = labelSlug ? `${safeTask}-${labelSlug}-${suffix}` : `${safeTask}-${suffix}`;
            let canonicalTmp = os.tmpdir();
            try {
                canonicalTmp = fs.realpathSync(canonicalTmp);
            }
            catch { /* keep default tmpdir */ }
            const wtBase = path.join(canonicalTmp, "ospec-worktrees");
            fs.mkdirSync(wtBase, { recursive: true });
            const candidateWt = path.join(wtBase, dirTag);
            const reuseBranch = params.reuseBranch ? String(params.reuseBranch).trim() : "";
            let reused = false;
            if (reuseBranch && SAFE_GIT_REF_RE.test(reuseBranch) && !reuseBranch.startsWith("-")) {
                if (safeGitIn(canonicalRoot, ["rev-parse", "--verify", reuseBranch])) {
                    safeGitIn(canonicalRoot, ["worktree", "prune"]);
                    const out = safeGitIn(canonicalRoot, ["worktree", "add", candidateWt, reuseBranch]);
                    if (out !== null && fs.existsSync(candidateWt)) {
                        workingDir = candidateWt;
                        worktreePath = candidateWt;
                        branchName = reuseBranch;
                        reused = true;
                    }
                }
            }
            if (!reused) {
                const candidateBranch = `ospec/${dirTag}`;
                const added = safeGitIn(canonicalRoot, ["worktree", "add", "-b", candidateBranch, candidateWt, "HEAD"]);
                if (added !== null && fs.existsSync(candidateWt)) {
                    workingDir = candidateWt;
                    worktreePath = candidateWt;
                    branchName = candidateBranch;
                }
            }
            if (worktreePath) {
                const prov = provisionBridgeWorktree(canonicalRoot, worktreePath);
                const notes = [];
                if (reused)
                    notes.push(`复用原任务分支 ${branchName}`);
                if (prov.linkedDirs.length > 0)
                    notes.push(`零拷贝共享依赖 [${prov.linkedDirs.join(", ")}]`);
                if (prov.copiedFiles.length > 0)
                    notes.push(`同步配置 [${prov.copiedFiles.join(", ")}]`);
                if (notes.length > 0)
                    provisionSummary = notes.join(" · ");
            }
        }
        let binName = "claude";
        let cliArgs = ["-p"];
        if (runner === "codex") {
            binName = "codex";
            cliArgs = ["exec", "-"];
        }
        else if (runner === "agy") {
            const hasAgy = Boolean(resolveLocalBinary("agy", enrichedPath));
            const hasGemini = Boolean(resolveLocalBinary("gemini", enrichedPath));
            binName = hasAgy ? "agy" : hasGemini ? "gemini" : "agy";
            cliArgs = ["-p"];
        }
        if (model) {
            cliArgs.push("--model", model);
        }
        const spawnSpec = buildSafeCliSpawnSpec(binName, cliArgs, enrichedPath);
        const state = {
            status: "running",
            exitCode: null,
            finishedAt: null,
            repoRoot: canonicalRoot,
            workingDir,
            worktreePath,
            branchName,
            changedFiles: [],
            logs: [
                {
                    ts: new Date().toISOString(),
                    stream: "system",
                    text: `在你的电脑 (${os.hostname()} · ${getPlatformDisplayName()}) 启动 ${binName}，目录：${workingDir}${branchName ? ` (隔离分支 ${branchName})` : ""}${provisionSummary ? ` · ${provisionSummary}` : ""}`,
                },
            ],
            child: null,
        };
        const pushLog = (stream, text) => {
            for (const line of String(text).split(/\r?\n/)) {
                if (!line)
                    continue;
                state.logs.push({ ts: new Date().toISOString(), stream, text: line.slice(0, 1500) });
                if (state.logs.length > 250)
                    state.logs.shift();
            }
        };
        const child = spawn(spawnSpec.command, spawnSpec.args, {
            cwd: workingDir,
            shell: spawnSpec.shell,
            windowsVerbatimArguments: spawnSpec.windowsVerbatimArguments,
            windowsHide: true,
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
            if (state.status === "running")
                state.status = code === 0 ? "completed" : "failed";
            state.exitCode = code ?? 0;
            state.finishedAt = new Date().toISOString();
            try {
                const porcelain = safeGitIn(workingDir, ["status", "--porcelain=v1"]) || "";
                const changed = [];
                for (const line of porcelain.split(/\r?\n/)) {
                    if (!line || line.length < 4)
                        continue;
                    const fp = line.slice(3).trim().replace(/^"|"$/g, "").replace(/\\/g, "/").replace(/\/+$/, "");
                    const isSharedDep = fp === "node_modules" || fp === ".venv" || fp === "venv" || fp.endsWith("/node_modules");
                    if (fp && !isSensitive(path.basename(fp)) && !isSharedDep)
                        changed.push(fp);
                }
                if (worktreePath && branchName && changed.length > 0) {
                    safeGitIn(worktreePath, ["add", "--", ...changed]);
                    safeGitIn(worktreePath, [
                        "-c",
                        "user.name=OSpec Bridge",
                        "-c",
                        "user.email=bridge@ospec.local",
                        "commit",
                        "-m",
                        `feat(${params.taskCode || "ospec"}): automated changes via ${binName}`,
                    ]);
                }
                if (worktreePath && code === 0) {
                    teardownBridgeWorktree(worktreePath);
                    safeGitIn(canonicalRoot, ["worktree", "remove", "--force", worktreePath]);
                    safeGitIn(canonicalRoot, ["worktree", "prune"]);
                    if (fs.existsSync(worktreePath)) {
                        teardownBridgeWorktree(worktreePath);
                        try {
                            fs.rmSync(worktreePath, { recursive: true, force: true });
                        }
                        catch { /* ignore */ }
                    }
                }
                state.changedFiles = changed;
            }
            catch { /* ignore */ }
        });
        activeRunners.set(runnerId, state);
        pruneBridgeRunners();
        return {
            runnerId,
            commandPreview: `${binName} ${cliArgs.join(" ")} <stdin:${prompt.length} chars>`.slice(0, 120),
            workingDir,
            worktreePath,
            branchName,
            provisionSummary,
        };
    }
    function handleRunnerLogs(params) {
        assertRunnerAllowed();
        const rec = activeRunners.get(params.runnerId);
        if (!rec)
            return { status: "completed", exitCode: 0, finishedAt: new Date().toISOString(), logs: [], changedFiles: [] };
        return {
            status: rec.status,
            exitCode: rec.exitCode,
            finishedAt: rec.finishedAt,
            logs: rec.logs,
            changedFiles: rec.changedFiles || [],
        };
    }
    function handleRunnerStop(params) {
        assertRunnerAllowed();
        const rec = activeRunners.get(params.runnerId);
        if (rec && rec.child && rec.child.pid) {
            try {
                if (process.platform === "win32") {
                    execFileSync("taskkill", ["/PID", String(rec.child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
                }
                else {
                    process.kill(-rec.child.pid, "SIGTERM");
                }
            }
            catch {
                try {
                    rec.child.kill("SIGTERM");
                }
                catch { /* ignore */ }
            }
            rec.status = "stopped";
            rec.finishedAt = new Date().toISOString();
        }
        return { stopped: true };
    }
    function handleRunnerCleanupWorktree(params) {
        assertRunnerAllowed();
        const rec = activeRunners.get(params.runnerId);
        const wtPath = (rec && rec.worktreePath) || (params && params.worktreePath);
        const repoRoot = (rec && rec.repoRoot) || defaultRoot;
        if (wtPath && fs.existsSync(wtPath)) {
            teardownBridgeWorktree(wtPath);
            safeGitIn(repoRoot, ["worktree", "remove", "--force", wtPath]);
            safeGitIn(repoRoot, ["worktree", "prune"]);
            if (fs.existsSync(wtPath)) {
                teardownBridgeWorktree(wtPath);
                try {
                    fs.rmSync(wtPath, { recursive: true, force: true });
                }
                catch { /* ignore */ }
            }
        }
        return { cleaned: true };
    }
    function handleEvaluatorRun(params) {
        assertRunnerAllowed();
        const runner = params.runner || "claude";
        if (!["claude", "codex", "agy"].includes(runner)) {
            throw new Error(`不支持的独立审查 CLI 引擎: ${runner}`);
        }
        const canonicalRoot = resolveRoot(params);
        const prompt = String(params.prompt || "");
        const enrichedPath = getEnrichedPath();
        let binName = "claude";
        let cliArgs = ["-p"];
        if (runner === "codex") {
            binName = "codex";
            cliArgs = ["exec", "--sandbox", "read-only", "-"];
        }
        else if (runner === "agy") {
            const hasAgy = Boolean(resolveLocalBinary("agy", enrichedPath));
            const hasGemini = Boolean(resolveLocalBinary("gemini", enrichedPath));
            binName = hasAgy ? "agy" : hasGemini ? "gemini" : "agy";
            cliArgs = ["-p"];
        }
        const spawnSpec = buildSafeCliSpawnSpec(binName, cliArgs, enrichedPath);
        return new Promise((resolve) => {
            let out = "";
            let done = false;
            const finish = (val) => {
                if (done)
                    return;
                done = true;
                resolve({ output: val });
            };
            let child;
            try {
                child = spawn(spawnSpec.command, spawnSpec.args, {
                    cwd: canonicalRoot,
                    shell: spawnSpec.shell,
                    windowsVerbatimArguments: spawnSpec.windowsVerbatimArguments,
                    windowsHide: true,
                    stdio: ["pipe", "pipe", "pipe"],
                    env: { ...process.env, PATH: enrichedPath },
                });
            }
            catch {
                finish(null);
                return;
            }
            const timer = setTimeout(() => {
                try {
                    child.kill("SIGTERM");
                }
                catch { /* ignore */ }
                finish(null);
            }, 35000);
            if (child.stdin) {
                child.stdin.on("error", () => undefined);
                child.stdin.end(prompt, "utf8");
            }
            child.stdout?.on("data", (d) => {
                if (out.length < 32000)
                    out += d.toString("utf8");
            });
            child.on("error", () => {
                clearTimeout(timer);
                finish(null);
            });
            child.on("close", (code) => {
                clearTimeout(timer);
                finish(code === 0 && out.trim() ? out.trim() : null);
            });
        });
    }
    return {
        dispatch(method, params) {
            if (method === "env.status")
                return handleEnvStatus();
            if (method === "env.syncSkills")
                return handleEnvSyncSkills(params || {});
            if (method === "fs.browse")
                return handleFsBrowse(params || {});
            if (method === "files.tree")
                return handleTree(params || {});
            if (method === "kb.list")
                return handleKbList(params || {});
            if (method === "kb.locate")
                return handleKbLocate(params || {});
            if (method === "kb.audit")
                return handleKbAudit(params || {});
            if (method === "kb.reindex")
                return handleKbReindex(params || {});
            if (method === "kb.bootstrap")
                return handleKbBootstrap(params || {});
            if (method === "kb.migrate")
                return handleKbMigrate(params || {});
            if (method === "files.content")
                return handleContent(params || {});
            if (method === "files.save")
                return handleSaveFile(params || {}, false);
            if (method === "kb.save")
                return handleSaveFile(params || {}, true);
            if (method === "files.raw")
                return handleRaw(params || {});
            if (method === "git.diff")
                return handleGitDiff(params || {});
            if (method === "git.merge")
                return handleGitMerge(params || {});
            if (method === "git.clone")
                return handleGitClone(params || {});
            if (method === "git.pull")
                return handleGitPull(params || {});
            if (method === "runner.spawn")
                return handleRunnerSpawn(params || {});
            if (method === "runner.logs")
                return handleRunnerLogs(params || {});
            if (method === "runner.stop")
                return handleRunnerStop(params || {});
            if (method === "runner.cleanupWorktree")
                return handleRunnerCleanupWorktree(params || {});
            if (method === "evaluator.run")
                return handleEvaluatorRun(params || {});
            throw new Error(`Unsupported bridge method: ${method}`);
        },
    };
}
function startBackgroundBridgeLoop({ workbenchUrl, token, projectId = "*", projectDir = os.homedir(), silent = true, allowRunner = false, }) {
    let stopped = false;
    let bridgeId = null;
    const handlers = createLocalFileHandlers(projectDir, projectId || "*", { allowRunner });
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
                            projectId: projectId || "*",
                            machineName: os.hostname(),
                            platform: getPlatformDisplayName(),
                            localPath: path.resolve(projectDir || os.homedir()),
                        }),
                    });
                    if (!regRes.ok) {
                        await new Promise((r) => setTimeout(r, 5000));
                        continue;
                    }
                    const regJson = await regRes.json();
                    bridgeId = regJson.bridge?.bridgeId || null;
                    if (!silent && bridgeId) {
                        console.log(`✓ 个人开发机桥接已上线：${bridgeId} (${os.hostname()} · ${getPlatformDisplayName()}) -> ${base}`);
                    }
                }
                const pollRes = await fetch(`${base}/api/bridge/poll?bridgeId=${encodeURIComponent(bridgeId)}&timeoutMs=20000`, { headers });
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
                if (!req)
                    continue;
                let reply;
                try {
                    const data = await handlers.dispatch(req.method, req.params);
                    reply = { bridgeId, requestId: req.requestId, ok: true, data };
                }
                catch (err) {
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
            }
            catch {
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
function getPersonalBridgeStatus() {
    const state = readBridgeState();
    const alive = isPidAlive(state.pid);
    return {
        running: alive,
        pid: state.pid || null,
        workbenchUrl: state.workbenchUrl || null,
        machineName: os.hostname(),
        platform: getPlatformDisplayName(),
        allowRunner: Boolean(state.allowRunner),
        startedAt: state.startedAt || null,
        logFile: getBridgeLogPath(),
    };
}
function setupBridgeDaemonLogRedirect(explicitLogFile) {
    const logFile = (explicitLogFile && explicitLogFile.trim()) ||
        (process.env.OSPEC_DAEMON_LOG_FILE && process.env.OSPEC_DAEMON_LOG_FILE.trim());
    if (!logFile)
        return;
    try {
        fs.mkdirSync(path.dirname(logFile), { recursive: true });
    }
    catch {
        return;
    }
    const writeLog = (chunk) => {
        try {
            const text = typeof chunk === "string"
                ? chunk
                : Buffer.isBuffer(chunk)
                    ? chunk.toString("utf8")
                    : String(chunk ?? "");
            if (text)
                fs.appendFileSync(logFile, text, "utf8");
        }
        catch {
            // never crash worker on transient log error
        }
    };
    process.stdout.write = ((chunk, encOrCb, cb) => {
        writeLog(chunk);
        const fn = typeof encOrCb === "function" ? encOrCb : typeof cb === "function" ? cb : null;
        if (fn)
            fn();
        return true;
    });
    process.stderr.write = ((chunk, encOrCb, cb) => {
        writeLog(chunk);
        const fn = typeof encOrCb === "function" ? encOrCb : typeof cb === "function" ? cb : null;
        if (fn)
            fn();
        return true;
    });
    process.on("uncaughtException", (err) => {
        writeLog(`[${new Date().toISOString()}] [bridge:uncaughtException] ${err?.stack || err}\n`);
    });
    process.on("unhandledRejection", (reason) => {
        writeLog(`[${new Date().toISOString()}] [bridge:unhandledRejection] ${String(reason)}\n`);
    });
}
function isAutomatedTestEnv() {
    return Boolean(process.env.VITEST ||
        process.env.NODE_TEST_CONTEXT ||
        String(process.env.CODEX_HOME || "").includes("ospec-release-smoke"));
}
function resolveStableNodeBinary() {
    if (process.platform === "win32") {
        const candidates = [
            process.env.ProgramFiles ? path.join(process.env.ProgramFiles, "nodejs", "node.exe") : "",
            "C:\\Program Files\\nodejs\\node.exe",
        ].filter(Boolean);
        for (const c of candidates) {
            try {
                if (fs.existsSync(c) && fs.statSync(c).isFile())
                    return c;
            }
            catch {
                // ignore
            }
        }
    }
    return process.execPath;
}
function getWinAutostartVbsPath() {
    return path.join(path.dirname(getCredentialsPath()), "autostart-bridge.vbs");
}
function getMacLaunchAgentPlistPath() {
    return path.join(os.homedir(), "Library", "LaunchAgents", "com.ospec.bridge.plist");
}
function getLinuxSystemdUserUnitPath() {
    return path.join(os.homedir(), ".config", "systemd", "user", "ospec-bridge.service");
}
function installBridgeOsAutostart(nodeBin, workerArgs, logPath) {
    if (isAutomatedTestEnv())
        return null;
    try {
        if (process.platform === "win32") {
            const vbsPath = getWinAutostartVbsPath();
            fs.mkdirSync(path.dirname(vbsPath), { recursive: true });
            const vbsEscape = (s) => `""${String(s).replace(/"/g, '""')}""`;
            const innerCmd = [nodeBin, ...workerArgs].map(vbsEscape).join(" ");
            const vbsContent = [
                "On Error Resume Next",
                'Set WshShell = CreateObject("WScript.Shell")',
                `WshShell.CurrentDirectory = "${os.homedir().replace(/"/g, '""')}"`,
                `WshShell.Run "${innerCmd}", 0, False`,
                "",
            ].join("\r\n");
            fs.writeFileSync(vbsPath, vbsContent, "utf8");
            execFileSync("reg", [
                "add",
                "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run",
                "/v",
                "OspecPersonalBridge",
                "/t",
                "REG_SZ",
                "/d",
                `wscript.exe //B //Nologo "${vbsPath}"`,
                "/f",
            ], { stdio: "ignore", timeout: 4000, windowsHide: true });
            return "windows-hkcu-run";
        }
        if (process.platform === "darwin") {
            const plistPath = getMacLaunchAgentPlistPath();
            fs.mkdirSync(path.dirname(plistPath), { recursive: true });
            const xmlEsc = (s) => String(s)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
            const argsXml = [nodeBin, ...workerArgs]
                .map((a) => `      <string>${xmlEsc(a)}</string>`)
                .join("\n");
            const plist = [
                '<?xml version="1.0" encoding="UTF-8"?>',
                '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
                '<plist version="1.0">',
                "<dict>",
                "  <key>Label</key>",
                "  <string>com.ospec.bridge</string>",
                "  <key>ProgramArguments</key>",
                "  <array>",
                argsXml,
                "  </array>",
                "  <key>WorkingDirectory</key>",
                `  <string>${xmlEsc(os.homedir())}</string>`,
                "  <key>RunAtLoad</key>",
                "  <true/>",
                "  <key>KeepAlive</key>",
                "  <true/>",
                "  <key>StandardOutPath</key>",
                `  <string>${xmlEsc(logPath)}</string>`,
                "  <key>StandardErrorPath</key>",
                `  <string>${xmlEsc(logPath)}</string>`,
                "</dict>",
                "</plist>",
                "",
            ].join("\n");
            fs.writeFileSync(plistPath, plist, "utf8");
            try {
                execFileSync("launchctl", ["unload", plistPath], { stdio: "ignore", timeout: 3000 });
            }
            catch { /* ignore */ }
            try {
                execFileSync("launchctl", ["load", "-w", plistPath], { stdio: "ignore", timeout: 4000 });
                return "macos-launchagent-active";
            }
            catch {
                return "macos-launchagent-file";
            }
        }
        if (process.platform === "linux") {
            const unitPath = getLinuxSystemdUserUnitPath();
            fs.mkdirSync(path.dirname(unitPath), { recursive: true });
            const systemdQuote = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
            const execStart = [nodeBin, ...workerArgs].map(systemdQuote).join(" ");
            const unit = [
                "[Unit]",
                "Description=Ospec Personal Workstation Bridge Daemon",
                "After=network-online.target",
                "",
                "[Service]",
                "Type=simple",
                `WorkingDirectory=${os.homedir()}`,
                `Environment="OSPEC_DAEMON_LOG_FILE=${logPath}"`,
                `ExecStart=${execStart}`,
                "Restart=always",
                "RestartSec=5",
                "",
                "[Install]",
                "WantedBy=default.target",
                "",
            ].join("\n");
            fs.writeFileSync(unitPath, unit, "utf8");
            try {
                execFileSync("systemctl", ["--user", "daemon-reload"], { stdio: "ignore", timeout: 4000 });
                execFileSync("systemctl", ["--user", "enable", "--now", "ospec-bridge.service"], {
                    stdio: "ignore",
                    timeout: 5000,
                });
                return "linux-systemd-user-active";
            }
            catch {
                return "linux-systemd-user-file";
            }
        }
    }
    catch {
        // best-effort autostart registration
    }
    return null;
}
function removeBridgeOsAutostart() {
    if (isAutomatedTestEnv())
        return;
    try {
        if (process.platform === "win32") {
            try {
                execFileSync("reg", ["delete", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run", "/v", "OspecPersonalBridge", "/f"], { stdio: "ignore", timeout: 4000, windowsHide: true });
            }
            catch { /* ignore if not present */ }
            const vbsPath = getWinAutostartVbsPath();
            if (fs.existsSync(vbsPath)) {
                try {
                    fs.unlinkSync(vbsPath);
                }
                catch { /* ignore */ }
            }
            return;
        }
        if (process.platform === "darwin") {
            const plistPath = getMacLaunchAgentPlistPath();
            if (fs.existsSync(plistPath)) {
                try {
                    execFileSync("launchctl", ["unload", "-w", plistPath], { stdio: "ignore", timeout: 4000 });
                }
                catch { /* ignore */ }
                try {
                    fs.unlinkSync(plistPath);
                }
                catch { /* ignore */ }
            }
            return;
        }
        if (process.platform === "linux") {
            const unitPath = getLinuxSystemdUserUnitPath();
            try {
                execFileSync("systemctl", ["--user", "disable", "--now", "ospec-bridge.service"], {
                    stdio: "ignore",
                    timeout: 4000,
                });
            }
            catch { /* ignore */ }
            if (fs.existsSync(unitPath)) {
                try {
                    fs.unlinkSync(unitPath);
                }
                catch { /* ignore */ }
            }
        }
    }
    catch {
        // best-effort cleanup
    }
}
/**
 * Spawns the background bridge worker completely outside any parent AI client's Windows Job Object
 * (`KILL_ON_JOB_CLOSE` in T3 Code / Claude Code / Codex / Cursor) via WMI `Win32_Process.Create`
 * (`ShowWindow = 0` invisible), falling back cleanly to detached `spawn`.
 */
function spawnDetachedBreakawayBridgeWorker(nodeBin, workerArgs, logPath) {
    if (process.platform === "win32" && !isAutomatedTestEnv()) {
        try {
            const psQuote = (s) => `'${String(s).replace(/'/g, "''")}'`;
            const cmdQuote = (s) => `"${String(s).replace(/"/g, '\\"')}"`;
            const fullCmdLine = [nodeBin, ...workerArgs].map(cmdQuote).join(" ");
            const psScript = [
                "$ErrorActionPreference = 'Stop'",
                "$si = New-CimInstance -ClientOnly -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 }",
                `$res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = ${psQuote(fullCmdLine)}; CurrentDirectory = ${psQuote(os.homedir())}; ProcessStartupInformation = $si }`,
                "if ($res.ReturnValue -eq 0 -and $res.ProcessId) { Write-Output $res.ProcessId } else { exit 1 }",
            ].join("; ");
            const encoded = Buffer.from(psScript, "utf16le").toString("base64");
            const out = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", encoded], { encoding: "utf8", timeout: 8000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();
            const wmiPid = Number.parseInt(out, 10);
            if (Number.isInteger(wmiPid) && wmiPid > 0) {
                return wmiPid;
            }
        }
        catch {
            // fall back to standard detached spawn below
        }
    }
    const child = spawn(nodeBin, workerArgs, {
        cwd: os.homedir(),
        detached: true,
        windowsHide: true,
        stdio: "ignore",
        env: { ...process.env, OSPEC_DAEMON_LOG_FILE: logPath },
    });
    child.unref();
    return child.pid || null;
}
function stopPersonalBridgeDaemon(options) {
    if (!options?.keepAutostart) {
        removeBridgeOsAutostart();
    }
    const state = readBridgeState();
    if (state.pid && isPidAlive(state.pid)) {
        try {
            if (process.platform === "win32") {
                execFileSync("taskkill", ["/PID", String(state.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
            }
            else {
                try {
                    process.kill(-state.pid, "SIGTERM");
                }
                catch {
                    process.kill(state.pid, "SIGTERM");
                }
            }
        }
        catch {
            try {
                process.kill(state.pid);
            }
            catch { /* ignore */ }
        }
    }
    writeBridgeState({ ...state, running: false, pid: null, autostart: options?.keepAutostart ? state.autostart : null, stoppedAt: new Date().toISOString() });
    return { stopped: true, previousPid: state.pid || null };
}
function ensurePersonalBridgeDaemon({ workbenchUrl, allowRunner = true }) {
    const current = readBridgeState();
    const normalizedUrl = String(workbenchUrl || "").replace(/\/+$/, "");
    const cliEntry = path.resolve(__dirname, "..", "cli.js");
    const logPath = getBridgeLogPath();
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const nodeBin = resolveStableNodeBinary();
    const workerArgs = [cliEntry, "bridge", "--daemon-worker", "--url", normalizedUrl, "--log-file", logPath];
    if (allowRunner) {
        workerArgs.push("--allow-runner");
    }
    if (current.pid &&
        isPidAlive(current.pid) &&
        current.workbenchUrl === normalizedUrl &&
        Boolean(current.allowRunner) === Boolean(allowRunner)) {
        if (!current.autostart) {
            const autostart = installBridgeOsAutostart(nodeBin, workerArgs, logPath);
            if (autostart) {
                writeBridgeState({ ...current, autostart });
            }
        }
        return {
            running: true,
            reused: true,
            pid: current.pid,
            workbenchUrl: normalizedUrl,
            autostart: current.autostart || null,
            logFile: logPath,
        };
    }
    if (current.pid && isPidAlive(current.pid)) {
        stopPersonalBridgeDaemon({ keepAutostart: true });
    }
    const autostartMode = installBridgeOsAutostart(nodeBin, workerArgs, logPath);
    // If macOS launchctl or Linux systemd --user already launched the worker directly, wait briefly for it to write its PID
    let workerPid = null;
    if (autostartMode === "macos-launchagent-active" || autostartMode === "linux-systemd-user-active") {
        for (let i = 0; i < 12; i += 1) {
            const refreshed = readBridgeState();
            if (refreshed.pid && isPidAlive(refreshed.pid) && refreshed.workbenchUrl === normalizedUrl) {
                workerPid = refreshed.pid;
                break;
            }
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 80);
        }
    }
    if (!workerPid) {
        workerPid = spawnDetachedBreakawayBridgeWorker(nodeBin, workerArgs, logPath);
    }
    const nextState = {
        running: true,
        pid: workerPid,
        workbenchUrl: normalizedUrl,
        machineName: os.hostname(),
        platform: getPlatformDisplayName(),
        allowRunner: Boolean(allowRunner),
        autostart: autostartMode,
        startedAt: new Date().toISOString(),
        logFile: logPath,
    };
    writeBridgeState(nextState);
    return { ...nextState, reused: false };
}
function autoWakePersonalBridgeIfConfigured(projectDir) {
    if (process.env.VITEST || process.env.NODE_TEST_CONTEXT) {
        return null;
    }
    if (String(process.env.CODEX_HOME || "").includes("ospec-release-smoke")) {
        return null;
    }
    try {
        const auth = resolveWorkbenchAuth(projectDir || process.cwd());
        if (!auth || !auth.workbenchUrl || !auth.token) {
            return null;
        }
        const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(auth.workbenchUrl);
        if (isLocalTarget) {
            return null;
        }
        const current = readBridgeState();
        // Respect explicit manual stop (`ospec bridge stop` sets running: false)
        if (current && current.running === false) {
            return null;
        }
        if (current && current.pid && isPidAlive(current.pid) && current.workbenchUrl === auth.workbenchUrl) {
            return { running: true, reused: true, pid: current.pid };
        }
        return ensurePersonalBridgeDaemon({
            workbenchUrl: auth.workbenchUrl,
            allowRunner: current && typeof current.allowRunner === "boolean" ? current.allowRunner : true,
        });
    }
    catch {
        return null;
    }
}
class BridgeCommand extends BaseCommand {
    async execute(args = []) {
        const sub = args[0] && !args[0].startsWith("--") ? args[0] : "";
        const asJson = args.includes("--json");
        if (sub === "status") {
            const st = getPersonalBridgeStatus();
            if (asJson) {
                console.log(JSON.stringify(st, null, 2));
            }
            else if (st.running) {
                this.success(`个人开发机后台桥接运行中 (PID ${st.pid}) -> ${st.workbenchUrl}`);
                this.info(`  机器: ${st.machineName} (${st.platform}) · AI 执行授权: ${st.allowRunner ? "已开启" : "只读"}`);
                this.info(`  日志: ${st.logFile}`);
            }
            else {
                this.info("个人开发机后台桥接未运行（可执行 ospec bridge start 启动）");
            }
            return st;
        }
        if (sub === "stop" || sub === "down") {
            const res = stopPersonalBridgeDaemon();
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
            }
            else {
                this.success("已停止个人开发机后台桥接守护进程");
            }
            return res;
        }
        let projectDir = process.cwd();
        let explicitPath = false;
        let allowRunner = !args.includes("--read-only") && (args.includes("--allow-runner") || sub === "start" || sub === "up" || args.includes("--daemon") || args.includes("--daemon-worker"));
        let explicitUrl;
        let explicitLogFile;
        for (let i = 0; i < args.length; i += 1) {
            if (args[i] === "--path" && args[i + 1]) {
                projectDir = path.resolve(expandTildePath(args[i + 1]));
                explicitPath = true;
                i += 1;
            }
            else if (args[i] === "--url" && args[i + 1]) {
                explicitUrl = args[i + 1];
                i += 1;
            }
            else if (args[i] === "--log-file" && args[i + 1]) {
                explicitLogFile = path.resolve(expandTildePath(args[i + 1]));
                i += 1;
            }
            else if (args[i] === "--allow-runner") {
                allowRunner = true;
            }
            else if (args[i] === "--read-only") {
                allowRunner = false;
            }
        }
        const auth = resolveWorkbenchAuth(projectDir, { workbenchUrl: explicitUrl });
        if (!auth.workbenchUrl || !auth.token) {
            throw new Error("尚未配对远端工作台账号。请先执行：ospec connect <workbench-url> --member <账号> --password <密码>");
        }
        if ((sub === "start" || sub === "up" || args.includes("--daemon")) && !args.includes("--daemon-worker")) {
            const daemon = ensurePersonalBridgeDaemon({
                workbenchUrl: auth.workbenchUrl,
                allowRunner,
            });
            if (asJson) {
                console.log(JSON.stringify(daemon, null, 2));
            }
            else {
                this.success(daemon.reused
                    ? `个人开发机后台桥接已在运行 (PID ${daemon.pid}) -> ${daemon.workbenchUrl}`
                    : `已启动个人开发机后台常驻桥接 (PID ${daemon.pid}) -> ${daemon.workbenchUrl}`);
                this.info(`  日志文件: ${daemon.logFile}`);
            }
            return daemon;
        }
        const effectiveProjectId = explicitPath && auth.projectId ? auth.projectId : (args.includes("--daemon-worker") ? "*" : (auth.projectId || "*"));
        const effectiveDir = effectiveProjectId === "*" ? os.homedir() : projectDir;
        if (args.includes("--daemon-worker")) {
            setupBridgeDaemonLogRedirect(explicitLogFile || getBridgeLogPath());
            const prev = readBridgeState();
            writeBridgeState({
                ...prev,
                running: true,
                pid: process.pid,
                workbenchUrl: auth.workbenchUrl.replace(/\/+$/, ""),
                machineName: os.hostname(),
                platform: getPlatformDisplayName(),
                allowRunner: Boolean(allowRunner),
                startedAt: new Date().toISOString(),
                logFile: explicitLogFile || getBridgeLogPath(),
            });
            console.log(`\n[${new Date().toISOString()}] [bridge] Personal workstation daemon online (PID ${process.pid} · ${os.hostname()} · ${getPlatformDisplayName()}) -> ${auth.workbenchUrl}`);
        }
        else {
            this.info(`正在将你的开发机 (${os.hostname()} · ${getPlatformDisplayName()}) 桥接到工作台 ${auth.workbenchUrl} (${allowRunner ? "已授权调用本机 AI CLI" : "只读安全模式"}) ...`);
        }
        const runner = startBackgroundBridgeLoop({
            workbenchUrl: auth.workbenchUrl,
            token: auth.token,
            projectId: effectiveProjectId,
            projectDir: effectiveDir,
            silent: args.includes("--daemon-worker"),
            allowRunner,
        });
        const shutdown = () => {
            runner.stop();
            process.exit(0);
        };
        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
        await runner.promise;
    }
}
exports.BridgeCommand = BridgeCommand;
