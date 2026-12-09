"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KbCommand = void 0;

const fs = require("fs");
const path = require("path");
const { BaseCommand } = require("./BaseCommand");
const { WorkbenchCommand } = require("./WorkbenchCommand");
const { getKbHelpText } = require("../utils/subcommandHelp");
const { resolveWorkbenchAuth } = require("../workbench/config");
const { WorkbenchClient } = require("../workbench/client");
const {
    auditLocalKbCoverage,
    locateLocalKbSlices,
    rebuildLocalLivingIndex,
    scanLocalFourLayerKb,
} = require("../workbench/kb-engine");

function parseArgs(args) {
    const flags = {};
    const positionals = [];
    for (let i = 0; i < args.length; i += 1) {
        const arg = args[i];
        if (!arg.startsWith("--")) {
            positionals.push(arg);
            continue;
        }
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
        } else {
            flags[key] = true;
        }
    }
    return { flags, positionals };
}

function resolveDocPath(projectDir, nameOrPath) {
    const clean = String(nameOrPath || "").trim().replace(/\\/g, "/");
    if (!clean || clean.includes("..")) {
        throw new Error(`Invalid knowledge document name: ${nameOrPath}`);
    }
    if (
        clean.startsWith(".ospec/") ||
        clean.startsWith("docs/") ||
        clean.startsWith("for-ai/") ||
        clean.startsWith("changes/")
    ) {
        const fileName = clean.endsWith(".md") ? clean : `${clean}.md`;
        return path.join(projectDir, ...fileName.split("/"));
    }
    const slug = clean.endsWith(".md") ? clean : `${clean}.md`;
    return path.join(projectDir, ".ospec", slug);
}

class KbCommand extends BaseCommand {
    async execute(action = "list", ...rest) {
        if (!action || action === "help" || action === "--help" || action === "-h" || rest.includes("--help") || rest.includes("-h")) {
            console.log(getKbHelpText());
            return;
        }
        const { flags, positionals } = parseArgs(rest);
        const projectDir = path.resolve(String(flags.path || process.cwd()));

        switch (action) {
            case "list": {
                const scanned = scanLocalFourLayerKb("local", projectDir);
                if (flags.json) {
                    console.log(JSON.stringify(scanned, null, 2));
                    return scanned;
                }
                const s = scanned.summary;
                console.log(`\nOspec 四层渐进式项目知识库（共 ${s.totalDocs} 篇 · ~${s.totalEstimatedTokens} tok）`);
                console.log(`  L0 必读: ${s.l0AlwaysCount} 篇 (~${s.alwaysReadTokens} tok) | L1 活目录: ${s.hasFeatureCatalog ? "就绪" : "待构建"} | L2 按需: ${s.l2DomainCount} 篇 | L3 归档: ${s.l3ArchiveCount} 篇`);
                console.log("=======================================================================");
                for (const doc of scanned.entries) {
                    const tag = `[${doc.layer.replace("_", "·")}]`.padEnd(13);
                    console.log(`  ${tag} ${doc.path.padEnd(36)} ${doc.title} (~${doc.estimatedTokens || 0}t)`);
                }
                console.log("");
                return scanned;
            }
            case "index":
            case "reindex": {
                const auth = resolveWorkbenchAuth(projectDir);
                const projName = (auth.projectConfig && auth.projectConfig.projectName) || path.basename(projectDir);
                const built = rebuildLocalLivingIndex(auth.projectId || "local", projName, projectDir);
                let cloudSynced = 0;
                if (auth.workbenchUrl && auth.projectId) {
                    try {
                        const client = new WorkbenchClient(auth.workbenchUrl, auth.token);
                        const remote = await client.request(
                            "POST",
                            `/api/projects/${encodeURIComponent(auth.projectId)}/knowledge-reindex`,
                            {},
                        );
                        cloudSynced = remote.syncedToWorkbenchDb || 0;
                    } catch {
                        // local index already written cleanly
                    }
                }
                const out = { ...built, cloudSynced };
                if (flags.json) {
                    console.log(JSON.stringify(out, null, 2));
                    return out;
                }
                this.success(
                    `已生成 L1 活目录 (${built.catalogPath}, ${built.catalogRows} 行) 与倒排索引 (${built.indexPath}, ${built.indexedDocs} 篇 / ${built.indexedSections} 章节)${cloudSynced ? `，已同步 ${cloudSynced} 篇至工作台检索库` : ""}`,
                );
                return out;
            }
            case "audit":
            case "coverage": {
                const audit = auditLocalKbCoverage("local", projectDir);
                if (flags.json) {
                    console.log(JSON.stringify(audit, null, 2));
                    return audit;
                }
                console.log(`\nOspec 代码模块文档覆盖率审计：${audit.coveragePercent}% (${audit.coveredCodeAreas}/${audit.totalCodeAreas} 模块区已覆盖)`);
                for (const a of audit.areas) {
                    console.log(`  ${a.covered ? "✓" : "⚠"} ${a.area.padEnd(20)} ${a.covered ? `已绑定: ${a.boundDocs.join(", ")}` : `未覆盖 -> 建议新建 ${a.suggestedDocPath}`}`);
                }
                for (const iss of audit.healthIssues) {
                    console.log(`  [${iss.severity.toUpperCase()}] ${iss.path}: ${iss.detail}`);
                }
                return audit;
            }
            case "search":
            case "locate": {
                const localRes = locateLocalKbSlices("local", projectDir, {
                    file: typeof flags.file === "string" ? flags.file : typeof flags.affects === "string" ? flags.affects : undefined,
                    feature: typeof flags.feature === "string" ? flags.feature : undefined,
                    q: typeof flags.q === "string" ? flags.q : positionals[0],
                    includeArchives: Boolean(flags["include-archives"]),
                    limit: flags.limit ? Number(flags.limit) : 5,
                });
                if (flags.json) {
                    console.log(JSON.stringify(localRes, null, 2));
                    return localRes;
                }
                const tb = localRes.tokenBudget;
                this.info(
                    `Ospec 按需索取：全库 ${tb.totalRepoTokens} tok -> 仅注入 ${tb.injectedTokens} tok（节省 ${tb.savedPercent}%）`,
                );
                for (const d of localRes.alwaysReadDocs) {
                    this.info(`  [L0 必读] ${d.path} (${d.lineCount} 行, ~${d.estimatedTokens}t)`);
                }
                for (const sl of localRes.matchedSlices) {
                    this.info(`  [L2 命中 · ${sl.matchedRule}] ${sl.uri} — ${sl.heading} (~${sl.estimatedTokens}t)`);
                }
                for (const ob of localRes.obligations) {
                    this.warn(`  [文档义务] ${ob.hint}`);
                }
                return localRes;
            }
            case "read": {
                const target = positionals[0];
                if (!target) throw new Error("Usage: ospec kb read <rules|architecture|api|decisions|path>");
                const abs = resolveDocPath(projectDir, target);
                if (!fs.existsSync(abs)) {
                    throw new Error(`Knowledge doc not found: ${abs}`);
                }
                const content = fs.readFileSync(abs, "utf8");
                if (flags.json) {
                    console.log(JSON.stringify({ path: path.relative(projectDir, abs).replace(/\\/g, "/"), content }, null, 2));
                    return;
                }
                console.log(content);
                return;
            }
            case "write": {
                const target = positionals[0];
                if (!target) throw new Error("Usage: ospec kb write <name-or-path> (--content \"...\" | --file <md>)");
                let content = "";
                if (flags.file) {
                    content = fs.readFileSync(path.resolve(String(flags.file)), "utf8");
                } else if (typeof flags.content === "string") {
                    content = flags.content.replace(/\\n/g, "\n");
                } else {
                    throw new Error("Provide --content \"...\" or --file <path.md>");
                }
                const abs = resolveDocPath(projectDir, target);
                fs.mkdirSync(path.dirname(abs), { recursive: true });
                fs.writeFileSync(abs, content, "utf8");
                const rel = path.relative(projectDir, abs).replace(/\\/g, "/");
                if (flags.json) {
                    console.log(JSON.stringify({ written: true, path: rel, sizeBytes: Buffer.byteLength(content, "utf8") }, null, 2));
                    return;
                }
                this.success(`Updated project knowledge doc: ${rel}`);
                return;
            }
            case "promote": {
                const wbCmd = new WorkbenchCommand();
                const target = positionals[0];
                const forwardArgs = [...rest];
                if (target && !flags["content-file"]) {
                    const abs = resolveDocPath(projectDir, target);
                    forwardArgs.push("--content-file", abs);
                }
                return wbCmd.execute("kb", "propose", ...forwardArgs);
            }
            default:
                this.error(`Unknown kb action: ${action}`);
                console.log(getKbHelpText());
                process.exitCode = 1;
        }
    }
}

exports.KbCommand = KbCommand;
