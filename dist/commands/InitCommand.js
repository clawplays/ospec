"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const BaseCommand_1 = require("./BaseCommand");
const SkillCommand_1 = require("./SkillCommand");
const { WorkbenchCommand } = require("./WorkbenchCommand");
const workbenchConfig = require("../workbench/config");
const { bootstrapLocalKb } = require("../workbench/kb-engine");
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitCommand = void 0;
class InitCommand extends BaseCommand_1.BaseCommand {
    async execute(rootDir, input = {}) {
        try {
            const targetDir = path.resolve(rootDir || process.cwd());
            this.logger.info(`Initializing Ospec 3.0 project at ${targetDir}`);
            fs.mkdirSync(targetDir, { recursive: true });
            const ospecDir = path.join(targetDir, ".ospec");
            fs.mkdirSync(ospecDir, { recursive: true });
            const projectName = String(input.projectName || path.basename(targetDir)).trim();
            const industry = String(input.industry || "saas").trim();
            const createdFiles = [];
            const existingCfg = workbenchConfig.readProjectWorkbenchConfig(targetDir) || {};
            workbenchConfig.writeProjectWorkbenchConfig(targetDir, {
                ...existingCfg,
                projectName,
                industry,
                localPath: targetDir,
                gitRemoteUrl: existingCfg.gitRemoteUrl || workbenchConfig.detectGitRemoteUrl(targetDir),
            });
            createdFiles.push(".ospec/project.json");
            const rulesPath = path.join(ospecDir, "rules.md");
            if (!fs.existsSync(rulesPath)) {
                const summaryLine = input.summary ? `\n> 项目目标：${input.summary}\n` : "";
                const rulesMd = `# ${projectName} · 项目执行规则\n${summaryLine}\n> 通用研发协议已收归全局 MCP / Skill，此处仅保留本项目专属红线与约定。\n\n## 核心红线\n- 先对齐工作台任务单与产物路径，再修改代码或策划表。\n- 关键玩法/核心架构改动必须经过工作台「手动门禁」审批后方可量产。\n- 提交前必须执行验证命令并保持仓库洁净（不提交测试报告、录屏或临时文件）。\n`;
                fs.writeFileSync(rulesPath, rulesMd, "utf8");
                createdFiles.push(".ospec/rules.md");
            }
            const archPath = path.join(ospecDir, "architecture.md");
            const hasTechStack = Array.isArray(input.techStack) && input.techStack.length > 0;
            if (!fs.existsSync(archPath) && (hasTechStack || input.architecture)) {
                const stackText = hasTechStack ? input.techStack.join(", ") : "待补充";
                const archText = input.architecture || "待随开发演进补充核心模块边界。";
                const archMd = `# ${projectName} · 项目框架与技术栈\n\n## 技术栈\n- ${stackText}\n\n## 架构说明\n${archText}\n`;
                fs.writeFileSync(archPath, archMd, "utf8");
                createdFiles.push(".ospec/architecture.md");
            }
            const bootRes = bootstrapLocalKb(existingCfg.projectId || "local", projectName, targetDir, {
                force: false,
                scanModules: true,
            });
            for (const f of bootRes.createdFiles || []) {
                if (!createdFiles.includes(f))
                    createdFiles.push(f);
            }
            if (bootRes.index?.catalogPath && !createdFiles.includes(bootRes.index.catalogPath)) {
                createdFiles.push(bootRes.index.catalogPath);
            }
            if (bootRes.index?.indexPath && !createdFiles.includes(bootRes.index.indexPath)) {
                createdFiles.push(bootRes.index.indexPath);
            }
            const skillResult = await this.syncInstalledSkills();
            this.success(`Ospec 3.0 project initialized at ${targetDir}`);
            this.info(`  4-Layer KB: ${createdFiles.join(", ")} (coverage ${bootRes.coverageAfter}%)`);
            this.info(`  Codex skills: ${this.formatManagedSkills(skillResult.codex)}`);
            if (skillResult.claude.length > 0) {
                this.info(`  Claude skills: ${this.formatManagedSkills(skillResult.claude)}`);
            }
            if (skillResult.agy.length > 0) {
                this.info(`  Antigravity skills: ${this.formatManagedSkills(skillResult.agy)}`);
            }
            if (skillResult.cursor.length > 0) {
                this.info(`  Cursor skills: ${this.formatManagedSkills(skillResult.cursor)}`);
            }
            if (input.workbenchUrl) {
                const wbCmd = new WorkbenchCommand();
                const connectArgs = [input.workbenchUrl, "--path", targetDir];
                if (input.workbenchToken)
                    connectArgs.push("--token", input.workbenchToken);
                if (input.projectName)
                    connectArgs.push("--name", input.projectName);
                if (input.industry)
                    connectArgs.push("--industry", input.industry);
                if (input.summary)
                    connectArgs.push("--summary", input.summary);
                await wbCmd.connect(connectArgs);
            }
            else {
                this.info('  Workbench: not connected (run "ospec connect http://localhost:3456" to link)');
            }
            this.info('  Next: ospec plan stage --name "策划与设计"  |  ospec kb list');
        }
        catch (error) {
            this.error(`Failed to initialize project: ${error}`);
            throw error;
        }
    }
    getManagedSkillNames() {
        return [...SkillCommand_1.MANAGED_SKILLS];
    }
    formatManagedSkills(results) {
        return results.map((result) => result.skillName).join(", ");
    }
    async syncInstalledSkills() {
        const skillCommand = new SkillCommand_1.SkillCommand();
        const codex = [];
        for (const skillName of this.getManagedSkillNames()) {
            codex.push(await skillCommand.installSkill("codex", skillName));
        }
        const claude = [];
        if (this.shouldSyncProviderSkills("claude")) {
            for (const skillName of this.getManagedSkillNames()) {
                claude.push(await skillCommand.installSkill("claude", skillName));
            }
        }
        const agy = [];
        if (this.shouldSyncProviderSkills("agy")) {
            for (const skillName of this.getManagedSkillNames()) {
                agy.push(await skillCommand.installSkill("agy", skillName));
            }
        }
        const cursor = [];
        if (this.shouldSyncProviderSkills("cursor")) {
            for (const skillName of this.getManagedSkillNames()) {
                cursor.push(await skillCommand.installSkill("cursor", skillName));
            }
        }
        await skillCommand.cleanupLegacyPluginSkills();
        return { codex, claude, agy, cursor };
    }
    resolveProviderHome(provider) {
        if (provider === "agy") {
            const envHome = String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || "").trim();
            return envHome ? path.resolve(envHome) : path.join(os.homedir(), ".gemini", "config");
        }
        if (provider === "cursor") {
            const envHome = String(process.env.CURSOR_HOME || "").trim();
            return envHome ? path.resolve(envHome) : path.join(os.homedir(), ".cursor");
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
    shouldSyncProviderSkills(provider) {
        if (provider === "claude" && String(process.env.CLAUDE_HOME || "").trim())
            return true;
        if (provider === "agy" && String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || "").trim())
            return true;
        if (provider === "cursor" && String(process.env.CURSOR_HOME || "").trim())
            return true;
        return fs.existsSync(this.resolveProviderHome(provider));
    }
}
exports.InitCommand = InitCommand;
