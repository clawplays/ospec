const __ospecModuleTag = {};
void __ospecModuleTag;
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCredentialsPath = getCredentialsPath;
exports.getServerStatePath = getServerStatePath;
exports.getProjectWorkbenchConfigPath = getProjectWorkbenchConfigPath;
exports.getLegacyProjectConfigPath = getLegacyProjectConfigPath;
exports.normalizeWorkbenchUrl = normalizeWorkbenchUrl;
exports.readCredentialsStore = readCredentialsStore;
exports.saveWorkbenchCredential = saveWorkbenchCredential;
exports.resolveWorkbenchAuth = resolveWorkbenchAuth;
exports.readProjectWorkbenchConfig = readProjectWorkbenchConfig;
exports.writeProjectWorkbenchConfig = writeProjectWorkbenchConfig;
exports.detectGitRemoteUrl = detectGitRemoteUrl;
exports.detectGitBranch = detectGitBranch;
exports.expandTildePath = expandTildePath;
exports.getProjectPathsRegistryPath = getProjectPathsRegistryPath;
exports.readLocalProjectPathsRegistry = readLocalProjectPathsRegistry;
exports.registerLocalProjectPath = registerLocalProjectPath;
exports.lookupLocalProjectPath = lookupLocalProjectPath;
exports.checkNodeSqliteSupport = checkNodeSqliteSupport;
exports.assertNodeSqliteSupported = assertNodeSqliteSupported;
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
function expandTildePath(rawPath) {
    const trimmed = String(rawPath || "").trim();
    if (!trimmed)
        return trimmed;
    if (trimmed === "~")
        return os.homedir();
    if (trimmed.startsWith("~/") || trimmed.startsWith("~\\")) {
        return path.join(os.homedir(), trimmed.slice(2));
    }
    return trimmed;
}
function getCredentialsDir() {
    const custom = String(process.env.OSPEC_HOME || "").trim();
    if (custom) {
        return path.resolve(expandTildePath(custom));
    }
    return path.join(os.homedir(), ".ospec");
}
function getProjectPathsRegistryPath() {
    return path.join(getCredentialsDir(), "project-paths.json");
}
function readLocalProjectPathsRegistry() {
    const regPath = getProjectPathsRegistryPath();
    if (!fs.existsSync(regPath))
        return {};
    try {
        const parsed = JSON.parse(fs.readFileSync(regPath, "utf8"));
        if (parsed && typeof parsed === "object" && parsed.projects && typeof parsed.projects === "object") {
            return parsed.projects;
        }
        return {};
    }
    catch {
        return {};
    }
}
function registerLocalProjectPath(projectId, localPath) {
    const pid = String(projectId || "").trim();
    const lp = String(localPath || "").trim();
    if (!pid || pid === "*" || !lp)
        return;
    try {
        const resolved = path.resolve(expandTildePath(lp));
        const projects = readLocalProjectPathsRegistry();
        projects[pid] = resolved;
        const regPath = getProjectPathsRegistryPath();
        fs.mkdirSync(path.dirname(regPath), { recursive: true });
        fs.writeFileSync(regPath, JSON.stringify({ version: "1.0", updatedAt: new Date().toISOString(), projects }, null, 2) + "\n", "utf8");
    }
    catch {
        // best-effort local path cache
    }
}
function lookupLocalProjectPath(projectId) {
    const pid = String(projectId || "").trim();
    if (!pid || pid === "*")
        return null;
    const projects = readLocalProjectPathsRegistry();
    const candidate = projects[pid];
    return typeof candidate === "string" && candidate.trim() ? candidate.trim() : null;
}
function getCredentialsPath() {
    return path.join(getCredentialsDir(), "credentials.json");
}
function getServerStatePath() {
    return path.join(getCredentialsDir(), "workbench-server.json");
}
function getProjectWorkbenchConfigPath(projectDir) {
    return path.join(path.resolve(expandTildePath(projectDir || process.cwd())), ".ospec", "project.json");
}
function getLegacyProjectConfigPath(projectDir) {
    return path.join(path.resolve(expandTildePath(projectDir || process.cwd())), ".ospec", "config.json");
}
function normalizeWorkbenchUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) {
        return "";
    }
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error(`Unsupported workbench protocol: ${parsed.protocol}`);
    }
    return `${parsed.protocol}//${parsed.host}${parsed.pathname.replace(/\/+$/, "")}`;
}
function readCredentialsStore() {
    const credPath = getCredentialsPath();
    if (!fs.existsSync(credPath)) {
        return { version: "1.0", defaultWorkbenchUrl: null, entries: {} };
    }
    try {
        const raw = fs.readFileSync(credPath, "utf8");
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
            return { version: "1.0", defaultWorkbenchUrl: null, entries: {} };
        }
        return {
            version: "1.0",
            defaultWorkbenchUrl: typeof parsed.defaultWorkbenchUrl === "string" ? parsed.defaultWorkbenchUrl : null,
            entries: parsed.entries && typeof parsed.entries === "object" ? parsed.entries : {},
        };
    }
    catch {
        return { version: "1.0", defaultWorkbenchUrl: null, entries: {} };
    }
}
function saveWorkbenchCredential(workbenchUrl, token) {
    const normalized = normalizeWorkbenchUrl(workbenchUrl);
    if (!normalized) {
        throw new Error("Workbench URL is required");
    }
    const store = readCredentialsStore();
    store.defaultWorkbenchUrl = normalized;
    const prev = store.entries[normalized] || {};
    store.entries[normalized] = {
        ...prev,
        token: token !== undefined ? (token || null) : (prev.token || null),
        updatedAt: new Date().toISOString(),
    };
    const dir = getCredentialsDir();
    fs.mkdirSync(dir, { recursive: true });
    const credPath = getCredentialsPath();
    fs.writeFileSync(credPath, JSON.stringify(store, null, 2) + "\n", {
        encoding: "utf8",
        mode: 0o600,
    });
    return { credPath, workbenchUrl: normalized };
}
function readProjectWorkbenchConfig(projectDir) {
    const primaryPath = getProjectWorkbenchConfigPath(projectDir);
    const legacyPath = getLegacyProjectConfigPath(projectDir);
    const cfgPath = fs.existsSync(primaryPath) ? primaryPath : fs.existsSync(legacyPath) ? legacyPath : null;
    if (!cfgPath) {
        return null;
    }
    try {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
        if (!parsed || typeof parsed !== "object") {
            return null;
        }
        return parsed;
    }
    catch {
        return null;
    }
}
/**
 * Write ONLY non-secret project binding metadata to `<repo>/.ospec/project.json`.
 * Never stores PAT or credentials inside the repository.
 */
function writeProjectWorkbenchConfig(projectDir, ospecConfig) {
    const cfgPath = getProjectWorkbenchConfigPath(projectDir);
    fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
    const existing = readProjectWorkbenchConfig(projectDir) || {};
    const resolvedDir = path.resolve(expandTildePath(projectDir || process.cwd()));
    const safeConfig = {
        ...existing,
        ospecVersion: "3.0",
        protocolVersion: ospecConfig.protocolVersion || "1.0.0",
        workbenchUrl: ospecConfig.workbenchUrl ? normalizeWorkbenchUrl(ospecConfig.workbenchUrl) : (existing.workbenchUrl || null),
        projectId: ospecConfig.projectId || existing.projectId || null,
        projectCode: ospecConfig.projectCode || existing.projectCode || null,
        projectName: ospecConfig.projectName || existing.projectName || path.basename(resolvedDir),
        industry: ospecConfig.industry || existing.industry || "saas",
        localPath: ospecConfig.localPath ? path.resolve(expandTildePath(ospecConfig.localPath)) : resolvedDir,
        gitRemoteUrl: ospecConfig.gitRemoteUrl !== undefined ? ospecConfig.gitRemoteUrl : (existing.gitRemoteUrl || null),
        boundAt: new Date().toISOString(),
    };
    fs.writeFileSync(cfgPath, JSON.stringify(safeConfig, null, 2) + "\n", "utf8");
    if (safeConfig.projectId && safeConfig.localPath) {
        registerLocalProjectPath(safeConfig.projectId, safeConfig.localPath);
    }
    return { cfgPath, config: safeConfig };
}
function resolveWorkbenchAuth(projectDir, overrides = {}) {
    const projectConfig = readProjectWorkbenchConfig(projectDir);
    const store = readCredentialsStore();
    const rawUrl = overrides.workbenchUrl ||
        process.env.OSPEC_WORKBENCH_URL ||
        (projectConfig && projectConfig.workbenchUrl) ||
        store.defaultWorkbenchUrl ||
        "";
    const workbenchUrl = rawUrl ? normalizeWorkbenchUrl(rawUrl) : "";
    const storedEntry = workbenchUrl ? store.entries[workbenchUrl] : null;
    const token = overrides.token ||
        process.env.OSPEC_WORKBENCH_TOKEN ||
        (storedEntry && storedEntry.token) ||
        null;
    return {
        workbenchUrl,
        token,
        projectConfig,
        projectId: overrides.projectId || (projectConfig && projectConfig.projectId) || null,
    };
}
function detectGitRemoteUrl(projectDir) {
    try {
        const out = execFileSync("git", ["config", "--get", "remote.origin.url"], {
            cwd: path.resolve(projectDir || process.cwd()),
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout: 3000,
            windowsHide: true,
        }).trim();
        return out || null;
    }
    catch {
        return null;
    }
}
function detectGitBranch(projectDir) {
    try {
        const out = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
            cwd: path.resolve(projectDir || process.cwd()),
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout: 3000,
            windowsHide: true,
        }).trim();
        return out && out !== "HEAD" ? out : "main";
    }
    catch {
        return "main";
    }
}
function checkNodeSqliteSupport() {
    const raw = String(process.versions && process.versions.node ? process.versions.node : "0.0.0");
    const [majStr, minStr] = raw.split(".");
    const major = Number(majStr || 0);
    const minor = Number(minStr || 0);
    const versionOk = major > 22 || (major === 22 && minor >= 5);
    if (!versionOk) {
        return { supported: false, nodeVersion: process.version, reason: "requires Node.js >= 22.5.0 for built-in node:sqlite" };
    }
    const nodeModule = require("module");
    const hasBuiltin = typeof nodeModule.isBuiltin === "function"
        ? nodeModule.isBuiltin("node:sqlite")
        : Array.isArray(nodeModule.builtinModules) &&
            (nodeModule.builtinModules.includes("node:sqlite") || nodeModule.builtinModules.includes("sqlite"));
    if (!hasBuiltin) {
        return { supported: false, nodeVersion: process.version, reason: "built-in node:sqlite module is unavailable in this Node.js build" };
    }
    return { supported: true, nodeVersion: process.version, reason: null };
}
function assertNodeSqliteSupported(featureLabel = "Ospec Workbench Server") {
    const check = checkNodeSqliteSupport();
    if (!check.supported) {
        throw new Error(`${featureLabel} 需要 Node.js >= 22.5.0（依赖内置 node:sqlite），当前运行版本为 ${check.nodeVersion}。\n请升级本机 Node.js 至 v22.5+ / v24+，或连接已部署的团队工作台服务器（ospec connect <url>）。`);
    }
}
