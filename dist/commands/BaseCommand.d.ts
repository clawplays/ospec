export interface OspecLogger {
    info(message: string, ...args: unknown[]): void;
    success(message: string, ...args: unknown[]): void;
    warn(message: string, ...args: unknown[]): void;
    error(message: string, ...args: unknown[]): void;
    debug(message: string, ...args: unknown[]): void;
}
export declare const defaultLogger: OspecLogger;
export declare abstract class BaseCommand {
    protected logger: OspecLogger;
    constructor();
    static runWithOutputBudget<T>(args: string[], budgetFlags: {
        maxOutputChars?: number | null;
        maxStructuredOutputChars?: number | null;
    }, run: () => Promise<T>): Promise<T>;
    protected validateArgs(args: unknown[], requiredCount: number): void;
    protected success(message: string): void;
    protected info(message: string): void;
    protected error(message: string): void;
    protected warn(message: string): void;
}
