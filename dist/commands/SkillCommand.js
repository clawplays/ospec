"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SkillCommand = void 0;
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const services_1 = require("../services");
const helpers_1 = require("../utils/helpers");
const subcommandHelp_1 = require("../utils/subcommandHelp");
const BaseCommand_1 = require("./BaseCommand");
const PACKAGED_GLOBAL_SKILLS = ['ospec-change', 'ospec-goal', 'ospec-workbench'];
const ACTION_SKILLS = [
    {
        name: 'ospec-init',
        title: 'OSpec Init',
        description: 'Initialize an OSpec repository to change-ready state without creating the first change automatically.',
        shortDescription: 'Initialize OSpec to change-ready',
        defaultPrompt: 'Use $ospec-init to initialize the target directory with ospec init so the repository ends in change-ready state. Reuse existing project docs when available. In AI-assisted init, map an explicit language request or the current conversation language to --document-language instead of assuming a brand-new repo will infer it. If the repository lacks a usable project overview and you are in an AI-assisted flow, ask one concise question for project summary or tech stack before calling ospec init with those inputs; if the user declines, run plain ospec init and allow placeholder docs. Verify the protocol-shell files and project knowledge docs on disk. Do not create the first change automatically.',
        markdown: `# OSpec Init



Use this action when the user intent is initialization.



## Guardrails



- use \`ospec init [path]\` so the repository ends in change-ready state

- in AI-assisted init, map an explicit language request or the current conversation language to \`--document-language\`

- verify root \`.skillrc\` and \`README.md\`, plus managed OSpec files under \`.ospec/\` including \`.ospec/SKILL.md\`, \`.ospec/SKILL.index.json\`, \`.ospec/changes/\`, \`.ospec/tools/build-index-auto.cjs\`, \`.ospec/for-ai/\`, and \`.ospec/docs/project/\` on disk for new projects

- if project overview context is missing and AI can ask follow-up questions, ask for a brief summary or tech stack before initialization; if the user declines, fall back to placeholder docs

- use \`ospec status [path]\` only when you want an explicit summary or troubleshooting snapshot

- do not assume a web template when the project type is unclear

- do not create the first change unless explicitly requested



## Commands



\`\`\`bash

ospec init [path]

ospec init [path] --document-language zh-CN

ospec init [path] --summary "..." --tech-stack node,react

ospec status [path]

\`\`\`

`,
    },
    {
        name: 'ospec-inspect',
        title: 'OSpec Inspect',
        description: 'Inspect an existing repository to determine OSpec initialization level, docs coverage, skills coverage, and active change posture.',
        shortDescription: 'Inspect OSpec project state',
        defaultPrompt: 'Use $ospec-inspect to inspect the current repository state with ospec status, ospec docs status, ospec skills status, and ospec changes status. Prefer diagnosis before mutation.',
        markdown: `# OSpec Inspect



Use this action when the user wants to understand current project posture before changing anything.



## Commands



\`\`\`bash

ospec status [path]

ospec docs status [path]

ospec skills status [path]

ospec changes status [path]

\`\`\`



## Rules



- prefer inspection before initialization or backfill

- call out whether the repo is initialized and whether project knowledge docs are complete

`,
    },
    {
        name: 'ospec-backfill',
        title: 'OSpec Backfill',
        description: 'Refresh or repair the project knowledge layer for an initialized repository without creating a change.',
        shortDescription: 'Refresh project knowledge layer',
        defaultPrompt: 'Use $ospec-backfill to refresh, repair, or backfill the project knowledge layer for an initialized repository. Prefer ospec docs generate when you only need docs maintenance, keep scaffold explicit, and do not create the first change automatically.',
        markdown: `# OSpec Backfill



Use this action after the repository is already initialized and the project knowledge docs need maintenance.



## Guardrails



- require an initialized repository first

- prefer \`ospec docs generate [path]\`

- do not apply business scaffold during docs backfill

- do not generate \`docs/project/bootstrap-summary.md\`

- do not create a change unless explicitly requested



## Commands



\`\`\`bash

ospec docs status [path]

ospec docs generate [path]

ospec skills status [path]

ospec index check [path]

\`\`\`

`,
    },
    {
        name: 'ospec-verify',
        title: 'OSpec Verify',
        description: 'Verify a OSpec change and inspect aggregated PASS/WARN/FAIL status across all active changes before commit or archive.',
        shortDescription: 'Verify changes and summaries',
        defaultPrompt: 'Use $ospec-verify to verify change protocol completeness with ospec verify and ospec changes status. Highlight PASS, WARN, and FAIL items before archive or commit.',
        markdown: `# OSpec Verify



Use this action when validating delivery readiness.



## Commands



\`\`\`bash

ospec verify [changes/active/<change>]

ospec changes status [path]

ospec index check [path]

\`\`\`



## Rules



- show PASS, WARN, and FAIL clearly

- incomplete checklists are warnings

- missing protocol files or optional-step coverage are failures

`,
    },
    {
        name: 'ospec-archive',
        title: 'OSpec Archive',
        description: 'Archive a completed OSpec change after checking workflow gates, and support an explicit check-only mode when needed.',
        shortDescription: 'Archive a completed change',
        defaultPrompt: 'Use $ospec-archive to archive a completed OSpec change. Check readiness first, then run ospec archive on the active change path. If you only need a dry check, use ospec archive --check; do not stop after a passing dry check when full closeout was requested.',
        markdown: `# OSpec Archive



Use this action when a change is complete and should be archived before commit.



## Commands



\`\`\`bash

ospec archive [changes/active/<change>]

ospec archive [changes/active/<change>] --check

ospec verify [changes/active/<change>]

ospec changes status [path]

\`\`\`



## Rules



- state.json.status must be \`ready_to_archive\`

- verification and optional-step coverage must already be complete

- archive before commit; do not expect commit to archive automatically

- use \`--check\` only when you want readiness output without executing archive

- do not stop after a passing \`--check\` when the requested outcome is full closeout

`,
    },
    {
        name: 'ospec-finalize',
        title: 'OSpec Finalize',
        description: 'Run the standard change closeout flow, verify protocol completeness, refresh the index, and archive the completed change before commit.',
        shortDescription: 'Finalize a completed change',
        defaultPrompt: 'Use $ospec-finalize to close a completed OSpec change. Run the preflight verification, rebuild the index, move the change through archive, and leave the repository ready for manual commit.',
        markdown: `# OSpec Finalize



Use this action when implementation is complete and the change should be closed before commit.



## Commands



\`\`\`bash

ospec finalize [changes/active/<change>]

ospec changes status [path]

\`\`\`



## Rules



- finalize is the default closeout path for a completed change

- it should verify protocol completeness before archive

- it should archive before commit

- Git commit remains manual unless the project explicitly adds optional automation

`,
    },
];
class SkillCommand extends BaseCommand_1.BaseCommand {
    async execute(action = 'status', skillNameOrTargetDir, targetDir) {
        try {
            if ((0, subcommandHelp_1.isHelpAction)(action)) {
                this.info((0, subcommandHelp_1.getSkillHelpText)());
                return;
            }
            const isAllFlag = action === 'install-all' ||
                action === 'status-all' ||
                skillNameOrTargetDir === '--all' ||
                targetDir === '--all';
            if (isAllFlag) {
                const isStatusVerb = action === 'status' || action === 'status-all';
                const explicitSkill = skillNameOrTargetDir && skillNameOrTargetDir !== '--all'
                    ? [skillNameOrTargetDir]
                    : null;
                const skillsToProcess = explicitSkill || ['ospec', 'ospec-change', 'ospec-goal', 'ospec-workbench'];
                const providers = ['codex', 'claude', 'agy', 'cursor'];
                if (isStatusVerb) {
                    for (const p of providers) {
                        const statuses = [];
                        for (const sk of skillsToProcess) {
                            statuses.push(await this.getInstalledSkillStatus(p, sk, undefined));
                        }
                        const label = statuses[0]?.providerLabel || p;
                        console.log(`\n${label} Skills Status`);
                        console.log('='.repeat(`${label} Skills Status`.length));
                        for (const st of statuses) {
                            console.log(`  [${st.inSync ? '✓ in-sync' : '⚠ out-of-sync'}] ${st.skillName.padEnd(18)} -> ${st.targetDir}`);
                        }
                    }
                    console.log('');
                    return;
                }
                for (const p of providers) {
                    for (const sk of skillsToProcess) {
                        const result = await this.installSkill(p, sk, undefined);
                        this.success(`Installed ospec ${result.providerLabel} skill: ${result.skillName} -> ${result.targetDir}`);
                    }
                }
                return;
            }
            const { provider, verb } = this.resolveAction(action);
            if (verb === 'author') {
                this.printAuthoringGuide(skillNameOrTargetDir);
                return;
            }
            if (verb === 'check') {
                const result = await this.checkAuthoredSkill(skillNameOrTargetDir);
                this.printSkillCheck(result);
                return;
            }
            const selection = this.resolveSkillSelection(skillNameOrTargetDir, targetDir);
            switch (verb) {
                case 'install': {
                    const result = await this.installSkill(provider, selection.skillName, selection.targetDir);
                    this.success(`Installed ospec ${result.providerLabel} skill: ${result.skillName}`);
                    this.info(`  target: ${result.targetDir}`);
                    break;
                }
                case 'status': {
                    const result = await this.getInstalledSkillStatus(provider, selection.skillName, selection.targetDir);
                    console.log(`\n${result.providerLabel} Skill Status`);
                    console.log(`${'='.repeat(`${result.providerLabel} Skill Status`.length)}\n`);
                    console.log(`Skill: ${result.skillName}`);
                    console.log(`Target: ${result.targetDir}`);
                    console.log(`In sync: ${result.inSync ? 'yes' : 'no'}`);
                    for (const asset of result.assets) {
                        console.log(`  ${asset.relativePath}: ${asset.exists ? 'present' : 'missing'}`);
                    }
                    if (result.missingFiles.length > 0) {
                        console.log('\nMissing files:');
                        for (const item of result.missingFiles) {
                            console.log(`  - ${item}`);
                        }
                    }
                    if (result.driftedFiles.length > 0) {
                        console.log('\nOut-of-sync files:');
                        for (const item of result.driftedFiles) {
                            console.log(`  - ${item}`);
                        }
                    }
                    if (!result.inSync) {
                        console.log(`\nRecommendation: run "${(0, helpers_1.formatCliCommand)('ospec', 'skill', this.getInstallAction(provider), result.skillName, selection.targetDir)}" to sync this skill.`);
                    }
                    console.log('');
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
            case 'install':
            case 'install-codex':
                return { provider: 'codex', verb: 'install' };
            case 'status':
            case 'status-codex':
                return { provider: 'codex', verb: 'status' };
            case 'install-claude':
                return { provider: 'claude', verb: 'install' };
            case 'status-claude':
                return { provider: 'claude', verb: 'status' };
            case 'install-agy':
                return { provider: 'agy', verb: 'install' };
            case 'status-agy':
                return { provider: 'agy', verb: 'status' };
            case 'install-cursor':
                return { provider: 'cursor', verb: 'install' };
            case 'status-cursor':
                return { provider: 'cursor', verb: 'status' };
            case 'author':
                return { provider: 'codex', verb: 'author' };
            case 'check':
                return { provider: 'codex', verb: 'check' };
            default:
                throw new Error(`Unknown skill action: ${action}`);
        }
    }
    getInstallAction(provider) {
        if (provider === 'claude')
            return 'install-claude';
        if (provider === 'agy')
            return 'install-agy';
        if (provider === 'cursor')
            return 'install-cursor';
        return 'install-codex';
    }
    printAuthoringGuide(targetDir) {
        const resolvedTarget = path_1.default.resolve(targetDir || process.cwd());
        console.log('\nOSpec Skill Authoring');
        console.log('=====================\n');
        console.log(`Target: ${resolvedTarget}`);
        console.log('');
        console.log('Authoring workflow:');
        console.log('  1. Create SKILL.md with frontmatter name and description.');
        console.log('  2. Define trigger conditions, read order, commands, and guardrails.');
        console.log('  3. Add skill.yaml and agents/openai.yaml when packaging for Codex.');
        console.log('  4. Run ospec skill check <skill-dir> before installing or publishing.');
        console.log('  5. Run ospec skill install <skill-name> <target-dir> only for managed OSpec skills.');
        console.log('');
        console.log('Expected files:');
        console.log('  - SKILL.md');
        console.log('  - skill.yaml (Codex package only)');
        console.log('  - agents/openai.yaml (Codex package only)');
        console.log('');
        console.log('Next command:');
        console.log(`  ${(0, helpers_1.formatCliCommand)('ospec', 'skill', 'check', resolvedTarget)}`);
        console.log('');
    }
    async checkAuthoredSkill(targetDir) {
        const resolvedTarget = path_1.default.resolve(targetDir || process.cwd());
        const skillMdPath = path_1.default.join(resolvedTarget, 'SKILL.md');
        const skillYamlPath = path_1.default.join(resolvedTarget, 'skill.yaml');
        const openAiYamlPath = path_1.default.join(resolvedTarget, 'agents', 'openai.yaml');
        const checks = [];
        const add = (status, label, detail) => {
            checks.push({ status, label, detail });
        };
        const skillMdExists = await services_1.services.fileService.exists(skillMdPath);
        if (!skillMdExists) {
            add('FAIL', 'SKILL.md', 'Missing SKILL.md.');
        }
        else {
            const skillMd = await services_1.services.fileService.readFile(skillMdPath);
            add('PASS', 'SKILL.md', 'Found SKILL.md.');
            add(/^---\r?\n[\s\S]*?\r?\n---/.test(skillMd) ? 'PASS' : 'FAIL', 'frontmatter', 'SKILL.md should include YAML frontmatter.');
            add(/(^|\n)name:\s*\S+/.test(skillMd) ? 'PASS' : 'FAIL', 'name', 'Frontmatter should include name.');
            add(/(^|\n)description:\s*\S+/.test(skillMd) ? 'PASS' : 'FAIL', 'description', 'Frontmatter should include description.');
            add(/##\s+Commands|##\s+Workflow|##\s+Guardrails/i.test(skillMd) ? 'PASS' : 'WARN', 'workflow guidance', 'Skill should document workflow, commands, or guardrails.');
            const blockedTerms = [`super${'powers'}`, `ospec${'-src'}`];
            const blocked = blockedTerms.filter(term => skillMd.toLowerCase().includes(term));
            add(blocked.length === 0 ? 'PASS' : 'FAIL', 'publication labels', blocked.length === 0
                ? 'No blocked external or local source labels found.'
                : 'Blocked external or local source labels were found.');
        }
        if (await services_1.services.fileService.exists(skillYamlPath)) {
            const skillYaml = await services_1.services.fileService.readFile(skillYamlPath);
            add('PASS', 'skill.yaml', 'Found Codex skill metadata.');
            add(/default_prompt:\s*/.test(skillYaml) ? 'PASS' : 'WARN', 'default prompt', 'skill.yaml should include interface.default_prompt.');
        }
        else {
            add('WARN', 'skill.yaml', 'Missing skill.yaml; acceptable for non-Codex packages only.');
        }
        if (await services_1.services.fileService.exists(openAiYamlPath)) {
            add('PASS', 'agents/openai.yaml', 'Found OpenAI agent metadata.');
        }
        else {
            add('WARN', 'agents/openai.yaml', 'Missing agents/openai.yaml; acceptable for non-Codex packages only.');
        }
        return {
            targetDir: resolvedTarget,
            ok: checks.every(check => check.status !== 'FAIL'),
            checks,
        };
    }
    printSkillCheck(result) {
        console.log('\nOSpec Skill Check');
        console.log('=================\n');
        console.log(`Target: ${result.targetDir}`);
        console.log(`Status: ${result.ok ? 'PASS' : 'FAIL'}`);
        console.log('');
        for (const check of result.checks) {
            console.log(`${check.status}: ${check.label} - ${check.detail}`);
        }
        console.log('');
    }
    resolveSkillSelection(skillNameOrTargetDir, targetDir) {
        const first = String(skillNameOrTargetDir || '').trim();
        const second = String(targetDir || '').trim();
        if (second && !this.isKnownSkillName(first)) {
            throw new Error(`Unknown skill name: ${first}`);
        }
        if (first && this.isKnownSkillName(first)) {
            return {
                skillName: first,
                targetDir: second || undefined,
            };
        }
        if (first && !second && first.startsWith('ospec')) {
            throw new Error(`Unknown skill name: ${first}`);
        }
        return {
            skillName: 'ospec-workbench',
            targetDir: first || undefined,
        };
    }
    isKnownSkillName(skillName) {
        return this.getAvailableSkillNames().includes(skillName);
    }
    getAvailableSkillNames() {
        return ['ospec', ...ACTION_SKILLS.map(skill => skill.name), ...PACKAGED_GLOBAL_SKILLS, 'ospec-cli'];
    }
    async installSkill(provider, skillName, targetDir) {
        const skillPackage = await this.buildSkillPackage(provider, skillName, targetDir);
        await this.syncSkillFiles(skillPackage.assets, skillPackage.targetDir);
        // The package it just wrote is the same package the sync check needs.
        // Rebuilding it re-read every packaged source asset a second time for a
        // result that is byte-identical by construction.
        return this.getInstalledSkillStatus(provider, skillName, targetDir, skillPackage);
    }
    async getInstalledSkillStatus(provider, skillName, targetDir, prebuiltPackage) {
        const skillPackage = prebuiltPackage || await this.buildSkillPackage(provider, skillName, targetDir);
        const assets = await Promise.all(skillPackage.assets.map(async (asset) => {
            const absolutePath = path_1.default.join(skillPackage.targetDir, asset.relativePath);
            const exists = await services_1.services.fileService.exists(absolutePath);
            const inSync = exists && (await services_1.services.fileService.readFile(absolutePath)) === asset.content;
            return {
                relativePath: asset.relativePath,
                absolutePath,
                exists,
                inSync,
            };
        }));
        return {
            provider,
            providerLabel: provider === 'claude'
                ? 'Claude Code'
                : provider === 'agy'
                    ? 'Antigravity'
                    : provider === 'cursor'
                        ? 'Cursor'
                        : 'Codex',
            skillName,
            targetDir: skillPackage.targetDir,
            assets,
            inSync: assets.every(asset => asset.inSync),
            missingFiles: assets.filter(asset => !asset.exists).map(asset => asset.absolutePath),
            driftedFiles: assets.filter(asset => asset.exists && !asset.inSync).map(asset => asset.absolutePath),
        };
    }
    async buildSkillPackage(provider, skillName, targetDir) {
        const resolvedTargetDir = this.resolveTargetDir(provider, skillName, targetDir);
        if (skillName === 'ospec-cli') {
            const compatibilityFiles = await this.buildLegacyAliasPackage(provider, resolvedTargetDir);
            return {
                name: 'ospec-cli',
                targetDir: resolvedTargetDir,
                assets: compatibilityFiles.assets,
            };
        }
        const definition = await this.getSkillDefinition(skillName);
        return {
            name: definition.name,
            targetDir: resolvedTargetDir,
            assets: await this.buildPackageAssets(provider, definition),
        };
    }
    async getSkillDefinition(skillName) {
        if (skillName === 'ospec') {
            return this.buildPrimarySkillDefinition();
        }
        if (PACKAGED_GLOBAL_SKILLS.includes(skillName)) {
            return this.buildPackagedGlobalSkillDefinition(skillName);
        }
        const definition = ACTION_SKILLS.find(skill => skill.name === skillName);
        if (!definition) {
            throw new Error(`Unknown skill name: ${skillName}`);
        }
        return definition;
    }
    async buildPackagedGlobalSkillDefinition(skillName) {
        const packageRoot = this.resolvePackageRoot();
        const sourceRoot = path_1.default.join(packageRoot, 'assets', 'global-skills', 'codex', skillName);
        const sourceSkillMd = await services_1.services.fileService.readFile(path_1.default.join(sourceRoot, 'SKILL.md'));
        const sourceSkillYaml = await services_1.services.fileService.readFile(path_1.default.join(sourceRoot, 'skill.yaml'));
        const sourceOpenaiYaml = await services_1.services.fileService.readFile(path_1.default.join(sourceRoot, 'agents', 'openai.yaml'));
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
    readSkillMarkdownMetadata(markdown, fallbackName) {
        const description = markdown.match(/^description:\s*(.+)$/m)?.[1]?.trim() || `Managed ${fallbackName} skill.`;
        const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() || fallbackName;
        return {
            title,
            description,
            shortDescription: description.length > 80 ? description.slice(0, 77) + '...' : description,
        };
    }
    async buildPrimarySkillDefinition() {
        const sourceFiles = this.resolvePrimarySourceFiles();
        const sourceSkillMd = await services_1.services.fileService.readFile(sourceFiles.skillMdPath);
        const sourceSkillYaml = await services_1.services.fileService.readFile(sourceFiles.skillYamlPath);
        const sourceOpenaiYaml = await services_1.services.fileService.readFile(sourceFiles.openaiYamlPath);
        return {
            name: 'ospec',
            title: 'OSpec',
            description: 'Protocol-shell-first OSpec workflow for inspection, change-ready initialization, docs maintenance, change execution, verification, and archive readiness.',
            shortDescription: 'Inspect, initialize, and operate OSpec projects',
            defaultPrompt: this.extractInterfaceDefaultPrompt(sourceSkillYaml, sourceOpenaiYaml),
            markdown: sourceSkillMd,
            skillYaml: sourceSkillYaml,
            openaiYaml: sourceOpenaiYaml,
        };
    }
    async buildPackageAssets(provider, definition) {
        if (provider === 'claude' || provider === 'agy') {
            return [
                {
                    relativePath: 'SKILL.md',
                    content: this.withClaudeFrontmatter(definition.name, definition.description, this.stripFrontmatter(this.buildSkillMarkdown(definition))),
                },
            ];
        }
        return [
            {
                relativePath: 'SKILL.md',
                content: this.buildSkillMarkdown(definition),
            },
            {
                relativePath: 'skill.yaml',
                content: definition.skillYaml || this.buildCodexSkillYaml(definition),
            },
            {
                relativePath: 'agents/openai.yaml',
                content: definition.openaiYaml || this.buildOpenAiYaml(definition),
            },
        ];
    }
    async buildLegacyAliasPackage(provider, targetDir) {
        if (provider === 'claude') {
            return {
                targetDir,
                assets: [
                    {
                        relativePath: 'SKILL.md',
                        content: this.withClaudeFrontmatter('ospec-cli', 'Legacy compatibility alias for the OSpec skill in Claude Code. Use when existing prompts, automation, or habits still refer to ospec-cli.', this.stripFrontmatter(this.buildCodexLegacyAliasFiles().skillMd)),
                    },
                ],
            };
        }
        const compatibilityFiles = this.buildCodexLegacyAliasFiles();
        return {
            targetDir,
            assets: [
                { relativePath: 'SKILL.md', content: compatibilityFiles.skillMd },
                { relativePath: 'skill.yaml', content: compatibilityFiles.skillYaml },
                { relativePath: 'agents/openai.yaml', content: compatibilityFiles.openaiYaml },
            ],
        };
    }
    async syncSkillFiles(assets, targetDir) {
        await services_1.services.fileService.ensureDir(targetDir);
        for (const asset of assets) {
            const absolutePath = path_1.default.join(targetDir, asset.relativePath);
            await services_1.services.fileService.ensureDir(path_1.default.dirname(absolutePath));
            await services_1.services.fileService.writeFile(absolutePath, asset.content);
        }
    }
    buildCodexSkillYaml(definition) {
        return `name: ${definition.name}

title: ${definition.title}

description: ${definition.description}

author: OSpec Team

license: MIT



interface:

  display_name: "${definition.title}"

  short_description: "${definition.shortDescription}"

  default_prompt: "${this.escapeYaml(definition.defaultPrompt)}"

`;
    }
    buildOpenAiYaml(definition) {
        return `interface:

  display_name: "${definition.title}"

  short_description: "${definition.shortDescription}"

  default_prompt: "${this.escapeYaml(definition.defaultPrompt)}"

`;
    }
    resolvePackageRoot() {
        return path_1.default.resolve(__dirname, '..', '..');
    }
    resolvePrimarySourceFiles() {
        const packageRoot = this.resolvePackageRoot();
        return {
            skillMdPath: path_1.default.join(packageRoot, 'SKILL.md'),
            skillYamlPath: path_1.default.join(packageRoot, 'skill.yaml'),
            openaiYamlPath: path_1.default.join(packageRoot, 'agents', 'openai.yaml'),
        };
    }
    withClaudeFrontmatter(name, description, markdownBody) {
        return `---

name: ${name}

description: ${description}

---



${markdownBody.trimStart()}`;
    }
    stripFrontmatter(markdown) {
        return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
    }
    buildSkillMarkdown(definition) {
        if (/^---\r?\n/.test(definition.markdown)) {
            return this.ensureFrontmatterDescription(definition.markdown, definition.description);
        }
        return `---

name: ${definition.name}

description: ${definition.description}

tags: [ospec, cli, workflow]

---



${definition.markdown.trimStart()}`;
    }
    ensureFrontmatterDescription(markdown, description) {
        if (!/^---\r?\n/.test(markdown)) {
            return markdown;
        }
        if (/^---\r?\n[\s\S]*?\r?\ndescription:\s+/m.test(markdown)) {
            return markdown;
        }
        return markdown.replace(/^---\r?\n/, `---\ndescription: ${description}\n`);
    }
    escapeYaml(value) {
        return value.replace(/"/g, '\\"');
    }
    extractInterfaceDefaultPrompt(skillYaml, openaiYaml) {
        const match = skillYaml.match(/default_prompt:\s*"([\s\S]*?)"/) ||
            openaiYaml.match(/default_prompt:\s*"([\s\S]*?)"/);
        return match?.[1]?.replace(/\\"/g, '"') || 'Use $ospec to operate this OSpec project.';
    }
    buildCodexLegacyAliasFiles() {
        return {
            skillMd: `---

name: ospec-cli

description: Legacy compatibility alias for the OSpec skill. Use when existing prompts, automation, or habits still refer to ospec-cli; follow the same OSpec workflow, but prefer the newer $ospec skill name in fresh prompts.

---



# OSpec CLI Legacy Alias



This skill is a compatibility wrapper for the main \`ospec\` skill.



Prefer this prompt style for new work:



1. \`Use ospec to initialize this directory\`

2. \`Use ospec to inspect this repository\`

3. \`Use ospec to refresh or repair the project knowledge layer\`

4. \`Use ospec to create and advance a change for this requirement\`



Always keep these guardrails:



- protocol shell first

- no assumed web template when the project type is unclear

- no business scaffold during plain init

- no automatic first change



Use the same command surface:



\`\`\`bash

ospec status [path]

ospec init [path]

ospec docs generate [path]

ospec changes status [path]

ospec skill status

ospec skill install

ospec skill status-claude

ospec skill install-claude

\`\`\`

`,
            skillYaml: `name: ospec-cli

title: OSpec CLI (Legacy Alias)

description: Legacy compatibility alias that redirects ospec-cli skill usage to the newer ospec skill name.

author: OSpec Team

license: MIT



interface:

  display_name: "OSpec CLI"

  short_description: "Legacy alias for the OSpec skill"

  default_prompt: "Use $ospec to initialize this directory according to OSpec rules: init should end in change-ready state, reuse existing docs when available, map an explicit language request or the current conversation language to --document-language during AI-assisted init instead of assuming a brand-new repo will infer it, ask for missing summary or tech stack in AI-assisted flows before falling back to placeholder docs, avoid assumed web templates when the project type is unclear, and do not create the first change automatically."

`,
            openaiYaml: `interface:

  display_name: "OSpec CLI"

  short_description: "Legacy alias for the OSpec skill"

  default_prompt: "Use $ospec to initialize this directory according to OSpec rules: init should end in change-ready state, reuse existing docs when available, map an explicit language request or the current conversation language to --document-language during AI-assisted init instead of assuming a brand-new repo will infer it, ask for missing summary or tech stack in AI-assisted flows before falling back to placeholder docs, avoid assumed web templates when the project type is unclear, and do not create the first change automatically."

`,
        };
    }
    resolveTargetDir(provider, skillName, targetDir) {
        if (targetDir) {
            return targetDir;
        }
        return path_1.default.join(this.resolveProviderHome(provider), 'skills', skillName);
    }
    resolveProviderHome(provider) {
        if (provider === 'agy') {
            const envHome = String(process.env.AGY_HOME || process.env.ANTIGRAVITY_HOME || '').trim();
            if (envHome) {
                return path_1.default.resolve(envHome);
            }
            return path_1.default.join(os_1.default.homedir(), '.gemini', 'config');
        }
        if (provider === 'cursor') {
            const envHome = String(process.env.CURSOR_HOME || '').trim();
            if (envHome) {
                return path_1.default.resolve(envHome);
            }
            return path_1.default.join(os_1.default.homedir(), '.cursor');
        }
        const envHome = provider === 'claude'
            ? String(process.env.CLAUDE_HOME || '').trim()
            : String(process.env.CODEX_HOME || '').trim();
        if (envHome) {
            return path_1.default.resolve(envHome);
        }
        return provider === 'claude'
            ? path_1.default.join(os_1.default.homedir(), '.claude')
            : path_1.default.join(os_1.default.homedir(), '.codex');
    }
}
exports.SkillCommand = SkillCommand;
