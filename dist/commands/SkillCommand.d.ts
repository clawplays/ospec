import { BaseCommand } from './BaseCommand';
export type SkillProvider = 'codex' | 'claude' | 'agy' | 'cursor';
export declare const MANAGED_SKILLS: readonly string[];
export declare const MANAGED_PROVIDERS: readonly SkillProvider[];
export interface InstalledSkillStatus {
    provider: SkillProvider;
    providerLabel: string;
    skillName: string;
    targetDir: string;
    assets: Array<{
        relativePath: string;
        absolutePath: string;
        exists: boolean;
        inSync: boolean;
    }>;
    inSync: boolean;
    missingFiles: string[];
    driftedFiles: string[];
}
export declare class SkillCommand extends BaseCommand {
    execute(action?: string, skillNameOrTargetDir?: string, targetDir?: string): Promise<void>;
    installSkill(provider: SkillProvider, skillName: string, targetDir?: string): Promise<InstalledSkillStatus>;
    getInstalledSkillStatus(provider: SkillProvider, skillName: string, targetDir?: string): Promise<InstalledSkillStatus>;
    cleanupLegacyPluginSkills(): Promise<{
        removedPaths: string[];
    }>;
    resolveProviderHome(provider: SkillProvider): string;
}
