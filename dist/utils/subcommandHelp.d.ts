export interface CliCommandEntry {
    name: string;
    signature: string;
    summary: string;
    help: () => string;
    hidden?: boolean;
    machineParsedStdout: {
        mode: 'never' | 'always' | 'actions';
        actions?: string[];
        selfReducingActions?: string[];
    };
}
export declare const CLI_COMMANDS: readonly CliCommandEntry[];
export declare const CLI_COMMAND_NAMES: readonly string[];
export declare function getInitUsageText(): string;
export declare function getInitHelpText(): string;
export declare function getConnectHelpText(): string;
export declare function getWorkbenchHelpText(): string;
export declare function getServerHelpText(): string;
export declare function getKbHelpText(): string;
export declare function getWorkHelpText(): string;
export declare function getPlan3HelpText(): string;
export declare function getSkillHelpText(): string;
export declare function getStatusHelpText(): string;
export declare function getHelpTopicHelpText(): string;
export declare function getVersionHelpText(): string;
export declare function isHelpAction(action?: string): boolean;
export declare function hasHelpFlag(commandArgs: string[]): boolean;
export declare function isHelpRequest(commandArgs: string[]): boolean;
export declare function resolveStdoutContract(args: string[]): {
    machineParsed: boolean;
    selfReducing: boolean;
};
export declare function getCommandHelpText(commandName: string): string | undefined;
export declare function getGlobalHelpText(version: string): string;
export declare function getUnknownHelpTopicText(topic: string): string;
