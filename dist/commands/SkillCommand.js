"use strict";
const fs = require("fs");
const fsp = require("fs/promises");
const os = require("os");
const path = require("path");
const subcommandHelp_1 = require("../utils/subcommandHelp");
const BaseCommand_1 = require("./BaseCommand");
Object.defineProperty(exports, "__esModule", { value: true });
exports.SkillCommand = exports.MANAGED_SKILLS = exports.MANAGED_PROVIDERS = void 0;
exports.MANAGED_SKILLS = ["ospec", "ospec-workbench"];
exports.MANAGED_PROVIDERS = ["codex", "claude", "agy", "cursor"];
const LEGACY_REMOVED_SKILL_NAMES = ["ospec-stitch", "ospec-checkpoint"];
function quoteArg(arg) {
    const value = String(arg || "");
    return /\s/.test(value) ? `"${value}"` : value;
}
function formatCliCommand(...parts) {
    return parts.filter(Boolean).map(quoteArg).join(" ");
}
async function pathExists(targetPath) {
    try {
        await fsp.access(targetPath, fs.constants.F_OK);
        return true;
    }
    catch {
        return false;
    }
}
class SkillCommand extends BaseCommand_1.BaseCommand {
    async execute(action = "status", skillNameOrTargetDir, targetDir) {
        try {
            if ((0, subcommandHelp_1.isHelpAction)(action)) {
                this.info((0, subcommandHelp_1.getSkillHelpText)());
                return;
            }
            const isAllFlag = action === "install-all" ||
                action === "status-all" ||
                skillNameOrTargetDir === "--all" ||
                targetDir === "--all";
            if (isAllFlag) {
                const isStatusVerb = action === "status" || action === "status-all";
                const explicitSkill = skillNameOrTargetDir && skillNameOrTargetDir !== "--all"
                    ? [skillNameOrTargetDir]
                    : null;
                if (explicitSkill && !this.isKnownSkillName(explicitSkill[0])) {
                    throw new Error(`Unknown skill name: ${explicitSkill[0]}`);
                }
                const skillsToProcess = explicitSkill || exports.MANAGED_SKILLS;
                if (isStatusVerb) {
                    for (const p of exports.MANAGED_PROVIDERS) {
                        const statuses = [];
                        for (const sk of skillsToProcess) {
                            statuses.push(await this.getInstalledSkillStatus(p, sk, undefined));
                        }
                        const label = statuses[0]?.providerLabel || p;
                        console.log(`\n${label} Skills Status`);
                        console.log("=".repeat(`${label} Skills Status`.length));
                        for (const st of statuses) {
                            console.log(`  [${st.inSync ? "✓ in-sync" : "⚠ out-of-sync"}] ${st.skillName.padEnd(18)} -> ${st.targetDir}`);
                        }
                    }
                    console.log("");
                    return;
                }
                for (const p of exports.MANAGED_PROVIDERS) {
                    for (const sk of skillsToProcess) {
                        const result = await this.installSkill(p, sk, undefined);
                        this.success(`Installed ospec ${result.providerLabel} skill: ${result.skillName} -> ${result.targetDir}`);
                    }
                }
                await this.cleanupLegacyPluginSkills();
                return;
            }
            const { provider, verb } = this.resolveAction(action);
            if (verb === "author") {
                this.printAuthoringGuide(skillNameOrTargetDir);
                return;
            }
            if (verb === "check") {
                const result = await this.checkAuthoredSkill(skillNameOrTargetDir);
                this.printSkillCheck(result);
                return;
            }
            const selection = this.resolveSkillSelection(skillNameOrTargetDir, targetDir);
            switch (verb) {
                case "install": {
                    const result = await this.installSkill(provider, selection.skillName, selection.targetDir);
                    this.success(`Installed ospec ${result.providerLabel} skill: ${result.skillName}`);
                    this.info(`  target: ${result.targetDir}`);
                    break;
                }
                case "status": {
                    const result = await this.getInstalledSkillStatus(provider, selection.skillName, selection.targetDir);
                    console.log(`\n${result.providerLabel} Skill Status`);
                    console.log(`${"=".repeat(`${result.providerLabel} Skill Status`.length)}\n`);
                    console.log(`Skill: ${result.skillName}`);
                    console.log(`Target: ${result.targetDir}`);
                    console.log(`In sync: ${result.inSync ? "yes" : "no"}`);
                    for (const asset of result.assets) {
                        console.log(`  ${asset.relativePath}: ${asset.exists ? "present" : "missing"}`);
                    }
                    if (result.missingFiles.length > 0) {
                        console.log("\nMissing files:");
                        for (const item of result.missingFiles) {
                            console.log(`  - ${item}`);
                        }
                    }
                    if (result.driftedFiles.length > 0) {
                        console.log("\nOut-of-sync files:");
                        for (const item of result.driftedFiles) {
                            console.log(`  - ${item}`);
                        }
                    }
                    if (!result.inSync) {
                        console.log(`\nRecommendation: run "${formatCliCommand("ospec", "skill", this.getInstallAction(provider), result.skillName, selection.targetDir)}" to sync this skill.`);
                    }
                    console.log("");
                    break;
                }
            }
        }
        catch (error) {
            this.error(`Skill command failed: ${error}`);
            throw error;
        }
    }
    resolveAction(action) {
        switch (action) {
            case "install":
            case "install-codex":
                return { provider: "codex", verb: "install" };
            case "status":
            case "status-codex":
                return { provider: "codex", verb: "status" };
            case "install-claude":
                return { provider: "claude", verb: "install" };
            case "status-claude":
                return { provider: "claude", verb: "status" };
            case "install-agy":
                return { provider: "agy", verb: "install" };
            case "status-agy":
                return { provider: "agy", verb: "status" };
            case "install-cursor":
                return { provider: "cursor", verb: "install" };
            case "status-cursor":
                return { provider: "cursor", verb: "status" };
            case "author":
                return { provider: "codex", verb: "author" };
            case "check":
                return { provider: "codex", verb: "check" };
            default:
                throw new Error(`Unknown skill action: ${action}`);
        }
    }
    getInstallAction(provider) {
        if (provider === "claude")
            return "install-claude";
        if (provider === "agy")
            return "install-agy";
        if (provider === "cursor")
            return "install-cursor";
        return "install-codex";
    }
    printAuthoringGuide(targetDir) {
        const resolvedTarget = path.resolve(targetDir || process.cwd());
        console.log("\nOspec Skill Authoring");
        console.log("=====================\n");
        console.log(`Target: ${resolvedTarget}\n`);
        console.log("Authoring workflow:");
        console.log("  1. Create SKILL.md with frontmatter name and description.");
        console.log("  2. Define trigger conditions, read order, commands, and guardrails.");
        console.log("  3. Add skill.yaml and agents/openai.yaml when packaging for Codex / Cursor.");
        console.log("  4. Run ospec skill check <skill-dir> before installing or publishing.");
        console.log("  5. Run ospec skill install <skill-name> <target-dir> for managed Ospec skills.\n");
        console.log("Next command:");
        console.log(`  ${formatCliCommand("ospec", "skill", "check", resolvedTarget)}\n`);
    }
    async checkAuthoredSkill(targetDir) {
        const resolvedTarget = path.resolve(targetDir || process.cwd());
        const skillMdPath = path.join(resolvedTarget, "SKILL.md");
        const skillYamlPath = path.join(resolvedTarget, "skill.yaml");
        const openAiYamlPath = path.join(resolvedTarget, "agents", "openai.yaml");
        const checks = [];
        const add = (status, label, detail) => {
            checks.push({ status, label, detail });
        };
        if (!(await pathExists(skillMdPath))) {
            add("FAIL", "SKILL.md", "Missing SKILL.md.");
        }
        else {
            const skillMd = await fsp.readFile(skillMdPath, "utf8");
            add("PASS", "SKILL.md", "Found SKILL.md.");
            add(/^---\r?\n[\s\S]*?\r?\n---/.test(skillMd) ? "PASS" : "FAIL", "frontmatter", "SKILL.md should include YAML frontmatter.");
            add(/(^|\n)name:\s*\S+/.test(skillMd) ? "PASS" : "FAIL", "name", "Frontmatter should include name.");
            add(/(^|\n)description:\s*\S+/.test(skillMd) ? "PASS" : "FAIL", "description", "Frontmatter should include description.");
            add(/##\s+Commands|##\s+Workflow|##\s+Guardrails/i.test(skillMd) ? "PASS" : "WARN", "workflow guidance", "Skill should document workflow, commands, or guardrails.");
            const blockedTerms = [`super${"powers"}`, `ospec${"-src"}`];
            const blocked = blockedTerms.filter((term) => skillMd.toLowerCase().includes(term));
            add(blocked.length === 0 ? "PASS" : "FAIL", "publication labels", blocked.length === 0
                ? "No blocked external or local source labels found."
                : "Blocked external or local source labels were found.");
        }
        if (await pathExists(skillYamlPath)) {
            const skillYaml = await fsp.readFile(skillYamlPath, "utf8");
            add("PASS", "skill.yaml", "Found Codex skill metadata.");
            add(/default_prompt:\s*/.test(skillYaml) ? "PASS" : "WARN", "default prompt", "skill.yaml should include interface.default_prompt.");
        }
        else {
            add("WARN", "skill.yaml", "Missing skill.yaml; acceptable for non-Codex packages only.");
        }
        if (await pathExists(openAiYamlPath)) {
            add("PASS", "agents/openai.yaml", "Found OpenAI agent metadata.");
        }
        else {
            add("WARN", "agents/openai.yaml", "Missing agents/openai.yaml; acceptable for non-Codex packages only.");
        }
        return {
            targetDir: resolvedTarget,
            ok: checks.every((check) => check.status !== "FAIL"),
            checks,
        };
    }
    printSkillCheck(result) {
        console.log("\nOspec Skill Check");
        console.log("=================\n");
        console.log(`Target: ${result.targetDir}`);
        console.log(`Status: ${result.ok ? "PASS" : "FAIL"}\n`);
        for (const check of result.checks) {
            console.log(`${check.status}: ${check.label} - ${check.detail}`);
        }
        console.log("");
    }
    resolveSkillSelection(skillNameOrTargetDir, targetDir) {
        const first = String(skillNameOrTargetDir || "").trim();
        const second = String(targetDir || "").trim();
        if (second && !this.isKnownSkillName(first)) {
            throw new Error(`Unknown skill name: ${first}`);
        }
        if (first && this.isKnownSkillName(first)) {
            return {
                skillName: first,
                targetDir: second || undefined,
            };
        }
        if (first && !second && first.startsWith("ospec") && !first.includes("/") && !first.includes("\\")) {
            throw new Error(`Unknown skill name: ${first}. Managed Ospec 3.0 skills: ${exports.MANAGED_SKILLS.join(", ")}`);
        }
        return {
            skillName: "ospec-workbench",
            targetDir: first || undefined,
        };
    }
    isKnownSkillName(skillName) {
        return exports.MANAGED_SKILLS.includes(skillName);
    }
    getAvailableSkillNames() {
        return [...exports.MANAGED_SKILLS];
    }
    async installSkill(provider, skillName, targetDir) {
        const skillPackage = await this.buildSkillPackage(provider, skillName, targetDir);
        await this.syncSkillFiles(skillPackage.assets, skillPackage.targetDir);
        return this.getInstalledSkillStatus(provider, skillName, targetDir, skillPackage);
    }
    async getInstalledSkillStatus(provider, skillName, targetDir, prebuiltPackage) {
        const skillPackage = prebuiltPackage || (await this.buildSkillPackage(provider, skillName, targetDir));
        const assets = await Promise.all(skillPackage.assets.map(async (asset) => {
            const absolutePath = path.join(skillPackage.targetDir, asset.relativePath);
            const exists = await pathExists(absolutePath);
            const inSync = exists && (await fsp.readFile(absolutePath, "utf8")) === asset.content;
            return {
                relativePath: asset.relativePath,
                absolutePath,
                exists,
                inSync,
            };
        }));
        return {
            provider,
            providerLabel: provider === "claude"
                ? "Claude Code"
                : provider === "agy"
                    ? "Antigravity"
                    : provider === "cursor"
                        ? "Cursor"
                        : "Codex",
            skillName,
            targetDir: skillPackage.targetDir,
            assets,
            inSync: assets.every((asset) => asset.inSync),
            missingFiles: assets.filter((asset) => !asset.exists).map((asset) => asset.absolutePath),
            driftedFiles: assets.filter((asset) => asset.exists && !asset.inSync).map((asset) => asset.absolutePath),
        };
    }
    async buildSkillPackage(provider, skillName, targetDir) {
        const resolvedTargetDir = this.resolveTargetDir(provider, skillName, targetDir);
        const definition = await this.getSkillDefinition(skillName);
        return {
            name: definition.name,
            targetDir: resolvedTargetDir,
            assets: await this.buildPackageAssets(provider, definition),
        };
    }
    async getSkillDefinition(skillName) {
        if (skillName === "ospec") {
            return this.buildPrimarySkillDefinition();
        }
        if (skillName === "ospec-workbench") {
            return this.buildPackagedGlobalSkillDefinition("ospec-workbench");
        }
        throw new Error(`Unknown skill name: ${skillName}`);
    }
    async buildPackagedGlobalSkillDefinition(skillName) {
        const packageRoot = this.resolvePackageRoot();
        const sourceRoot = path.join(packageRoot, "assets", "global-skills", "codex", skillName);
        const sourceSkillMd = await fsp.readFile(path.join(sourceRoot, "SKILL.md"), "utf8");
        const sourceSkillYaml = await fsp.readFile(path.join(sourceRoot, "skill.yaml"), "utf8");
        const sourceOpenaiYaml = await fsp.readFile(path.join(sourceRoot, "agents", "openai.yaml"), "utf8");
        const metadata = this.readSkillMarkdownMetadata(sourceSkillMd, skillName);
        return {
            name: skillName,
            title: metadata.title,
            description: metadata.description,
            shortDescription: metadata.shortDescription,
            defaultPrompt: this.extractInterfaceDefaultPrompt(sourceSkillYaml, sourceOpenaiYaml),
            markdown: sourceSkillMd,
            skillYaml: sourceSkillYaml,
            openaiYaml: sourceOpenaiYaml,
        };
    }
    async buildPrimarySkillDefinition() {
        const packageRoot = this.resolvePackageRoot();
        const sourceSkillMd = await fsp.readFile(path.join(packageRoot, "SKILL.md"), "utf8");
        const sourceSkillYaml = await fsp.readFile(path.join(packageRoot, "skill.yaml"), "utf8");
        const sourceOpenaiYaml = await fsp.readFile(path.join(packageRoot, "agents", "openai.yaml"), "utf8");
        return {
            name: "ospec",
            title: "Ospec 3.0",
            description: "Spec-driven Ospec 3.0 AI collaboration framework & local-first Web Workbench router for T3 Code, Claude Code, Codex, Gemini CLI, Antigravity, and Cursor.",
            shortDescription: "Ospec 3.0 Web Workbench, L1-L3 DAG wave planning & 4-layer living KB",
            defaultPrompt: this.extractInterfaceDefaultPrompt(sourceSkillYaml, sourceOpenaiYaml),
            markdown: sourceSkillMd,
            skillYaml: sourceSkillYaml,
            openaiYaml: sourceOpenaiYaml,
        };
    }
    readSkillMarkdownMetadata(markdown, fallbackName) {
        const description = markdown.match(/^description:\s*(.+)$/m)?.[1]?.trim() || `Managed ${fallbackName} skill.`;
        const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() || fallbackName;
        return {
            title,
            description,
            shortDescription: description.length > 80 ? `${description.slice(0, 77)}...` : description,
        };
    }
    async buildPackageAssets(provider, definition) {
        if (provider === "claude" || provider === "agy") {
            return [
                {
                    relativePath: "SKILL.md",
                    content: this.withClaudeFrontmatter(definition.name, definition.description, this.stripFrontmatter(this.buildSkillMarkdown(definition))),
                },
            ];
        }
        return [
            {
                relativePath: "SKILL.md",
                content: this.buildSkillMarkdown(definition),
            },
            {
                relativePath: "skill.yaml",
                content: definition.skillYaml,
            },
            {
                relativePath: "agents/openai.yaml",
                content: definition.openaiYaml,
            },
        ];
    }
    async syncSkillFiles(assets, targetDir) {
        await fsp.mkdir(targetDir, { recursive: true });
        for (const asset of assets) {
            const absolutePath = path.join(targetDir, asset.relativePath);
            await fsp.mkdir(path.dirname(absolutePath), { recursive: true });
            await fsp.writeFile(absolutePath, asset.content, "utf8");
        }
    }
    async cleanupLegacyPluginSkills() {
        const removedPaths = [];
        for (const provider of ["codex", "claude"]) {
            const home = this.resolveProviderHome(provider);
            for (const legacyName of LEGACY_REMOVED_SKILL_NAMES) {
                const candidate = path.join(home, "skills", legacyName);
                if (await pathExists(candidate)) {
                    await fsp.rm(candidate, { recursive: true, force: true });
                    removedPaths.push(candidate);
                }
            }
        }
        return { removedPaths };
    }
    resolvePackageRoot() {
        return path.resolve(__dirname, "..", "..");
    }
    withClaudeFrontmatter(name, description, markdownBody) {
        return `---\nname: ${name}\ndescription: ${description}\n---\n\n${markdownBody.trimStart()}`;
    }
    stripFrontmatter(markdown) {
        return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    }
    buildSkillMarkdown(definition) {
        if (/^---\r?\n/.test(definition.markdown)) {
            if (/^---\r?\n[\s\S]*?\r?\ndescription:\s+/m.test(definition.markdown)) {
                return definition.markdown;
            }
            return definition.markdown.replace(/^---\r?\n/, `---\ndescription: ${definition.description}\n`);
        }
        return `---\nname: ${definition.name}\ndescription: ${definition.description}\ntags: [ospec, cli, workbench, workflow]\n---\n\n${definition.markdown.trimStart()}`;
    }
    extractInterfaceDefaultPrompt(skillYaml, openaiYaml) {
        const match = skillYaml.match(/default_prompt:\s*"([\s\S]*?)"/) ||
            openaiYaml.match(/default_prompt:\s*"([\s\S]*?)"/);
        return match?.[1]?.replace(/\\"/g, '"') || "Use $ospec-workbench to operate this Ospec 3.0 project.";
    }
    resolveTargetDir(provider, skillName, targetDir) {
        if (targetDir) {
            return path.resolve(targetDir);
        }
        return path.join(this.resolveProviderHome(provider), "skills", skillName);
    }
    resolveProviderHome(provider) {
        if (provider === "agy") {
            const envHome = String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || "").trim();
            if (envHome) {
                return path.resolve(envHome);
            }
            return path.join(os.homedir(), ".gemini", "config");
        }
        if (provider === "cursor") {
            const envHome = String(process.env.CURSOR_HOME || "").trim();
            if (envHome) {
                return path.resolve(envHome);
            }
            return path.join(os.homedir(), ".cursor");
        }
        const envHome = provider === "claude"
            ? String(process.env.CLAUDE_HOME || "").trim()
            : String(process.env.CODEX_HOME || "").trim();
        if (envHome) {
            return path.resolve(envHome);
        }
        return provider === "claude"
            ? path.join(os.homedir(), ".claude")
            : path.join(os.homedir(), ".codex");
    }
}
exports.SkillCommand = SkillCommand;
