"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KbCommand = void 0;

const fs = require("fs");
const path = require("path");
const { BaseCommand } = require("./BaseCommand");
const { WorkbenchCommand } = require("./WorkbenchCommand");
const { getKbHelpText } = require("../utils/subcommandHelp");

const INTERNAL_IGNORE_FILES = new Set(["SKILL.md"]);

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
    if (clean.startsWith(".ospec/")) {
        const fileName = clean.endsWith(".md") ? clean : `${clean}.md`;
        return path.join(projectDir, ...fileName.split("/"));
    }
    const slug = clean.endsWith(".md") ? clean : `${clean}.md`;
    return path.join(projectDir, ".ospec", slug);
}

function listLocalLivingDocs(projectDir) {
    const ospecDir = path.join(projectDir, ".ospec");
    if (!fs.existsSync(ospecDir)) return [];
    const results = [];
    for (const entry of fs.readdirSync(ospecDir, { withFileTypes: true })) {
        if (!entry.isFile() || !/\.md$/i.test(entry.name)) continue;
        if (INTERNAL_IGNORE_FILES.has(entry.name)) continue;
        const abs = path.join(ospecDir, entry.name);
        const st = fs.statSync(abs);
        const raw = fs.readFileSync(abs, "utf8");
        const heading = raw.match(/^#\s+(.+)$/m)?.[1]?.trim() || entry.name.replace(/\.md$/i, "");
        results.push({
            name: entry.name.replace(/\.md$/i, ""),
            path: `.ospec/${entry.name}`,
            title: heading,
            sizeBytes: st.size,
            updatedAt: st.mtime.toISOString(),
        });
    }
    return results.sort((a, b) => a.name.localeCompare(b.name));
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
                const docs = listLocalLivingDocs(projectDir);
                if (flags.json) {
                    console.log(JSON.stringify({ projectDir, docs }, null, 2));
                    return;
                }
                console.log("\nOSpec 3.0 Living Project Knowledge (.ospec/*.md)");
                console.log("================================================");
                if (docs.length === 0) {
                    console.log("  (empty) Run `ospec kb write rules --content \"...\"` to create on demand.");
                } else {
                    for (const doc of docs) {
                        console.log(`  - ${doc.path.padEnd(26)} ${doc.title} (${doc.sizeBytes} B)`);
                    }
                }
                console.log("");
                return;
            }
            case "read": {
                const target = positionals[0];
                if (!target) throw new Error("Usage: ospec kb read <rules|architecture|api|decisions|slug>");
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
                if (!target) throw new Error("Usage: ospec kb write <name> (--content \"...\" | --file <md>)");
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
            case "search":
            case "locate": {
                const wbCmd = new WorkbenchCommand();
                return wbCmd.execute("kb", "locate", ...rest);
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
