import { BaseCommand } from './BaseCommand';
export interface InitCommandOptions {
    projectName?: string;
    industry?: string;
    summary?: string;
    techStack?: string[];
    architecture?: string;
    documentLanguage?: string;
    workbenchUrl?: string;
    workbenchToken?: string;
}
export declare class InitCommand extends BaseCommand {
    execute(rootDir?: string, input?: InitCommandOptions): Promise<void>;
    getManagedSkillNames(): string[];
}
