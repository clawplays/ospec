const __ospecModuleTag = {};
void __ospecModuleTag;
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkbenchCommand = void 0;
exports.getWorkbenchHelpText = getWorkbenchHelpText;
exports.getConnectHelpText = getConnectHelpText;
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");
const { execFileSync } = require("child_process");
const { BaseCommand } = require("./BaseCommand");
const { detectGitBranch, detectGitRemoteUrl, expandTildePath, normalizeWorkbenchUrl, resolveWorkbenchAuth, saveWorkbenchCredential, writeProjectWorkbenchConfig, } = require("../workbench/config");
const { WorkbenchClient } = require("../workbench/client");
const { ensurePersonalBridgeDaemon } = require("./BridgeCommand");
function getConnectHelpText() {
    return `
Ospec Connect:
  ospec connect [ospec-url] [options]
    Handshake with Ospec (defaults to http://localhost:3456), bind or auto-create
    the current project, and write non-secret .ospec/project.json.

Options:
  --member <name-or-id>    Pair as team member (auto-provisions local credential & starts personal bridge daemon)
  --password <pass>        Member or team password (when team login protection is enabled)
  --host-only              Only pair this computer to your account without creating/binding a project in cwd
  --no-bridge              Do not auto-start background personal bridge daemon for remote servers
  --name <project-name>    Project name (defaults to directory basename)
  --industry <type>        game | saas | erp | miniapp (default: saas)
  --priority <level>       P0 | P1 | P2 (default: P1)
  --summary <text>         Project goal summary
  --path <dir>             Target repository directory (default: cwd)
  --json                   Output machine-readable JSON
`;
}
function getWorkbenchHelpText() {
    return `
Ospec Planning & Collaboration Commands:
  ospec connect [url] [--name <name>] [--industry game|saas|erp|miniapp]
                                                   - connect & bind/create project on Ospec
  ospec workbench status [--path <dir>] [--json]   - show Ospec binding, stages & live project brief
  ospec plan stage --name <name> [--gate <title>] [--status active|pending] [--json]
                                                   - create a stage in the bound Ospec project
  ospec plan spec <spec.md> [--preview] [--stage <id>] [--auto-chain] [--assign-defaults] [--json]
                                                   - compile Spec/PRD Markdown into Stages + L1->L2->L3 DAG tasks
  ospec plan task --stage <id> --title <title> [--desc <text>] [--level 1|2|3] [--parent <taskId>]
                  [--depends <id1,id2>] [--days <n>] [--priority P0|P1|P2] [--manual-gate]
                  [--files a.md,b.csv] [--json-file tree.json] [--spec-file spec.md] [--json]
                                                   - create single task or atomic L1->L2->L3 tree (key/parentKey/dependsOnKeys)
  ospec plan waves [--json]                        - inspect topological concurrent Waves & Critical Path (CPM)
  ospec plan artifacts <taskId> --files a.md,b.csv [--status in_progress|in_review|done] [--summary "..."]
                                                   - attach real repo fileRefs & update task progress
  ospec work next [--client <type>] [--json]       - auto-claim & lock highest-priority (P0>P1>P2) unlocked task
  ospec work list [--claimable] [--status <status>] [--json]
                                                   - list tasks for the bound project
  ospec work claim <taskId> [--client <type>] [--json]
                                                   - atomically claim task lease
  ospec work packet <taskId> [--json]              - fetch self-contained TaskPacket
  ospec work submit <runId> --lease <token> [--pr <url>] [--files a.md,b.csv] [--note "..."] [--json]
                                                   - submit deliverables & verification evidence
  ospec work block <runId> --lease <token> --reason "..." [--severity high|medium|low] [--json]
                                                   - report blocker & auto-create project risk
  ospec work evaluate <taskCodeOrId> [--cross] [--json]
                                                   - decoupled independent verification (rules + hygiene + optional cross-model blind review)
  ospec work handoff <taskCodeOrId> [--out <file.md>] [--json]
                                                   - generate @-handoff cross-client / cross-member context packet
  ospec work radar [--json]                        - check live multi-developer / multi-wave file collision radar
  ospec kb search --q <query> [--json]             - hybrid knowledge locate (local .ospec + Ospec shared KB)
`;
}
function parseFlags(args) {
    const positionals = [];
    const flags = {};
    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (!arg.startsWith("--")) {
            positionals.push(arg);
            continue;
        }
        const eqIdx = arg.indexOf("=");
        if (eqIdx > 2) {
            const key = arg.slice(2, eqIdx);
            flags[key] = arg.slice(eqIdx + 1);
            continue;
        }
        const key = arg.slice(2);
        const next = args[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
            flags[key] = next;
            i += 1;
        }
        else {
            flags[key] = true;
        }
    }
    return { positionals, flags };
}
function parseCsvList(raw) {
    if (!raw || typeof raw !== "string")
        return [];
    return raw
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}
function getActiveRunsFilePath() {
    return path.join(os.homedir(), ".ospec", "active-runs.json");
}
function saveLocalActiveRun(projectId, runInfo) {
    if (!projectId || !runInfo.runId || !runInfo.leaseToken)
        return;
    try {
        const p = getActiveRunsFilePath();
        let all = {};
        if (fs.existsSync(p)) {
            try {
                all = JSON.parse(fs.readFileSync(p, "utf8")) || {};
            }
            catch {
                all = {};
            }
        }
        all[projectId] = { ...runInfo, updatedAt: new Date().toISOString() };
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, JSON.stringify(all, null, 2), "utf8");
    }
    catch { /* ignore */ }
}
function loadLocalActiveRun(projectId) {
    if (!projectId)
        return null;
    try {
        const p = getActiveRunsFilePath();
        if (!fs.existsSync(p))
            return null;
        const all = JSON.parse(fs.readFileSync(p, "utf8")) || {};
        return all[projectId] || null;
    }
    catch {
        return null;
    }
}
function clearLocalActiveRun(projectId, runId) {
    if (!projectId)
        return;
    try {
        const p = getActiveRunsFilePath();
        if (!fs.existsSync(p))
            return;
        const all = JSON.parse(fs.readFileSync(p, "utf8")) || {};
        if (all[projectId] && (!runId || all[projectId].runId === runId)) {
            delete all[projectId];
            fs.writeFileSync(p, JSON.stringify(all, null, 2), "utf8");
        }
    }
    catch { /* ignore */ }
}
function promptLine(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });
        rl.question(question, (answer) => {
            rl.close();
            resolve(answer.trim());
        });
    });
}
class WorkbenchCommand extends BaseCommand {
    async connect(args = []) {
        const { positionals, flags } = parseFlags(args);
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const existingAuth = resolveWorkbenchAuth(targetDir, {
            workbenchUrl: positionals[0] || (typeof flags.url === "string" ? flags.url : undefined),
            token: typeof flags.token === "string" ? flags.token : undefined,
        });
        let workbenchUrl = existingAuth.workbenchUrl;
        if (!workbenchUrl) {
            workbenchUrl = "http://localhost:3456";
        }
        let token = existingAuth.token;
        let client = new WorkbenchClient(workbenchUrl, token);
        // 1. Handshake manifest
        const manifest = await client.getManifest();
        // 1b. One-command team member pairing when --member is provided (or remote team URL lacks a token)
        const isLocalTarget = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(workbenchUrl);
        const requestedMember = typeof flags.member === "string" && flags.member.trim()
            ? flags.member.trim()
            : !token && !isLocalTarget
                ? (os.userInfo().username || "team-member")
                : "";
        let pairedMember = null;
        if (requestedMember) {
            let password = typeof flags.password === "string" ? flags.password : undefined;
            try {
                const paired = await client.pairMember({
                    member: requestedMember,
                    password,
                    machineName: os.hostname(),
                    role: typeof flags.role === "string" ? flags.role : undefined,
                    department: typeof flags.dept === "string" ? flags.dept : undefined,
                });
                token = paired.token;
                pairedMember = paired.actor;
                client = new WorkbenchClient(workbenchUrl, token);
            }
            catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                if (msg.includes("AUTH_PASSWORD_REQUIRED") && process.stdin.isTTY && !asJson && !password) {
                    const inputPwd = await promptLine(`请输入成员「${requestedMember}」或团队登录口令: `);
                    const paired = await client.pairMember({
                        member: requestedMember,
                        password: inputPwd,
                        machineName: os.hostname(),
                    });
                    token = paired.token;
                    pairedMember = paired.actor;
                    client = new WorkbenchClient(workbenchUrl, token);
                }
                else {
                    throw err;
                }
            }
        }
        // 2. Save default workbench URL & auto-paired member credential into ~/.ospec/credentials.json
        const { credPath } = saveWorkbenchCredential(workbenchUrl, token);
        // 2b. For remote/cloud workbenches, automatically start background personal workstation bridge daemon ("谁登录就用谁的电脑")
        let bridgeDaemon = null;
        if (!isLocalTarget && token && !flags["no-bridge"]) {
            try {
                bridgeDaemon = ensurePersonalBridgeDaemon({
                    workbenchUrl,
                    allowRunner: !flags["read-only"],
                });
            }
            catch {
                bridgeDaemon = null;
            }
        }
        // 2c. If --host-only (or pairing with a remote server outside any Git/Ospec project folder without --name), skip creating a junk project!
        const hasGitOrOspec = fs.existsSync(path.join(targetDir, ".git")) ||
            fs.existsSync(path.join(targetDir, ".ospec", "project.json")) ||
            fs.existsSync(path.join(targetDir, ".ospec", "config.json"));
        const hostOnly = Boolean(flags["host-only"]) ||
            Boolean(flags["no-project"]) ||
            (!isLocalTarget && Boolean(requestedMember) && !flags.name && !hasGitOrOspec);
        if (hostOnly) {
            const hostPayload = {
                connected: true,
                hostOnly: true,
                workbenchName: manifest.workbenchName,
                protocolVersion: manifest.protocolVersion,
                workbenchUrl,
                member: pairedMember,
                credentialsPath: credPath,
                bridgeDaemon,
            };
            if (asJson) {
                console.log(JSON.stringify(hostPayload, null, 2));
                return hostPayload;
            }
            this.success(`已将当前开发机 (${os.hostname()}) 绑定至云端工作台 ${workbenchUrl}`);
            if (pairedMember) {
                this.info(`  登录成员: ${pairedMember.name} (${pairedMember.role} · ${pairedMember.accessRole})`);
            }
            if (bridgeDaemon && bridgeDaemon.pid) {
                this.info(`  个人开发机常驻桥接已就绪: PID ${bridgeDaemon.pid}（网页端登录你的账号即可直接使用本机 AI CLI）`);
            }
            this.info(`  凭据存储: ${credPath}`);
            this.info(`  提示: 进入具体 Git 项目目录执行 ospec connect --name "<项目名>" 即可关联项目`);
            return hostPayload;
        }
        // 3. Bind or auto-create project
        const projectName = (typeof flags.name === "string" && flags.name.trim()) ||
            (existingAuth.projectConfig && existingAuth.projectConfig.projectName) ||
            path.basename(targetDir);
        const gitRemoteUrl = detectGitRemoteUrl(targetDir);
        const defaultBranch = detectGitBranch(targetDir);
        const bindResult = await client.bindOrCreateProject({
            name: projectName,
            industry: typeof flags.industry === "string" ? flags.industry : undefined,
            priority: typeof flags.priority === "string" ? flags.priority : undefined,
            goalSummary: typeof flags.summary === "string" ? flags.summary : undefined,
            localPath: targetDir,
            gitRemoteUrl,
            defaultBranch,
        });
        // 4. Write non-secret .ospec/project.json
        const { cfgPath, config } = writeProjectWorkbenchConfig(targetDir, {
            ...bindResult.ospecConfig,
            industry: bindResult.project?.industry || bindResult.ospecConfig?.industry,
            workbenchUrl,
            localPath: targetDir,
        });
        const payload = {
            connected: true,
            workbenchName: manifest.workbenchName,
            protocolVersion: manifest.protocolVersion,
            created: bindResult.created,
            matchedBy: bindResult.matchedBy,
            project: bindResult.project,
            configPath: cfgPath,
            credentialsPath: credPath,
            ospecConfig: config,
            bridgeDaemon,
        };
        if (asJson) {
            console.log(JSON.stringify(payload, null, 2));
            return payload;
        }
        this.success(bindResult.created
            ? `已连接工作台并自动新建项目「${bindResult.project.name}」(${bindResult.project.code})`
            : `已连接工作台并绑定已有项目「${bindResult.project.name}」(${bindResult.project.code}, matchedBy=${bindResult.matchedBy})`);
        this.info(`  Ospec: ${manifest.workbenchName} (${workbenchUrl})`);
        if (pairedMember) {
            this.info(`  已配对成员: ${pairedMember.name} (${pairedMember.role} · ${pairedMember.accessRole})`);
        }
        if (bridgeDaemon && bridgeDaemon.pid) {
            this.info(`  个人开发机后台桥接: PID ${bridgeDaemon.pid} 已常驻在线 (${os.hostname()})`);
        }
        this.info(`  项目 ID: ${bindResult.project.id}`);
        this.info(`  本地配置: ${cfgPath}（无密钥，可安全纳入版本管理）`);
        this.info(`  凭据存储: ${credPath}`);
        return payload;
    }
    requireBoundContext(targetDir, flags) {
        const auth = resolveWorkbenchAuth(targetDir, {
            workbenchUrl: typeof flags.url === "string" ? flags.url : undefined,
            token: typeof flags.token === "string" ? flags.token : undefined,
            projectId: typeof flags.project === "string" ? flags.project : undefined,
        });
        if (!auth.workbenchUrl || !auth.projectId) {
            throw new Error('当前目录尚未绑定 Ospec 项目，请先运行: ospec connect http://localhost:3456');
        }
        return {
            ...auth,
            client: new WorkbenchClient(auth.workbenchUrl, auth.token),
        };
    }
    async execute(action = "status", ...rest) {
        if (!action || action === "help" || action === "--help" || action === "-h") {
            console.log(getWorkbenchHelpText());
            return;
        }
        if (action === "connect") {
            return this.connect(rest);
        }
        if (action === "status") {
            return this.handleStatus(rest);
        }
        if (action === "clone") {
            return this.handleClone(rest);
        }
        if (action === "stage") {
            return this.handleStage(rest);
        }
        if (action === "task") {
            return this.handleTask(rest);
        }
        if (action === "spec") {
            return this.handleSpec(rest);
        }
        if (action === "waves") {
            return this.handleWaves(rest);
        }
        if (action === "kb") {
            return this.handleKb(rest);
        }
        if (action === "change") {
            return this.handleQuickChange(rest);
        }
        if (action === "archive") {
            return this.handleArchiveRecord(rest);
        }
        throw new Error(`Unknown workbench action: ${action}. Run "ospec workbench --help".`);
    }
    async handleStatus(args) {
        const { flags } = parseFlags(args);
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const auth = resolveWorkbenchAuth(targetDir);
        if (!auth.workbenchUrl || !auth.projectId) {
            let localKb = null;
            let localCoverage = null;
            try {
                if (fs.existsSync(path.join(targetDir, ".ospec"))) {
                    const { auditLocalKbCoverage, scanLocalFourLayerKb } = require("../workbench/kb-engine");
                    localKb = scanLocalFourLayerKb("local", targetDir);
                    localCoverage = auditLocalKbCoverage("local", targetDir);
                }
            }
            catch { /* ignore */ }
            const res = {
                bound: false,
                workbenchUrl: auth.workbenchUrl || null,
                projectId: null,
                projectConfig: auth.projectConfig || null,
                localPath: targetDir,
                kbSummary: localKb ? localKb.summary : null,
                kbCoveragePercent: localCoverage ? localCoverage.coveragePercent : null,
            };
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            this.info("\nOspec Project Status");
            this.info("====================");
            this.info(`Project:   ${auth.projectConfig?.projectName || path.basename(targetDir)} (local / unbound)`);
            this.info(`LocalPath: ${targetDir}`);
            if (localKb && localCoverage) {
                const s = localKb.summary;
                this.info(`4-Layer KB: ${s.totalDocs} docs (L0:${s.l0AlwaysCount} L1:${s.l1IndexCount} L2:${s.l2DomainCount} L3:${s.l3ArchiveCount}) · Coverage ${localCoverage.coveragePercent}%`);
            }
            this.info('Workbench: 未绑定（运行 "ospec connect http://localhost:3456" 即可关联或自动建项）');
            return;
        }
        const client = new WorkbenchClient(auth.workbenchUrl, auth.token);
        let reachable = false;
        let manifest = null;
        let brief = null;
        let error = null;
        try {
            manifest = await client.getManifest();
            brief = await client.getProjectBrief(auth.projectId);
            reachable = true;
        }
        catch (err) {
            error = err instanceof Error ? err.message : String(err);
        }
        const payload = {
            bound: true,
            reachable,
            workbenchUrl: auth.workbenchUrl,
            projectId: auth.projectId,
            projectConfig: auth.projectConfig,
            manifest,
            brief,
            error,
        };
        if (asJson) {
            console.log(JSON.stringify(payload, null, 2));
            return;
        }
        this.info("\nOspec Project Status");
        this.info("====================");
        this.info(`Ospec URL: ${auth.workbenchUrl} (${reachable ? "online" : "offline"})`);
        this.info(`Project:   ${auth.projectConfig?.projectName || "-"} (${auth.projectId})`);
        this.info(`LocalPath: ${auth.projectConfig?.localPath || targetDir}`);
        if (brief && brief.project) {
            this.info(`Progress:  ${Math.round(brief.project.progressPercent || 0)}% (${brief.stages?.length || 0} stages)`);
        }
        try {
            const { getPersonalBridgeStatus } = require("./BridgeCommand");
            const bst = getPersonalBridgeStatus();
            this.info(`Bridge:    ${bst.running ? `running (PID ${bst.pid} · ${bst.machineName})` : "idle (auto-wakes on command)"}`);
        }
        catch { /* ignore */ }
        try {
            const { auditLocalKbCoverage, scanLocalFourLayerKb } = require("../workbench/kb-engine");
            const localDir = auth.projectConfig?.localPath || targetDir;
            if (fs.existsSync(localDir)) {
                const kb = scanLocalFourLayerKb(auth.projectId, localDir);
                const aud = auditLocalKbCoverage(auth.projectId, localDir);
                this.info(`4-Layer KB: ${kb.summary.totalDocs} docs (L0:${kb.summary.l0AlwaysCount} L1:${kb.summary.l1IndexCount} L2:${kb.summary.l2DomainCount} L3:${kb.summary.l3ArchiveCount}) · Coverage ${aud.coveragePercent}%`);
            }
        }
        catch { /* ignore */ }
        if (reachable) {
            try {
                const radar = await client.getCollisionRadar(auth.projectId);
                this.info(`Radar:     ${radar.collisionCount === 0 ? `clean (${radar.activeTaskCount} active tasks)` : `${radar.collisionCount} concurrent file collision(s)!`}`);
            }
            catch { /* ignore */ }
        }
        if (error) {
            this.warn(`Warning:   ${error}`);
        }
    }
    async handleClone(args) {
        const { positionals, flags } = parseFlags(args);
        const repoUrl = positionals[0] || (typeof flags.repo === "string" ? flags.repo : "");
        if (!repoUrl) {
            throw new Error("Usage: ospec clone <git-repo-url> [target-dir] [--branch <branch>] [--name <project-name>] [--industry game|saas|erp|miniapp]");
        }
        const rawRepoName = repoUrl.trim().replace(/\.git$/i, "").replace(/\/+$/, "").split(/[/:]/).pop() || "project";
        const targetDir = path.resolve(positionals[1] || path.join(process.cwd(), rawRepoName));
        const branch = typeof flags.branch === "string" ? flags.branch.trim() : "";
        const { detectGitProxyArgs } = require("./BridgeCommand");
        const proxyArgs = detectGitProxyArgs(repoUrl);
        if (!fs.existsSync(path.join(targetDir, ".git"))) {
            this.info(`正在从 ${repoUrl} 克隆项目至 ${targetDir} ...`);
            fs.mkdirSync(path.dirname(targetDir), { recursive: true });
            const cloneArgs = [...proxyArgs, "clone"];
            if (branch)
                cloneArgs.push("--branch", branch);
            cloneArgs.push(repoUrl, targetDir);
            execFileSync("git", cloneArgs, { stdio: "inherit", windowsHide: true });
        }
        else {
            this.info(`目标目录已存在 Git 仓库，直接执行 Ospec 工作台关联: ${targetDir}`);
        }
        const connectArgs = ["--path", targetDir];
        if (typeof flags.url === "string")
            connectArgs.push("--url", flags.url);
        if (typeof flags.name === "string")
            connectArgs.push("--name", flags.name);
        else
            connectArgs.push("--name", rawRepoName);
        if (typeof flags.industry === "string")
            connectArgs.push("--industry", flags.industry);
        if (flags.json)
            connectArgs.push("--json");
        return this.connect(connectArgs);
    }
    async handleStage(args) {
        const sub = args[0];
        if (sub !== "create") {
            throw new Error('Usage: ospec plan stage "<name>" [--gate "<title>"] [--status active|pending]');
        }
        const { positionals, flags } = parseFlags(args.slice(1));
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        const name = (typeof flags.name === "string" ? flags.name.trim() : "") || (positionals[0] ? String(positionals[0]).trim() : "");
        if (!name) {
            throw new Error('stage create requires <stage-name> or --name "<stage-name>"');
        }
        const created = await client.createStage(projectId, {
            name,
            gateTitle: typeof flags.gate === "string" ? flags.gate : undefined,
            status: typeof flags.status === "string" ? flags.status : undefined,
        });
        if (asJson) {
            console.log(JSON.stringify(created, null, 2));
            return;
        }
        this.success(`已创建阶段「${created.name}」(${created.id}, seq=${created.seq})`);
    }
    async handleTask(args) {
        const sub = args[0];
        const { positionals, flags } = parseFlags(args.slice(1));
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        if (sub === "list") {
            const res = await client.listTasks({
                projectId,
                claimableOnly: Boolean(flags.claimable),
                status: typeof flags.status === "string" ? flags.status : undefined,
            });
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            const tasks = res.tasks || [];
            this.info(`项目任务共 ${tasks.length} 条:`);
            for (const t of tasks) {
                const tag = t.isHumanGate ? " [手动门禁]" : "";
                this.info(`  - [${t.status}] ${t.code} (${t.id}) ${t.title}${tag}`);
            }
            return;
        }
        if (sub === "plan") {
            let payload;
            if (typeof flags["spec-file"] === "string") {
                const md = fs.readFileSync(path.resolve(flags["spec-file"]), "utf8");
                payload = {
                    specMarkdown: md,
                    stageId: typeof flags.stage === "string" ? flags.stage : undefined,
                    autoChainSequentialL1: Boolean(flags["auto-chain"]),
                    assignDefaultActors: Boolean(flags["assign-defaults"]),
                };
            }
            else if (typeof flags["json-file"] === "string") {
                const raw = fs.readFileSync(path.resolve(flags["json-file"]), "utf8");
                const parsed = JSON.parse(raw);
                payload = Array.isArray(parsed) ? { tasks: parsed } : parsed;
            }
            else {
                const stageId = typeof flags.stage === "string" ? flags.stage : "";
                const title = (typeof flags.title === "string" ? flags.title.trim() : "") || (positionals[0] ? String(positionals[0]).trim() : "");
                if (!stageId || !title) {
                    throw new Error('task plan requires --stage <stageId> and (<title> or --title "<title>") (or --json-file <tree.json> / --spec-file <spec.md>)');
                }
                const parsedLevel = flags.level ? Number(flags.level) : undefined;
                const parsedDays = flags.days ? Number(flags.days) : undefined;
                payload = {
                    tasks: [
                        {
                            key: typeof flags.key === "string" ? flags.key : undefined,
                            stageId,
                            parentTaskId: typeof flags.parent === "string" ? flags.parent : null,
                            parentKey: typeof flags["parent-key"] === "string" ? flags["parent-key"] : null,
                            title,
                            description: typeof flags.desc === "string" ? flags.desc : undefined,
                            level: parsedLevel && [1, 2, 3].includes(parsedLevel) ? parsedLevel : undefined,
                            estimatedDays: parsedDays && parsedDays > 0 ? parsedDays : undefined,
                            priority: typeof flags.priority === "string" ? flags.priority : undefined,
                            isHumanGate: Boolean(flags["manual-gate"]),
                            dependsOnTaskIds: parseCsvList(flags.depends),
                            dependsOnKeys: parseCsvList(flags["depends-keys"]),
                            fileRefs: parseCsvList(flags.files),
                            status: typeof flags.status === "string" ? flags.status : undefined,
                        },
                    ],
                };
            }
            const res = await client.planTasks(projectId, payload);
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return res;
            }
            this.success(`已向 Ospec 创建 ${res.createdCount} 条任务:`);
            for (const t of res.tasks || []) {
                const indent = "  ".repeat(Math.max(0, (t.level || 1) - 1));
                const gateTag = t.isHumanGate ? " [手动门禁]" : "";
                this.info(`  ${indent}- [L${t.level || 1}·${t.priority || "P1"}] ${t.code} (${t.id}) ${t.title}${gateTag}`);
            }
            return res;
        }
        const resolveTaskCodeOrId = async (rawCodeOrId) => {
            const clean = String(rawCodeOrId || "").trim();
            if (!clean)
                throw new Error("请指定任务编号或 ID（如 T01）");
            if (clean.startsWith("tsk-") || clean.startsWith("task-"))
                return clean;
            const lower = clean.toLowerCase();
            const listRes = await client.listTasks({ projectId });
            const tasks = listRes.tasks || [];
            const exact = tasks.find((t) => t.id === clean ||
                String(t.code || "").toLowerCase() === lower);
            if (exact)
                return exact.id;
            const suffixMatches = tasks.filter((t) => String(t.code || "").toLowerCase().endsWith(`-${lower}`));
            if (suffixMatches.length === 1)
                return suffixMatches[0].id;
            return clean;
        };
        if (sub === "artifacts") {
            const rawTaskId = positionals[0] || (typeof flags.task === "string" ? flags.task : "");
            if (!rawTaskId) {
                throw new Error("task artifacts requires <taskCodeOrId>");
            }
            const taskId = await resolveTaskCodeOrId(rawTaskId);
            const fileRefs = parseCsvList(flags.files);
            const res = await client.updateTaskArtifacts(taskId, {
                fileRefs,
                summary: typeof flags.summary === "string" ? flags.summary : undefined,
                status: typeof flags.status === "string" ? flags.status : undefined,
                deliverableUrl: typeof flags.url === "string" ? flags.url : undefined,
            });
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            this.success(`已更新任务 ${res.taskId} 产物 (${res.fileRefs.length} 个文件，状态: ${res.status})`);
            return;
        }
        if (sub === "claim") {
            const rawTaskId = positionals[0];
            if (!rawTaskId)
                throw new Error("task claim requires <taskCodeOrId>");
            const taskId = await resolveTaskCodeOrId(rawTaskId);
            const res = await client.claimTask(taskId, {
                clientType: typeof flags.client === "string" ? flags.client : "ospec-cli",
                branchName: typeof flags.branch === "string" ? flags.branch : detectGitBranch(targetDir),
                worktreePath: typeof flags.worktree === "string" ? path.resolve(flags.worktree) : targetDir,
            });
            if (res?.run?.id && res?.run?.leaseToken) {
                saveLocalActiveRun(projectId, { runId: res.run.id, leaseToken: res.run.leaseToken, taskId });
            }
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            this.success(`已领取任务 ${rawTaskId} (${taskId}): runId=${res.run.id}, leaseToken=${res.run.leaseToken}`);
            return;
        }
        if (sub === "next") {
            const res = await client.claimNextTask({
                projectId: typeof flags.project === "string" ? flags.project : projectId,
                stageId: typeof flags.stage === "string" ? flags.stage : undefined,
                clientType: typeof flags.client === "string" ? flags.client : "ospec-cli",
                branchName: typeof flags.branch === "string" ? flags.branch : detectGitBranch(targetDir),
                worktreePath: typeof flags.worktree === "string" ? path.resolve(flags.worktree) : targetDir,
            });
            if (res?.claimed && res?.run?.id && res?.run?.leaseToken) {
                saveLocalActiveRun(projectId, {
                    runId: res.run.id,
                    leaseToken: res.run.leaseToken,
                    taskId: res.task?.id || res.packet?.task?.id || res.run?.taskId,
                });
            }
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            if (!res.claimed) {
                this.info(res.message || "当前任务池没有可领取的待办任务");
                return;
            }
            this.success(res.message);
            this.info(`  runId:      ${res.run.id}`);
            this.info(`  leaseToken: ${res.run.leaseToken}`);
            return;
        }
        if (sub === "packet") {
            const rawTaskId = positionals[0];
            if (!rawTaskId)
                throw new Error("task packet requires <taskCodeOrId>");
            const taskId = await resolveTaskCodeOrId(rawTaskId);
            const res = await client.getTaskPacket(taskId);
            console.log(JSON.stringify(res, null, 2));
            return;
        }
        if (sub === "heartbeat") {
            const saved = loadLocalActiveRun(projectId);
            const runId = positionals[0] || saved?.runId || "";
            const leaseToken = (typeof flags.lease === "string" ? flags.lease : "") || saved?.leaseToken || "";
            if (!runId || !leaseToken) {
                throw new Error("ospec work heartbeat requires <runId> --lease <leaseToken> (or an active claimed task in this project)");
            }
            const pct = flags.pct !== undefined ? Number(flags.pct) : undefined;
            const noteStr = typeof flags.note === "string" ? flags.note : typeof flags.summary === "string" ? flags.summary : undefined;
            const res = await client.heartbeatRun(runId, {
                leaseToken,
                progressPct: Number.isFinite(pct) ? pct : undefined,
                progressNote: noteStr,
            });
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return res;
            }
            this.success(`已续租并上报心跳 ${runId}${pct !== undefined ? ` (${pct}%)` : ""}`);
            return res;
        }
        if (sub === "release") {
            const saved = loadLocalActiveRun(projectId);
            const runId = positionals[0] || saved?.runId || "";
            const leaseToken = (typeof flags.lease === "string" ? flags.lease : "") || saved?.leaseToken || "";
            if (!runId || !leaseToken) {
                throw new Error("ospec work release requires <runId> --lease <leaseToken> (or an active claimed task in this project)");
            }
            const res = await client.releaseRun(runId, {
                leaseToken,
                reason: typeof flags.reason === "string" ? flags.reason : typeof flags.note === "string" ? flags.note : undefined,
            });
            clearLocalActiveRun(projectId, runId);
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return res;
            }
            this.success(`已释放任务租约 ${runId}，任务已退回待办池 (${res.taskStatus || "todo"})`);
            return res;
        }
        if (sub === "submit" || sub === "done") {
            const saved = loadLocalActiveRun(projectId);
            const runId = positionals[0] || saved?.runId || "";
            const leaseToken = (typeof flags.lease === "string" ? flags.lease : "") || saved?.leaseToken || "";
            if (!runId || !leaseToken) {
                throw new Error("task submit/done requires <runId> --lease <leaseToken> (or an active claimed task in this project)");
            }
            let fileRefs = parseCsvList(flags.files);
            if (fileRefs.length === 0) {
                try {
                    const stOut = execFileSync("git", ["status", "--porcelain=v1"], {
                        cwd: targetDir,
                        encoding: "utf8",
                        stdio: ["ignore", "pipe", "ignore"],
                        windowsHide: true,
                    });
                    fileRefs = stOut
                        .split(/\r?\n/)
                        .filter((l) => l.trim().length > 0)
                        .map((l) => l.replace(/^\s*[MADRCU?!]+\s+/, "").trim().replace(/^"|"$/g, "").replace(/\\/g, "/"))
                        .filter(Boolean);
                }
                catch {
                    fileRefs = [];
                }
            }
            const cmdStr = typeof flags.cmd === "string" ? flags.cmd.trim() : "";
            const noteStr = typeof flags.note === "string"
                ? flags.note
                : typeof flags.summary === "string"
                    ? flags.summary
                    : undefined;
            const evidence = cmdStr
                ? {
                    commands: [{ command: cmdStr, exitCode: 0 }],
                    hygieneChecked: true,
                    notes: noteStr,
                }
                : undefined;
            const res = await client.submitRun(runId, {
                leaseToken,
                prUrl: typeof flags.pr === "string" ? flags.pr : undefined,
                deliverableUrl: typeof flags.url === "string" ? flags.url : undefined,
                changedFiles: fileRefs,
                fileRefs,
                evidence,
                progressNote: noteStr,
            });
            clearLocalActiveRun(projectId, runId);
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            this.success(`已提交任务执行 ${runId}，当前任务状态: ${res.taskStatus}`);
            return;
        }
        if (sub === "blocker" || sub === "block") {
            const saved = loadLocalActiveRun(projectId);
            const runId = positionals[0] || saved?.runId || "";
            const leaseToken = (typeof flags.lease === "string" ? flags.lease : "") || saved?.leaseToken || "";
            const reason = typeof flags.reason === "string"
                ? flags.reason
                : typeof flags.title === "string"
                    ? flags.title
                    : "";
            if (!runId || !leaseToken || !reason) {
                throw new Error('task block requires [<runId> --lease <leaseToken>] --reason "..."');
            }
            const res = await client.reportBlocker(runId, {
                leaseToken,
                reason,
                severity: typeof flags.severity === "string" ? flags.severity : "high",
            });
            clearLocalActiveRun(projectId, runId);
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return;
            }
            this.warn(`已上报阻塞并生成风险 ${res.risk?.id || ""}: ${reason}`);
            return;
        }
        if (sub === "evaluate" || sub === "eval") {
            const rawTask = positionals[0] || (typeof flags.task === "string" ? flags.task : "");
            if (!rawTask) {
                throw new Error("Usage: ospec work evaluate <taskCodeOrId> [--cross] [--runner claude|codex|agy] [--json]");
            }
            const taskId = await resolveTaskCodeOrId(rawTask);
            const report = await client.evaluateTask(projectId, taskId, {
                mode: flags.cross ? "cross_model" : "fast",
                preferredRunner: typeof flags.runner === "string" ? flags.runner : null,
                branchName: typeof flags.branch === "string" ? flags.branch : null,
            });
            if (asJson) {
                console.log(JSON.stringify(report, null, 2));
                return report;
            }
            const icon = report.verdict === "pass" ? "✓" : report.verdict === "warn" ? "⚠" : "✕";
            this.info(`\n${icon} Ospec 独立验收报告 [${report.verdict.toUpperCase()} · ${report.score}/100] (${report.evaluatorRunner})`);
            this.info(`  ${report.summary}`);
            for (const f of report.findings || []) {
                const loc = f.filePath ? ` (${f.filePath}${f.line ? `:${f.line}` : ""})` : "";
                this.warn(`  - [${String(f.severity || "").toUpperCase()}]${loc} ${f.title}: ${f.suggestion}`);
            }
            return report;
        }
        if (sub === "handoff") {
            const rawTask = positionals[0] || (typeof flags.task === "string" ? flags.task : "");
            if (!rawTask) {
                throw new Error("Usage: ospec work handoff <taskCodeOrId> [--out <file.md>] [--json]");
            }
            const taskId = await resolveTaskCodeOrId(rawTask);
            const res = await client.getTaskHandoff(projectId, taskId);
            if (typeof flags.out === "string" && flags.out.trim()) {
                const outAbs = path.resolve(targetDir, flags.out.trim());
                fs.mkdirSync(path.dirname(outAbs), { recursive: true });
                fs.writeFileSync(outAbs, res.markdown, "utf8");
                this.success(`已导出跨端接力单 (@-handoff): ${outAbs}`);
            }
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return res;
            }
            console.log(res.markdown);
            return res;
        }
        if (sub === "radar" || sub === "collisions") {
            const res = await client.getCollisionRadar(projectId);
            if (asJson) {
                console.log(JSON.stringify(res, null, 2));
                return res;
            }
            if (!res.collisions || res.collisions.length === 0) {
                this.success(`并发改文件冲突雷达：安全（当前 ${res.activeTaskCount} 项进行中任务无重叠修改文件）`);
                return res;
            }
            this.warn(`⚠ 并发改文件冲突雷达：检测到 ${res.collisionCount} 个重叠修改文件：`);
            for (const col of res.collisions) {
                const who = (col.participants || [])
                    .map((p) => `[${p.taskCode}] ${p.actorName || p.clientType || "未署名"}`)
                    .join("  <->  ");
                this.warn(`  - ${col.filePath} (${col.severity}): ${who}`);
            }
            return res;
        }
        throw new Error(`Unknown workbench task action: ${sub || "(empty)"}`);
    }
    async handleSpec(args) {
        const firstIsSub = args[0] === "parse" || args[0] === "apply";
        const mode = args[0] === "parse" ? "parse" : "apply";
        const { positionals, flags } = parseFlags(firstIsSub ? args.slice(1) : args);
        const asJson = Boolean(flags.json);
        const isPreview = mode === "parse" || Boolean(flags.preview) || Boolean(flags["dry-run"]);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        const fileArg = positionals[0] ||
            (typeof flags.file === "string" ? flags.file : "") ||
            (typeof flags["spec-file"] === "string" ? flags["spec-file"] : "");
        const markdown = fileArg
            ? fs.readFileSync(path.resolve(targetDir, fileArg), "utf8")
            : typeof flags.markdown === "string"
                ? flags.markdown
                : "";
        if (!markdown.trim()) {
            throw new Error("ospec plan spec requires <spec.md> (or --file <spec.md>), e.g.: ospec plan spec docs/spec.md [--preview]");
        }
        const reqPayload = {
            markdown,
            defaultStageId: typeof flags.stage === "string" ? flags.stage : null,
            autoChainSequentialL1: Boolean(flags["auto-chain"]),
            assignDefaultActors: Boolean(flags["assign-defaults"]),
        };
        if (isPreview) {
            const parsed = await client.parseSpec(projectId, reqPayload);
            if (asJson) {
                console.log(JSON.stringify(parsed, null, 2));
                return parsed;
            }
            this.info(`Spec 拆单预览：识别 ${parsed.stages.length} 个阶段、${parsed.tasks.length} 条任务（${parsed.dependencyCount} 条 DAG 依赖，${parsed.waveCount} 个并发波次，关键路径 ${parsed.criticalPathDays}d）`);
            for (const t of parsed.tasks) {
                const indent = "  ".repeat(Math.max(0, t.level - 1));
                const gateTag = t.isHumanGate ? " [手动门禁]" : "";
                this.info(`  ${indent}#${t.indexNumber} [Wave ${t.waveIndex} · L${t.level} · ${t.priority} · ${t.estimatedDays}d] ${t.title}${gateTag}`);
            }
            return parsed;
        }
        const applied = await client.applySpec(projectId, reqPayload);
        if (asJson) {
            console.log(JSON.stringify(applied, null, 2));
            return applied;
        }
        this.success(`已编译 Spec 并落盘：新建阶段 ${applied.createdStagesCount} 个、任务 ${applied.createdTasksCount} 条、DAG 依赖 ${applied.createdDependenciesCount} 条、手动门禁 ${applied.createdGatesCount} 个`);
        for (const t of applied.tasks || []) {
            const indent = "  ".repeat(Math.max(0, (t.level || 1) - 1));
            const gateTag = t.isHumanGate ? " [手动门禁]" : "";
            this.info(`  ${indent}- [L${t.level}·${t.priority}] ${t.code} (${t.id}) ${t.title}${gateTag}`);
        }
        return applied;
    }
    async handleWaves(args) {
        const { flags } = parseFlags(args);
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        const plan = await client.getWaves(projectId);
        if (asJson) {
            console.log(JSON.stringify(plan, null, 2));
            return plan;
        }
        this.info(`Ospec 拓扑并发波次：共 ${plan.waves.length} 波 · 总工期 ${plan.totalEstimatedDays}d · 关键路径 ${plan.criticalPathDays}d (${plan.parallelismRatio}x 并发加速) · 当前可派发 ${plan.readyToDispatchCount} 项`);
        if (plan.criticalPathCodes && plan.criticalPathCodes.length > 0) {
            this.info(`  关键路径 (CPM): ${plan.criticalPathCodes.join(" -> ")}`);
        }
        for (const w of plan.waves) {
            this.info(`\n  Wave ${w.waveIndex} (波次耗时 ${w.estimatedWaveDays}d · 就绪 ${w.readyCount} / 运行中 ${w.runningCount} / 已完成 ${w.doneCount}):`);
            for (const t of w.tasks) {
                const cp = t.onCriticalPath ? " ★CPM" : "";
                const gate = t.isHumanGate ? " [手动门禁]" : "";
                this.info(`    - [${t.readiness}] ${t.code} (L${t.level}·${t.priority}·${t.estimatedDays}d) ${t.title}${gate}${cp}`);
            }
        }
        return plan;
    }
    async handleKb(args) {
        const sub = args[0];
        const { flags } = parseFlags(args.slice(1));
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        if (sub === "locate") {
            const feature = typeof flags.feature === "string" ? flags.feature : undefined;
            const file = typeof flags.file === "string" ? flags.file : undefined;
            const q = typeof flags.q === "string" ? flags.q : undefined;
            // 1. Local .ospec feature index (zero-latency)
            const localHits = [];
            try {
                if (q || feature || file) {
                    const { locateLocalKbSlices } = require("../workbench/kb-engine");
                    const located = locateLocalKbSlices("local", targetDir, { q, feature, file, limit: 10 });
                    for (const hit of located.matchedSlices || []) {
                        localHits.push({
                            source: "local",
                            path: hit.path,
                            heading: hit.heading,
                            slug: hit.slug,
                            lineStart: hit.lineStart,
                            lineEnd: hit.lineEnd,
                        });
                    }
                }
            }
            catch {
                // Local repo may not have an index yet; continue smoothly to Workbench
            }
            // 2. Remote Workbench shared KB (if bound)
            let remoteHits = [];
            let remoteError = null;
            const auth = resolveWorkbenchAuth(targetDir, {
                workbenchUrl: typeof flags.url === "string" ? flags.url : undefined,
                token: typeof flags.token === "string" ? flags.token : undefined,
            });
            if (auth.workbenchUrl) {
                try {
                    const client = new WorkbenchClient(auth.workbenchUrl, auth.token);
                    const remote = await client.locateKnowledge({
                        projectId: auth.projectId || undefined,
                        q,
                        feature,
                        file,
                        limit: 10,
                    });
                    remoteHits = (remote.sections || []).map((s) => ({
                        source: s.projectId ? "workbench:project" : "workbench:global",
                        docId: s.docId,
                        docTitle: s.docTitle,
                        heading: s.heading,
                        slug: s.slug,
                        lineStart: s.lineStart,
                        lineEnd: s.lineEnd,
                        uri: s.uri,
                        snippet: s.contentMd ? String(s.contentMd).slice(0, 200) : "",
                    }));
                }
                catch (err) {
                    remoteError = err instanceof Error ? err.message : String(err);
                }
            }
            const merged = {
                query: { q: q || null, feature: feature || null, file: file || null },
                localHits,
                remoteHits,
                total: localHits.length + remoteHits.length,
                remoteError,
            };
            if (asJson) {
                console.log(JSON.stringify(merged, null, 2));
                return;
            }
            this.info(`混合知识库命中 ${merged.total} 条（本地 ${localHits.length} + 工作台 ${remoteHits.length}）:`);
            for (const h of localHits) {
                this.info(`  [local] ${h.path}#${h.heading} (L${h.lineStart}-L${h.lineEnd})`);
            }
            for (const h of remoteHits) {
                this.info(`  [${h.source}] ${h.docTitle || h.docId}#${h.heading} (${h.uri || ""})`);
            }
            if (remoteError) {
                this.warn(`  [workbench offline/skipped] ${remoteError}`);
            }
            return;
        }
        if (sub === "propose") {
            const { client, projectId } = this.requireBoundContext(targetDir, flags);
            const title = typeof flags.title === "string" ? flags.title.trim() : "";
            const category = typeof flags.category === "string" ? flags.category.trim() : "经验沉淀";
            const contentFile = typeof flags["content-file"] === "string"
                ? flags["content-file"]
                : typeof flags.file === "string"
                    ? flags.file
                    : "";
            const contentMd = contentFile
                ? fs.readFileSync(path.resolve(contentFile), "utf8")
                : typeof flags.content === "string"
                    ? flags.content
                    : "";
            if (!title || !contentMd.trim()) {
                throw new Error('kb propose requires --title "..." and --content-file <md> (or --content "...")');
            }
            const scope = flags.scope === "global" ? "global" : "project";
            const created = await client.proposeKnowledge({
                scope,
                projectId: scope === "project" ? projectId : null,
                title,
                category,
                contentMd,
            });
            if (asJson) {
                console.log(JSON.stringify(created, null, 2));
                return;
            }
            this.success(`已提交知识提案「${created.title}」(${created.id}, status=${created.status})`);
            return;
        }
        throw new Error(`Unknown workbench kb action: ${sub || "(empty)"}`);
    }
    async handleQuickChange(args) {
        const { positionals, flags } = parseFlags(args);
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        const title = (typeof flags.title === "string" && flags.title.trim()) || positionals[0] || "";
        if (!title) {
            throw new Error('ospec plan change requires --title "..." (or <title>) [--affects a.ts,b.ts]');
        }
        const res = await client.createQuickChange(projectId, {
            title,
            stageId: typeof flags.stage === "string" ? flags.stage : undefined,
            priority: typeof flags.priority === "string" ? flags.priority : undefined,
            summary: typeof flags.summary === "string" ? flags.summary : undefined,
            affects: parseCsvList(flags.affects || flags.files),
            verificationCommands: parseCsvList(flags.verify),
            requireManualReviewGate: Boolean(flags["manual-gate"]),
        });
        let effectiveProposalPath = res.proposalPath;
        if (!effectiveProposalPath && res.proposalMarkdown && res.slug && fs.existsSync(targetDir)) {
            const localRel = `.ospec/changes/${res.slug}/proposal.md`;
            const localAbs = path.join(targetDir, ...localRel.split("/"));
            try {
                fs.mkdirSync(path.dirname(localAbs), { recursive: true });
                fs.writeFileSync(localAbs, res.proposalMarkdown, "utf8");
                effectiveProposalPath = localRel;
            }
            catch { /* ignore */ }
        }
        if (asJson) {
            console.log(JSON.stringify({ ...res, proposalPath: effectiveProposalPath }, null, 2));
            return res;
        }
        this.success(`已创建轻量 Change「${res.task.code}」${effectiveProposalPath ? `（提案文件: ${effectiveProposalPath}）` : ""}`);
        if (res.docsObligations && res.docsObligations.length > 0) {
            this.warn(`  自动挂载 ${res.docsObligations.length} 项文档同步义务:`);
            for (const ob of res.docsObligations) {
                this.info(`    - ${ob.docPath}#L${ob.lineStart}-${ob.lineEnd} (${ob.heading})`);
            }
        }
        return res;
    }
    async handleArchiveRecord(args) {
        const { flags } = parseFlags(args);
        const asJson = Boolean(flags.json);
        const targetDir = path.resolve(typeof flags.path === "string" ? expandTildePath(flags.path) : process.cwd());
        const { client, projectId } = this.requireBoundContext(targetDir, flags);
        const track = flags.track === "change" ? "change" : "goal";
        const res = await client.archiveWorkflowRecord(projectId, {
            track,
            title: typeof flags.title === "string" ? flags.title : undefined,
            stageId: typeof flags.stage === "string" ? flags.stage : undefined,
            taskId: typeof flags.task === "string" ? flags.task : undefined,
            summary: typeof flags.summary === "string" ? flags.summary : undefined,
            decisions: parseCsvList(flags.decisions),
        });
        let localRebuilt = Boolean(res.indexRebuilt);
        if (res.recordPath && res.recordMarkdown && fs.existsSync(targetDir)) {
            const localAbs = path.join(targetDir, ...String(res.recordPath).split("/"));
            try {
                if (!fs.existsSync(localAbs)) {
                    fs.mkdirSync(path.dirname(localAbs), { recursive: true });
                    fs.writeFileSync(localAbs, res.recordMarkdown, "utf8");
                }
                if (!localRebuilt) {
                    const { rebuildLocalLivingIndex } = require("../workbench/kb-engine");
                    const auth = resolveWorkbenchAuth(targetDir);
                    rebuildLocalLivingIndex(auth.projectId || projectId || "local", auth.projectConfig?.projectName || path.basename(targetDir), targetDir);
                    localRebuilt = true;
                }
            }
            catch { /* ignore */ }
        }
        const finalOut = { ...res, indexRebuilt: localRebuilt };
        if (asJson) {
            console.log(JSON.stringify(finalOut, null, 2));
            return finalOut;
        }
        this.success(`已确认归档 ${res.archivedTaskCount} 项任务至 L3 记录库: ${res.recordPath}${localRebuilt ? "（已自动刷新 L1 活目录索引）" : ""}`);
        return finalOut;
    }
}
exports.WorkbenchCommand = WorkbenchCommand;
