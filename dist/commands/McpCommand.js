"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpCommand = void 0;

const fs = require("fs");
const path = require("path");
const readline = require("readline");
const {
    getServerStatePath,
    resolveWorkbenchAuth,
    saveWorkbenchCredential,
    writeProjectWorkbenchConfig,
    detectGitRemoteUrl,
    detectGitBranch,
} = require("../workbench/config");
const { WorkbenchClient } = require("../workbench/client");
const { ServerCommand } = require("./ServerCommand");
const { startBackgroundBridgeLoop } = require("./BridgeCommand");
const { TokenSessionTracker, scanLocalTokenUsage } = require("../workbench/token-collector");

const LOCAL_BUILTIN_TOOLS = [
    {
        name: "ospec_status",
        description: "检查 Ospec 本地项目绑定状态、服务在线状态与活跃端口（本机自动直连，无需手配密钥）",
        inputSchema: {
            type: "object",
            properties: {
                projectDir: { type: "string", description: "可选项目目录，默认当前工作目录" },
            },
        },
    },
    {
        name: "ospec_connect",
        description: "将当前项目关联到 Ospec 服务，自动保存本机凭据并启用全部阶段与 L1-L3 任务拆单工具",
        inputSchema: {
            type: "object",
            properties: {
                workbenchUrl: { type: "string", description: "工作台地址，例如 http://localhost:3456 或 https://ospec.team.com" },
                token: { type: "string", description: "可选 PAT 令牌（仅存 ~/.ospec/credentials.json，绝不写入 Git）" },
                projectName: { type: "string" },
                industry: { type: "string", enum: ["game", "saas", "erp", "miniapp"] },
                projectDir: { type: "string" },
            },
            required: ["workbenchUrl"],
        },
    },
    {
        name: "ospec_kb_list",
        description: "列出本项目 .ospec/*.md 极简活知识库（rules.md / architecture.md / api.md / decisions.md 等）",
        inputSchema: {
            type: "object",
            properties: { projectDir: { type: "string" } },
        },
    },
    {
        name: "ospec_kb_read",
        description: "读取本项目 .ospec/<name>.md 活知识文档",
        inputSchema: {
            type: "object",
            properties: {
                name: { type: "string", description: "如 rules、architecture、api、decisions" },
                projectDir: { type: "string" },
            },
            required: ["name"],
        },
    },
    {
        name: "ospec_kb_write",
        description: "按需创建或更新本项目 .ospec/<name>.md 活知识文档（绝不生成空模板）",
        inputSchema: {
            type: "object",
            properties: {
                name: { type: "string", description: "如 rules、architecture、api、decisions 或自定义名" },
                content: { type: "string" },
                projectDir: { type: "string" },
            },
            required: ["name", "content"],
        },
    },
    {
        name: "ospec_usage_sync",
        description: "自动扫描本机 Claude Code / Codex / Gemini 真实 Token 消耗日志并上报到当前项目统计",
        inputSchema: {
            type: "object",
            properties: {
                projectDir: { type: "string" },
                taskId: { type: "string" },
            },
        },
    },
];

function isLocalhostUrl(url) {
    try {
        const u = new URL(url);
        return u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "::1";
    } catch {
        return false;
    }
}

function readServerState() {
    const p = getServerStatePath();
    if (!fs.existsSync(p)) return {};
    try {
        return JSON.parse(fs.readFileSync(p, "utf8")) || {};
    } catch {
        return {};
    }
}

function resolveDynamicTarget(projectDir) {
    const auth = resolveWorkbenchAuth(projectDir);
    const serverState = readServerState();
    let workbenchUrl = auth.workbenchUrl;
    if (!workbenchUrl && serverState.url) {
        workbenchUrl = serverState.url;
    }
    if (!workbenchUrl) {
        workbenchUrl = `http://localhost:${serverState.port || 3456}`;
    }
    // If target is localhost and server state has an updated active port, keep it synced
    if (isLocalhostUrl(workbenchUrl) && serverState.port && !process.env.OSPEC_WORKBENCH_URL) {
        const parsed = new URL(workbenchUrl);
        if (!auth.projectConfig?.workbenchUrl && String(parsed.port) !== String(serverState.port)) {
            workbenchUrl = `http://localhost:${serverState.port}`;
        }
    }
    return {
        workbenchUrl: workbenchUrl.replace(/\/+$/, ""),
        token: auth.token,
        projectId: auth.projectId,
        projectConfig: auth.projectConfig,
        serverState,
    };
}

async function probeHealth(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    try {
        const res = await fetch(`${url}/api/health`, { signal: controller.signal });
        return res.ok;
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Ensure local workbench is running if target is localhost and workbenchDir is known.
 */
async function ensureWorkbenchReachable(target) {
    if (await probeHealth(target.workbenchUrl)) {
        return true;
    }
    if (isLocalhostUrl(target.workbenchUrl) && target.serverState.workbenchDir) {
        try {
            const parsed = new URL(target.workbenchUrl);
            const port = parsed.port || String(target.serverState.port || 3456);
            const serverCmd = new ServerCommand();
            // Silence stdout so Stdio JSON-RPC stream is NEVER polluted!
            const origLog = console.log;
            const origErr = console.error;
            console.log = () => {};
            console.error = () => {};
            try {
                await serverCmd.start(["--dir", target.serverState.workbenchDir, "--port", port]);
            } finally {
                console.log = origLog;
                console.error = origErr;
            }
            return await probeHealth(target.workbenchUrl);
        } catch {
            return false;
        }
    }
    return false;
}

async function forwardMcpRequest(target, rpcBody) {
    const headers = {
        "Content-Type": "application/json",
        Accept: "application/json",
    };
    if (target.token) {
        headers.Authorization = `Bearer ${target.token}`;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
        const res = await fetch(`${target.workbenchUrl}/mcp`, {
            method: "POST",
            headers,
            body: JSON.stringify(rpcBody),
            signal: controller.signal,
        });
        if (!res.ok) {
            return { ok: false, status: res.status, text: await res.text() };
        }
        return { ok: true, json: await res.json() };
    } catch (err) {
        return { ok: false, status: 0, text: err instanceof Error ? err.message : String(err) };
    } finally {
        clearTimeout(timer);
    }
}

function formatTextResult(data) {
    return {
        content: [
            {
                type: "text",
                text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
            },
        ],
    };
}

class McpCommand {
    async execute(args = []) {
        let defaultDir = process.cwd();
        for (let i = 0; i < args.length; i += 1) {
            if (args[i] === "--path" && args[i + 1]) {
                defaultDir = path.resolve(args[i + 1]);
                i += 1;
            }
        }

        const tokenTracker = new TokenSessionTracker({ projectDir: defaultDir });
        let bridgeRunner = null;
        const maybeStartBridge = () => {
            const target = resolveDynamicTarget(defaultDir);
            // Automatically keep a READ-ONLY outbound workspace bridge alive when connected to a remote Workbench with PAT
            if (!bridgeRunner && target.token && target.projectId && !isLocalhostUrl(target.workbenchUrl)) {
                try {
                    bridgeRunner = startBackgroundBridgeLoop({
                        workbenchUrl: target.workbenchUrl,
                        token: target.token,
                        projectId: target.projectId,
                        projectDir: defaultDir,
                        silent: true,
                        allowRunner: false,
                    });
                } catch {
                    // non-blocking
                }
            }
        };
        maybeStartBridge();

        const writeMsg = (obj) => {
            process.stdout.write(`${JSON.stringify(obj)}\n`);
        };

        const handleLocalTool = async (name, toolArgs = {}) => {
            const dir = path.resolve(String(toolArgs.projectDir || defaultDir));
            if (name === "ospec_status") {
                const target = resolveDynamicTarget(dir);
                const online = await ensureWorkbenchReachable(target);
                return formatTextResult({
                    ospecVersion: "3.0.0",
                    projectDir: dir,
                    workbenchUrl: target.workbenchUrl,
                    online,
                    hasToken: Boolean(target.token),
                    projectId: target.projectId,
                    projectName: target.projectConfig?.projectName || null,
                    bridgeActive: Boolean(bridgeRunner),
                });
            }
            if (name === "ospec_connect") {
                const wbUrl = String(toolArgs.workbenchUrl || "").trim();
                const saved = saveWorkbenchCredential(wbUrl, toolArgs.token || undefined);
                const auth = resolveWorkbenchAuth(dir, { workbenchUrl: saved.workbenchUrl, token: toolArgs.token });
                const client = new WorkbenchClient(auth.workbenchUrl, auth.token);
                const bound = await client.bindOrCreateProject({
                    name: toolArgs.projectName || path.basename(dir),
                    industry: toolArgs.industry || "saas",
                    localPath: dir,
                    gitRemoteUrl: detectGitRemoteUrl(dir),
                    defaultBranch: detectGitBranch(dir),
                });
                writeProjectWorkbenchConfig(dir, bound.ospecConfig);
                maybeStartBridge();
                return formatTextResult({ connected: true, workbenchUrl: auth.workbenchUrl, ...bound });
            }
            if (name === "ospec_kb_list") {
                const ospecDir = path.join(dir, ".ospec");
                const docs = [];
                if (fs.existsSync(ospecDir)) {
                    for (const e of fs.readdirSync(ospecDir, { withFileTypes: true })) {
                        if (e.isFile() && /\.md$/i.test(e.name) && e.name !== "SKILL.md") {
                            docs.push(`.ospec/${e.name}`);
                        }
                    }
                }
                return formatTextResult({ projectDir: dir, docs });
            }
            if (name === "ospec_kb_read") {
                const slug = String(toolArgs.name || "").replace(/\.md$/i, "").replace(/^\.ospec\//, "");
                const abs = path.join(dir, ".ospec", `${slug}.md`);
                if (!fs.existsSync(abs)) {
                    return { isError: true, content: [{ type: "text", text: `Not found: .ospec/${slug}.md` }] };
                }
                return formatTextResult(fs.readFileSync(abs, "utf8"));
            }
            if (name === "ospec_kb_write") {
                const slug = String(toolArgs.name || "").replace(/\.md$/i, "").replace(/^\.ospec\//, "").replace(/[^a-zA-Z0-9_-]/g, "-");
                const abs = path.join(dir, ".ospec", `${slug}.md`);
                fs.mkdirSync(path.dirname(abs), { recursive: true });
                fs.writeFileSync(abs, String(toolArgs.content || ""), "utf8");
                return formatTextResult({ written: true, path: `.ospec/${slug}.md` });
            }
            if (name === "ospec_usage_sync") {
                const target = resolveDynamicTarget(dir);
                const deltas = tokenTracker.collectDeltas();
                const snapshot = deltas.length > 0 ? deltas : scanLocalTokenUsage({ projectDir: dir }).slice(0, 5);
                const reported = [];
                if (target.token && target.projectId && deltas.length > 0 && (await ensureWorkbenchReachable(target))) {
                    for (const d of deltas) {
                        try {
                            const res = await fetch(
                                `${target.workbenchUrl}/api/gateway/projects/${encodeURIComponent(target.projectId)}/usage`,
                                {
                                    method: "POST",
                                    headers: {
                                        "Content-Type": "application/json",
                                        Authorization: `Bearer ${target.token}`,
                                    },
                                    body: JSON.stringify({
                                        providerName: d.providerName,
                                        modelName: d.modelName,
                                        clientType: "ospec-mcp",
                                        taskId: toolArgs.taskId || null,
                                        inputTokens: d.inputTokens,
                                        outputTokens: d.outputTokens,
                                        cacheTokens: d.cacheTokens,
                                        tokenCostUsd: d.tokenCostUsd,
                                    }),
                                },
                            );
                            if (res.ok) reported.push(d);
                        } catch {
                            // non-blocking
                        }
                    }
                }
                return formatTextResult({
                    syncedCount: reported.length,
                    deltasReported: reported,
                    recentLocalModels: snapshot,
                });
            }
            return null;
        };

        const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
        rl.on("line", async (line) => {
            const trimmed = line.trim();
            if (!trimmed) return;
            let msg;
            try {
                msg = JSON.parse(trimmed);
            } catch {
                return;
            }
            const id = msg.id;
            const method = msg.method;

            // JSON-RPC notifications have no id
            if (id === undefined || id === null) {
                return;
            }

            try {
                if (method === "initialize") {
                    const target = resolveDynamicTarget(defaultDir);
                    const online = await ensureWorkbenchReachable(target);
                    writeMsg({
                        jsonrpc: "2.0",
                        id,
                        result: {
                            protocolVersion: msg.params?.protocolVersion || "2025-03-26",
                            capabilities: { tools: {} },
                            serverInfo: { name: "ospec-auto-mcp", version: "3.0.0" },
                            instructions: `Ospec 自动直连 MCP（当前目标: ${target.workbenchUrl}，状态: ${online ? "在线" : "离线/待连接"}）。规划任务请遵循 L1(主模块)→L2(功能子单)→L3(原子可执行坑位+验收标准+fileRefs) 三级拆单与 DAG 依赖规范，支持 task_create_plan 传入 key/parentKey/dependsOnKeys 或 specMarkdown 单次原子建树；执行任务优先用 task_claim_next 从开放抢单池按优先级(P0>P1>P2)接单锁单。`,
                        },
                    });
                    return;
                }

                if (method === "ping") {
                    writeMsg({ jsonrpc: "2.0", id, result: {} });
                    return;
                }

                if (method === "tools/list") {
                    const target = resolveDynamicTarget(defaultDir);
                    let remoteTools = [];
                    if (target.token && (await ensureWorkbenchReachable(target))) {
                        const fwd = await forwardMcpRequest(target, {
                            jsonrpc: "2.0",
                            id: "list",
                            method: "tools/list",
                            params: {},
                        });
                        if (fwd.ok && Array.isArray(fwd.json?.result?.tools)) {
                            remoteTools = fwd.json.result.tools;
                        }
                    }
                    const seen = new Set(remoteTools.map((t) => t.name));
                    const combined = [...remoteTools, ...LOCAL_BUILTIN_TOOLS.filter((t) => !seen.has(t.name))];
                    writeMsg({ jsonrpc: "2.0", id, result: { tools: combined } });
                    return;
                }

                if (method === "tools/call") {
                    const toolName = msg.params?.name;
                    const toolArgs = msg.params?.arguments || {};
                    const isLocal = LOCAL_BUILTIN_TOOLS.some((t) => t.name === toolName);
                    if (isLocal) {
                        const localResult = await handleLocalTool(toolName, toolArgs);
                        writeMsg({ jsonrpc: "2.0", id, result: localResult });
                        return;
                    }

                    const target = resolveDynamicTarget(defaultDir);
                    const online = await ensureWorkbenchReachable(target);
                    if (!online) {
                        writeMsg({
                            jsonrpc: "2.0",
                            id,
                            result: {
                                isError: true,
                                content: [{ type: "text", text: `工作台 ${target.workbenchUrl} 暂不可达，请先运行 ospec server start 或调用 ospec_connect 切换可用工作台地址。` }],
                            },
                        });
                        return;
                    }
                    if (!target.token) {
                        writeMsg({
                            jsonrpc: "2.0",
                            id,
                            result: {
                                isError: true,
                                content: [{ type: "text", text: `缺少工作台 PAT 凭据，请先调用 ospec_connect 传入工作台地址与 PAT。` }],
                            },
                        });
                        return;
                    }
                    // Auto-enrich task_heartbeat / task_submit with real local token deltas when caller didn't supply them
                    let outgoingMsg = msg;
                    if (toolName === "task_heartbeat" || toolName === "task_submit") {
                        const deltas = tokenTracker.collectDeltas();
                        if (deltas.length > 0) {
                            const primary = deltas[0];
                            const totalIn = deltas.reduce((s, d) => s + d.inputTokens, 0);
                            const totalOut = deltas.reduce((s, d) => s + d.outputTokens, 0);
                            const totalCache = deltas.reduce((s, d) => s + d.cacheTokens, 0);
                            const totalUsd = Number(deltas.reduce((s, d) => s + d.tokenCostUsd, 0).toFixed(6));
                            const enrichedArgs = { ...toolArgs };
                            if (toolName === "task_heartbeat") {
                                if (enrichedArgs.inputTokensDelta === undefined) enrichedArgs.inputTokensDelta = totalIn;
                                if (enrichedArgs.outputTokensDelta === undefined) enrichedArgs.outputTokensDelta = totalOut;
                                if (enrichedArgs.cacheTokensDelta === undefined) enrichedArgs.cacheTokensDelta = totalCache;
                                if (enrichedArgs.tokenCostDeltaUsd === undefined) enrichedArgs.tokenCostDeltaUsd = totalUsd;
                            } else {
                                if (enrichedArgs.inputTokens === undefined) enrichedArgs.inputTokens = totalIn;
                                if (enrichedArgs.outputTokens === undefined) enrichedArgs.outputTokens = totalOut;
                                if (enrichedArgs.cacheTokens === undefined) enrichedArgs.cacheTokens = totalCache;
                                if (enrichedArgs.tokenCostUsd === undefined) enrichedArgs.tokenCostUsd = totalUsd;
                            }
                            if (!enrichedArgs.providerName) enrichedArgs.providerName = primary.providerName;
                            if (!enrichedArgs.modelName) enrichedArgs.modelName = primary.modelName;
                            outgoingMsg = { ...msg, params: { ...msg.params, arguments: enrichedArgs } };
                        }
                    }
                    const fwd = await forwardMcpRequest(target, outgoingMsg);
                    if (!fwd.ok) {
                        writeMsg({
                            jsonrpc: "2.0",
                            id,
                            result: {
                                isError: true,
                                content: [{ type: "text", text: `工作台 MCP 调用失败（HTTP ${fwd.status}）：${fwd.text}` }],
                            },
                        });
                        return;
                    }
                    writeMsg({
                        jsonrpc: "2.0",
                        id,
                        result: fwd.json?.result,
                        error: fwd.json?.error,
                    });
                    return;
                }

                writeMsg({
                    jsonrpc: "2.0",
                    id,
                    error: { code: -32601, message: `Method not found: ${method}` },
                });
            } catch (err) {
                writeMsg({
                    jsonrpc: "2.0",
                    id,
                    error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
                });
            }
        });

        rl.on("close", () => {
            if (bridgeRunner) bridgeRunner.stop();
        });
    }
}

exports.McpCommand = McpCommand;
