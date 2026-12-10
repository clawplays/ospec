const __ospecModuleTag = {};
void __ospecModuleTag;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServerCommand = void 0;
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, execFileSync } = require("child_process");
const { BaseCommand } = require("./BaseCommand");
const { assertNodeSqliteSupported, getServerStatePath } = require("../workbench/config");
const { getServerHelpText } = require("../utils/subcommandHelp");
const DEFAULT_PORT = 3456;
function expandTildePath(inputPath) {
    const trimmed = String(inputPath || "").trim();
    if (!trimmed)
        return trimmed;
    if (trimmed === "~")
        return os.homedir();
    if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
        return path.join(os.homedir(), trimmed.slice(2));
    }
    return trimmed;
}
function parseFlags(args) {
    const flags = {};
    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (!arg.startsWith("--"))
            continue;
        const eq = arg.indexOf("=");
        if (eq > 0) {
            flags[arg.slice(2, eq)] = arg.slice(eq + 1);
            continue;
        }
        const key = arg.slice(2);
        const next = args[i + 1];
        if (next && !next.startsWith("--")) {
            flags[key] = next;
            i += 1;
        }
        else {
            flags[key] = true;
        }
    }
    return flags;
}
function readServerState() {
    const p = getServerStatePath();
    if (!fs.existsSync(p))
        return {};
    try {
        return JSON.parse(fs.readFileSync(p, "utf8")) || {};
    }
    catch {
        return {};
    }
}
function writeServerState(state) {
    const p = getServerStatePath();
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
async function probeHealth(port) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    try {
        const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
            signal: controller.signal,
        });
        return res.ok;
    }
    catch {
        return false;
    }
    finally {
        clearTimeout(timer);
    }
}
function resolveTsxCliPath(workbenchDir) {
    const candidate = path.join(workbenchDir, "node_modules", "tsx", "dist", "cli.mjs");
    if (fs.existsSync(candidate))
        return candidate;
    return null;
}
class ServerCommand extends BaseCommand {
    async execute(action = "status", ...rest) {
        if (!action || action === "help" || action === "--help" || action === "-h" || rest.includes("--help") || rest.includes("-h")) {
            console.log(getServerHelpText());
            return;
        }
        switch (action) {
            case "start":
            case "up":
                return this.start(rest);
            case "stop":
            case "down":
                return this.stop(rest);
            case "status":
                return this.status(rest);
            case "logs":
                return this.logs(rest);
            default:
                this.error(`Unknown server action: ${action}`);
                console.log(getServerHelpText());
                process.exitCode = 1;
        }
    }
    async start(args) {
        const flags = parseFlags(args);
        const state = readServerState();
        const port = Number(flags.port || state.port || DEFAULT_PORT);
        const host = String(flags.host || process.env.HOST || "0.0.0.0");
        const bundledBundleDir = path.resolve(__dirname, "..", "workbench-app");
        const bundledBundleEntry = path.join(bundledBundleDir, "server.mjs");
        let useBundledMjs = false;
        let workbenchDir;
        if (flags.dir) {
            workbenchDir = path.resolve(expandTildePath(String(flags.dir)));
            if (fs.existsSync(path.join(workbenchDir, "server.mjs")) && !fs.existsSync(path.join(workbenchDir, "server", "index.ts"))) {
                useBundledMjs = true;
            }
        }
        else if (fs.existsSync(path.join(process.cwd(), "server", "index.ts"))) {
            workbenchDir = path.resolve(process.cwd());
        }
        else if (state.workbenchDir && fs.existsSync(path.join(String(state.workbenchDir), "server", "index.ts"))) {
            workbenchDir = path.resolve(expandTildePath(String(state.workbenchDir)));
        }
        else if (fs.existsSync(bundledBundleEntry)) {
            useBundledMjs = true;
            workbenchDir = bundledBundleDir;
        }
        else {
            workbenchDir = path.resolve(process.cwd());
        }
        const serverEntry = useBundledMjs
            ? path.join(workbenchDir, "server.mjs")
            : path.join(workbenchDir, "server", "index.ts");
        if (useBundledMjs) {
            assertNodeSqliteSupported("Ospec Web 工作台 (ospec server start)");
        }
        if (!fs.existsSync(serverEntry)) {
            throw new Error(`未找到 Ospec 工作台运行入口：${serverEntry}\n请确认已安装完整 @clawplays/ospec-cli 或使用 --dir 指定目录。`);
        }
        const defaultBundledDbPath = path.join(os.homedir(), ".ospec", "data", "workbench.db");
        const resolvedDbPath = flags.db
            ? path.resolve(expandTildePath(String(flags.db)))
            : process.env.WORKBENCH_DB_PATH
                ? path.resolve(expandTildePath(process.env.WORKBENCH_DB_PATH))
                : useBundledMjs
                    ? (state.dbPath || defaultBundledDbPath)
                    : undefined;
        if (await probeHealth(port)) {
            const nextState = {
                ...state,
                workbenchDir,
                dbPath: resolvedDbPath || state.dbPath,
                port,
                url: `http://localhost:${port}`,
                updatedAt: new Date().toISOString(),
            };
            writeServerState(nextState);
            if (flags.json) {
                console.log(JSON.stringify({ running: true, alreadyRunning: true, ...nextState }, null, 2));
                return;
            }
            this.success(`Ospec 工作台已在独立后台运行：http://localhost:${port}`);
            return;
        }
        const logDir = path.join(path.dirname(getServerStatePath()), "logs");
        fs.mkdirSync(logDir, { recursive: true });
        const logFile = path.join(logDir, "workbench.log");
        const env = {
            ...process.env,
            HOST: host,
            PORT: String(port),
            NODE_ENV: "production",
            OSPEC_DAEMON_LOG_FILE: logFile,
        };
        if (resolvedDbPath) {
            fs.mkdirSync(path.dirname(resolvedDbPath), { recursive: true });
            env.WORKBENCH_DB_PATH = resolvedDbPath;
        }
        let spawnedPid = null;
        const canBreakawayWmi = process.platform === "win32" &&
            !process.env.VITEST &&
            !process.env.NODE_TEST_CONTEXT &&
            !String(process.env.CODEX_HOME || "").includes("ospec-release-smoke") &&
            (useBundledMjs || Boolean(resolveTsxCliPath(workbenchDir)));
        if (canBreakawayWmi) {
            try {
                const sysNode = "C:\\Program Files\\nodejs\\node.exe";
                const nodeBin = fs.existsSync(sysNode) ? sysNode : process.execPath;
                const tsxCli = useBundledMjs ? null : resolveTsxCliPath(workbenchDir);
                const cliForwardArgs = [
                    ...(tsxCli ? [tsxCli] : []),
                    serverEntry,
                    "--host",
                    host,
                    "--port",
                    String(port),
                    "--log-file",
                    logFile,
                    ...(resolvedDbPath ? ["--db", resolvedDbPath] : []),
                ];
                const psQuote = (s) => `'${String(s).replace(/'/g, "''")}'`;
                const cmdQuote = (s) => `"${String(s).replace(/"/g, '\\"')}"`;
                const fullCmdLine = [nodeBin, ...cliForwardArgs].map(cmdQuote).join(" ");
                const targetCwd = useBundledMjs ? os.homedir() : workbenchDir;
                const psScript = [
                    "$ErrorActionPreference = 'Stop'",
                    "$si = New-CimInstance -ClientOnly -ClassName Win32_ProcessStartup -Property @{ ShowWindow = [uint16]0 }",
                    `$res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = ${psQuote(fullCmdLine)}; CurrentDirectory = ${psQuote(targetCwd)}; ProcessStartupInformation = $si }`,
                    "if ($res.ReturnValue -eq 0 -and $res.ProcessId) { Write-Output $res.ProcessId } else { exit 1 }",
                ].join("; ");
                const encoded = Buffer.from(psScript, "utf16le").toString("base64");
                const out = execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-EncodedCommand", encoded], { encoding: "utf8", timeout: 8000, windowsHide: true, stdio: ["ignore", "pipe", "ignore"] }).trim();
                const parsedPid = Number.parseInt(out, 10);
                if (Number.isInteger(parsedPid) && parsedPid > 0) {
                    spawnedPid = parsedPid;
                }
            }
            catch {
                spawnedPid = null;
            }
        }
        if (!spawnedPid) {
            let child;
            if (useBundledMjs) {
                child = spawn(process.execPath, [serverEntry], {
                    cwd: os.homedir(),
                    env,
                    detached: true,
                    windowsHide: true,
                    stdio: "ignore",
                });
            }
            else {
                const tsxCli = resolveTsxCliPath(workbenchDir);
                if (tsxCli) {
                    child = spawn(process.execPath, [tsxCli, serverEntry], {
                        cwd: workbenchDir,
                        env,
                        detached: true,
                        windowsHide: true,
                        stdio: "ignore",
                    });
                }
                else {
                    const cmd = process.platform === "win32" ? (process.env.ComSpec || "cmd.exe") : "pnpm";
                    const cmdArgs = process.platform === "win32" ? ["/d", "/s", "/c", "pnpm start"] : ["start"];
                    child = spawn(cmd, cmdArgs, {
                        cwd: workbenchDir,
                        env,
                        detached: true,
                        windowsHide: true,
                        stdio: "ignore",
                    });
                }
            }
            child.unref();
            spawnedPid = child.pid || null;
        }
        // Wait up to 12s for /api/health to respond
        let healthy = false;
        for (let attempt = 0; attempt < 24; attempt += 1) {
            await new Promise((r) => setTimeout(r, 500));
            if (await probeHealth(port)) {
                healthy = true;
                break;
            }
        }
        const nextState = {
            workbenchDir,
            dbPath: resolvedDbPath || null,
            port,
            pid: spawnedPid,
            url: `http://localhost:${port}`,
            logFile,
            startedAt: new Date().toISOString(),
        };
        writeServerState(nextState);
        if (!healthy) {
            throw new Error(`工作台启动超时，请查看日志：${logFile}`);
        }
        if (flags.json) {
            console.log(JSON.stringify({ running: true, ...nextState }, null, 2));
            return;
        }
        this.success(`Ospec 工作台已作为独立常驻进程启动（脱离 AI 会话，不会随对话中断退出）`);
        this.info(`  访问地址: http://localhost:${port}`);
        this.info(`  MCP 端点: http://localhost:${port}/mcp`);
        if (resolvedDbPath) {
            this.info(`  数据文件: ${resolvedDbPath}`);
        }
        this.info(`  进程 PID: ${spawnedPid}`);
        this.info(`  日志文件: ${logFile}`);
    }
    async stop(args) {
        const flags = parseFlags(args);
        const state = readServerState();
        const port = Number(flags.port || state.port || DEFAULT_PORT);
        let stopped = false;
        if (state.pid && isPidAlive(state.pid)) {
            try {
                if (process.platform === "win32") {
                    execFileSync("taskkill", ["/PID", String(state.pid), "/T", "/F"], {
                        stdio: "ignore",
                        windowsHide: true,
                    });
                }
                else {
                    try {
                        process.kill(-state.pid, "SIGTERM");
                    }
                    catch {
                        process.kill(state.pid, "SIGTERM");
                    }
                    for (let i = 0; i < 25; i += 1) {
                        if (!isPidAlive(state.pid))
                            break;
                        await new Promise((r) => setTimeout(r, 100));
                    }
                    if (isPidAlive(state.pid)) {
                        try {
                            process.kill(-state.pid, "SIGKILL");
                        }
                        catch {
                            try {
                                process.kill(state.pid, "SIGKILL");
                            }
                            catch { /* ignore */ }
                        }
                    }
                }
                stopped = true;
            }
            catch {
                // fallback below
            }
        }
        writeServerState({ ...state, pid: null, stoppedAt: new Date().toISOString() });
        if (flags.json) {
            console.log(JSON.stringify({ stopped, port }, null, 2));
            return;
        }
        if (stopped) {
            this.success(`已停止 OSpec 3.0 工作台后台进程（原端口 ${port}）`);
        }
        else {
            this.info(`未检测到正在运行的受管工作台进程（端口 ${port}）`);
        }
    }
    async status(args) {
        const flags = parseFlags(args);
        const state = readServerState();
        const port = Number(flags.port || state.port || DEFAULT_PORT);
        const healthy = await probeHealth(port);
        const pidAlive = isPidAlive(state.pid);
        const result = {
            running: healthy,
            port,
            url: `http://localhost:${port}`,
            mcpEndpoint: `http://localhost:${port}/mcp`,
            pid: state.pid || null,
            pidAlive,
            workbenchDir: state.workbenchDir || null,
            logFile: state.logFile || null,
        };
        if (flags.json) {
            console.log(JSON.stringify(result, null, 2));
            return;
        }
        console.log("\nOSpec 3.0 Workbench Server");
        console.log("==========================");
        console.log(`Status:    ${healthy ? "running (online)" : "stopped"}`);
        console.log(`URL:       ${result.url}`);
        console.log(`MCP:       ${result.mcpEndpoint}`);
        console.log(`PID:       ${result.pid || "(none)"}`);
        console.log(`Directory: ${result.workbenchDir || "(not configured)"}`);
        if (result.logFile)
            console.log(`Log:       ${result.logFile}`);
        console.log("");
    }
    async logs(args) {
        const flags = parseFlags(args);
        const state = readServerState();
        const logFile = state.logFile || path.join(os.homedir(), ".ospec", "logs", "workbench.log");
        if (!fs.existsSync(logFile)) {
            this.info(`暂无日志文件：${logFile}`);
            return;
        }
        const lines = fs.readFileSync(logFile, "utf8").split(/\r?\n/);
        const count = Number(flags.lines || 40);
        console.log(lines.slice(-count).join("\n"));
    }
}
exports.ServerCommand = ServerCommand;
