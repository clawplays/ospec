"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseCommand = exports.defaultLogger = void 0;
const outputBudget_1 = require("../utils/outputBudget");
const subcommandHelp_1 = require("../utils/subcommandHelp");
exports.defaultLogger = {
    info(message, ...args) {
        console.log(message, ...args);
    },
    success(message, ...args) {
        console.log(`✓ ${message}`, ...args);
    },
    warn(message, ...args) {
        console.warn(`⚠ ${message}`, ...args);
    },
    error(message, ...args) {
        console.error(`✗ ${message}`, ...args);
    },
    debug(message, ...args) {
        if (process.env.OSPEC_DEBUG) {
            console.debug(message, ...args);
        }
    },
};
class BaseCommand {
    constructor() {
        this.logger = exports.defaultLogger;
    }
    static async runWithOutputBudget(args, budgetFlags, run) {
        if ((0, subcommandHelp_1.isHelpRequest)(args) || (0, subcommandHelp_1.isHelpRequest)(args.slice(1))) {
            return run();
        }
        const contract = (0, subcommandHelp_1.resolveStdoutContract)(args);
        const interceptor = new outputBudget_1.OutputBudgetInterceptor({
            proseBudget: (0, outputBudget_1.resolveOutputBudget)(budgetFlags.maxOutputChars),
            structuredBudget: (0, outputBudget_1.resolveStructuredOutputBudget)(budgetFlags.maxStructuredOutputChars),
            commandLabel: (0, outputBudget_1.deriveCommandLabel)(args),
            structured: contract.machineParsed,
            selfReducing: contract.selfReducing,
        });
        (0, outputBudget_1.setActiveOutputBudgetInterceptor)(interceptor);
        interceptor.install();
        try {
            return await run();
        }
        finally {
            interceptor.finish();
            (0, outputBudget_1.setActiveOutputBudgetInterceptor)(null);
        }
    }
    validateArgs(args, requiredCount) {
        if (args.length < requiredCount) {
            throw new Error(`Invalid arguments. Expected at least ${requiredCount} arguments.`);
        }
    }
    success(message) {
        console.log(`✓ ${message}`);
    }
    info(message) {
        console.log(message);
    }
    error(message) {
        console.error(`✗ ${message}`);
    }
    warn(message) {
        console.warn(`⚠ ${message}`);
    }
}
exports.BaseCommand = BaseCommand;
