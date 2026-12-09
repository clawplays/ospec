"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitCommand = void 0;
const fs = __importStar(require("fs"));
const os_1 = require("os");
const path = __importStar(require("path"));
const services_1 = require("../services");
const helpers_1 = require("../utils/helpers");
const BaseCommand_1 = require("./BaseCommand");
const SkillCommand_1 = require("./SkillCommand");
const PostSyncMaintenanceService_1 = require("../services/PostSyncMaintenanceService");
const { WorkbenchCommand } = require('./WorkbenchCommand');
const workbenchConfig = require('../workbench/config');
class InitCommand extends BaseCommand_1.BaseCommand {
    async execute(rootDir, input = {}) {
        try {
            const targetDir = path.resolve(rootDir || process.cwd());
            if (input.legacy) {
                return await this.executeLegacyInit(targetDir, input);
            }
            return await this.executeLeanOspec3Init(targetDir, input);
        }
        catch (error) {
            this.error(`Failed to initialize project: ${error}`);
            throw error;
        }
    }
    async executeLeanOspec3Init(targetDir, input = {}) {
        this.logger.info(`Initializing Ospec lean project at ${targetDir}`);
        fs.mkdirSync(targetDir, { recursive: true });
        const ospecDir = path.join(targetDir, '.ospec');
        fs.mkdirSync(ospecDir, { recursive: true });
        const projectName = String(input.projectName || path.basename(targetDir)).trim();
        const industry = String(input.industry || 'saas').trim();
        const createdFiles = [];
        const existingCfg = workbenchConfig.readProjectWorkbenchConfig(targetDir) || {};
        workbenchConfig.writeProjectWorkbenchConfig(targetDir, {
            ...existingCfg,
            projectName,
            industry,
            localPath: targetDir,
            gitRemoteUrl: existingCfg.gitRemoteUrl || workbenchConfig.detectGitRemoteUrl(targetDir),
        });
        createdFiles.push('.ospec/project.json');
        const rulesPath = path.join(ospecDir, 'rules.md');
        if (!fs.existsSync(rulesPath)) {
            const summaryLine = input.summary ? `\n> 项目目标：${input.summary}\n` : '';
            const rulesMd = `# ${projectName} · 项目执行规则\n${summaryLine}\n> 通用研发协议已收归全局 MCP / Skill，此处仅保留本项目专属红线与约定。\n\n## 核心红线\n- 先对齐工作台任务单与产物路径，再修改代码或策划表。\n- 关键玩法/核心架构改动必须经过工作台「手动门禁」审批后方可量产。\n- 提交前必须执行验证命令并保持仓库洁净（不提交测试报告、录屏或临时文件）。\n`;
            fs.writeFileSync(rulesPath, rulesMd, 'utf8');
            createdFiles.push('.ospec/rules.md');
        }
        const archPath = path.join(ospecDir, 'architecture.md');
        const hasTechStack = Array.isArray(input.techStack) && input.techStack.length > 0;
        if (!fs.existsSync(archPath) && (hasTechStack || input.architecture)) {
            const stackText = hasTechStack ? input.techStack.join(', ') : '待补充';
            const archText = input.architecture || '待随开发演进补充核心模块边界。';
            const archMd = `# ${projectName} · 项目框架与技术栈\n\n## 技术栈\n- ${stackText}\n\n## 架构说明\n${archText}\n`;
            fs.writeFileSync(archPath, archMd, 'utf8');
            createdFiles.push('.ospec/architecture.md');
        }
        const { bootstrapLocalKb } = require('../workbench/kb-engine');
        const bootRes = bootstrapLocalKb(existingCfg.projectId || 'local', projectName, targetDir, {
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
        this.info(`  4-Layer KB: ${createdFiles.join(', ')} (coverage ${bootRes.coverageAfter}%)`);
        this.info(`  Codex skills: ${this.formatManagedSkills(skillResult.codex)}`);
        if (skillResult.claude.length > 0) {
            this.info(`  Claude skills: ${this.formatManagedSkills(skillResult.claude)}`);
        }
        if (skillResult.agy.length > 0) {
            this.info(`  Antigravity skills: ${this.formatManagedSkills(skillResult.agy)}`);
        }
        if (input.workbenchUrl) {
            const wbCmd = new WorkbenchCommand();
            const connectArgs = [input.workbenchUrl, '--path', targetDir];
            if (input.workbenchToken)
                connectArgs.push('--token', input.workbenchToken);
            if (input.projectName)
                connectArgs.push('--name', input.projectName);
            if (input.industry)
                connectArgs.push('--industry', input.industry);
            if (input.summary)
                connectArgs.push('--summary', input.summary);
            await wbCmd.connect(connectArgs);
        }
        else {
            this.info('  Workbench: not connected (run "ospec connect http://localhost:3456" to link)');
        }
        this.info('  Next: ospec plan stage --name "策划与设计"  |  ospec kb list');
    }
    async executeLegacyInit(targetDir, input = {}) {
        this.logger.info(`Initializing legacy OSpec 2.x project at ${targetDir}`);
        const structure = await services_1.services.projectService.detectProjectStructure(targetDir);
        let protocolShellCreated = false;
        if (!structure.initialized) {
            const config = await services_1.services.configManager.createDefaultConfig('full');
            await services_1.services.projectService.initializeProtocolShellProject(targetDir, config.mode, {
                projectName: path.basename(targetDir),
                ...input,
            });
            protocolShellCreated = true;
        }
        else {
            this.info('  Protocol shell already present; reconciling the repository to a change-ready state');
        }
        const result = await services_1.services.projectService.generateProjectKnowledge(targetDir, input);
        const skillResult = await this.syncInstalledSkills();
        const postSyncMaintenance = await this.runPostSyncMaintenance();
        this.success(`Legacy project initialized to change-ready state at ${targetDir}`);
        this.info(`  Protocol shell: ${protocolShellCreated ? 'created' : 'already present'}`);
        this.info(`  Project knowledge: ${result.createdFiles.length} created, ${result.refreshedFiles.length} refreshed, ${result.skippedFiles.length} skipped`);
        this.info(`  Document language: ${result.documentLanguage}`);
        this.info(`  Codex skills: ${this.formatManagedSkills(skillResult.codex)}`);
        if (skillResult.claude.length > 0) {
            this.info(`  Claude skills: ${this.formatManagedSkills(skillResult.claude)}`);
        }
        if (skillResult.agy.length > 0) {
            this.info(`  Antigravity skills: ${this.formatManagedSkills(skillResult.agy)}`);
        }
        if (postSyncMaintenance.removedPaths.length > 0) {
            this.info(`  stale plugin skills removed: ${postSyncMaintenance.removedPaths.length}`);
        }
        if (input.workbenchUrl) {
            const wbCmd = new WorkbenchCommand();
            const connectArgs = [input.workbenchUrl, '--path', targetDir];
            if (input.workbenchToken)
                connectArgs.push('--token', input.workbenchToken);
            if (input.projectName)
                connectArgs.push('--name', input.projectName);
            if (input.industry)
                connectArgs.push('--industry', input.industry);
            if (input.summary)
                connectArgs.push('--summary', input.summary);
            await wbCmd.connect(connectArgs);
        }
        this.info(`  Next: ${(0, helpers_1.formatCliCommand)('ospec', 'new', '<change-name>', targetDir)}`);
    }
    getManagedSkillNames() {
        return ['ospec', 'ospec-change', 'ospec-goal', 'ospec-workbench'];
    }
    formatManagedSkills(results) {
        return results.map(result => result.skillName).join(', ');
    }
    async syncInstalledSkills() {
        const skillCommand = new SkillCommand_1.SkillCommand();
        const codex = [];
        for (const skillName of this.getManagedSkillNames()) {
            codex.push(await skillCommand.installSkill('codex', skillName));
        }
        const claude = [];
        if (await this.shouldSyncClaudeSkills()) {
            for (const skillName of this.getManagedSkillNames()) {
                claude.push(await skillCommand.installSkill('claude', skillName));
            }
        }
        const agy = [];
        if (await this.shouldSyncAgySkills()) {
            for (const skillName of this.getManagedSkillNames()) {
                agy.push(await skillCommand.installSkill('agy', skillName));
            }
        }
        return { codex, claude, agy };
    }
    async runPostSyncMaintenance() {
        const maintenanceService = new PostSyncMaintenanceService_1.PostSyncMaintenanceService(services_1.services.fileService);
        return maintenanceService.runManagedSkillPostprocessing();
    }
    resolveProviderHome(provider) {
        if (provider === 'agy') {
            const envHome = String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || '').trim();
            if (envHome) {
                return path.resolve(envHome);
            }
            return path.join((0, os_1.homedir)(), '.gemini', 'config');
        }
        const envHome = provider === 'claude'
            ? String(process.env.CLAUDE_HOME || '').trim()
            : String(process.env.CODEX_HOME || '').trim();
        if (envHome) {
            return path.resolve(envHome);
        }
        return provider === 'claude'
            ? path.join((0, os_1.homedir)(), '.claude')
            : path.join((0, os_1.homedir)(), '.codex');
    }
    async shouldSyncClaudeSkills() {
        const claudeHome = this.resolveProviderHome('claude');
        if (String(process.env.CLAUDE_HOME || '').trim()) {
            return true;
        }
        return services_1.services.fileService.exists(claudeHome);
    }
    /** @internal */
    async shouldSyncAgySkills() {
        const agyHome = this.resolveProviderHome('agy');
        if (String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || '').trim()) {
            return true;
        }
        return services_1.services.fileService.exists(agyHome);
    }
}
exports.InitCommand = InitCommand;
