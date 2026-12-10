import { BaseCommand } from './BaseCommand';
export { BaseCommand, defaultLogger, type OspecLogger } from './BaseCommand';
export { InitCommand, type InitCommandOptions } from './InitCommand';
export { SkillCommand, MANAGED_SKILLS, MANAGED_PROVIDERS, type SkillProvider, type InstalledSkillStatus } from './SkillCommand';
export declare class WorkbenchCommand extends BaseCommand {
    connect(args?: string[]): Promise<unknown>;
    execute(action?: string, ...rest: string[]): Promise<unknown>;
}
export declare class ServerCommand extends BaseCommand {
    execute(action?: string, ...rest: string[]): Promise<unknown>;
    start(args?: string[]): Promise<unknown>;
    stop(args?: string[]): Promise<unknown>;
    status(args?: string[]): Promise<unknown>;
    logs(args?: string[]): Promise<unknown>;
}
export declare class McpCommand {
    execute(args?: string[]): Promise<void>;
}
export declare class BridgeCommand extends BaseCommand {
    execute(args?: string[]): Promise<unknown>;
}
export declare class KbCommand extends BaseCommand {
    execute(action?: string, ...rest: string[]): Promise<unknown>;
}
