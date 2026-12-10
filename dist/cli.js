#!/usr/bin/env node
"use strict";
const path = require("path");
const BaseCommand_1 = require("./commands/BaseCommand");
const InitCommand_1 = require("./commands/InitCommand");
const SkillCommand_1 = require("./commands/SkillCommand");
const { WorkbenchCommand } = require("./commands/WorkbenchCommand");
const { ServerCommand } = require("./commands/ServerCommand");
const { McpCommand } = require("./commands/McpCommand");
const { BridgeCommand, autoWakePersonalBridgeIfConfigured } = require("./commands/BridgeCommand");
const { KbCommand } = require("./commands/KbCommand");
const subcommandHelp_1 = require("./utils/subcommandHelp");
const outputBudget_1 = require("./utils/outputBudget");
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLI_VERSION = void 0;
exports.main = main;
exports.dispatch = dispatch;
const pkg = require(path.resolve(__dirname, "..", "package.json"));
const CLI_VERSION = String(pkg.version || "3.0.0");
exports.CLI_VERSION = CLI_VERSION;
function showHelp() {
    console.log((0, subcommandHelp_1.getGlobalHelpText)(CLI_VERSION));
}
function showInitUsage() {
    console.log((0, subcommandHelp_1.getInitUsageText)());
}
function parseInitCommandArgs(commandArgs) {
    let rootDir;
    const options = {};
    for (let index = 0; index < commandArgs.length; index += 1) {
        const arg = commandArgs[index];
        if (arg === "--help" || arg === "-h" || arg === "help") {
            console.log((0, subcommandHelp_1.getInitHelpText)());
            process.exit(0);
        }
        const readNextValue = (flagLabel) => {
            const value = commandArgs[index + 1];
            if (!value || value.startsWith("--")) {
                console.error(`Error: ${flagLabel} requires a value`);
                showInitUsage();
                process.exit(1);
            }
            index += 1;
            return value.trim();
        };
        if (arg === "--summary") {
            options.summary = readNextValue("--summary");
            continue;
        }
        if (arg.startsWith("--summary=")) {
            options.summary = arg.slice("--summary=".length).trim();
            continue;
        }
        if (arg === "--tech-stack") {
            options.techStack = readNextValue("--tech-stack").split(",").map((item) => item.trim()).filter(Boolean);
            continue;
        }
        if (arg.startsWith("--tech-stack=")) {
            options.techStack = arg.slice("--tech-stack=".length).split(",").map((item) => item.trim()).filter(Boolean);
            continue;
        }
        if (arg === "--architecture") {
            options.architecture = readNextValue("--architecture");
            continue;
        }
        if (arg.startsWith("--architecture=")) {
            options.architecture = arg.slice("--architecture=".length).trim();
            continue;
        }
        if (arg === "--document-language" || arg === "--lang") {
            options.documentLanguage = readNextValue("--document-language");
            continue;
        }
        if (arg.startsWith("--document-language=")) {
            options.documentLanguage = arg.slice("--document-language=".length).trim();
            continue;
        }
        if (arg.startsWith("--lang=")) {
            options.documentLanguage = arg.slice("--lang=".length).trim();
            continue;
        }
        if (arg === "--workbench") {
            options.workbenchUrl = readNextValue("--workbench");
            continue;
        }
        if (arg.startsWith("--workbench=")) {
            options.workbenchUrl = arg.slice("--workbench=".length).trim();
            continue;
        }
        if (arg === "--token") {
            options.workbenchToken = readNextValue("--token");
            continue;
        }
        if (arg.startsWith("--token=")) {
            options.workbenchToken = arg.slice("--token=".length).trim();
            continue;
        }
        if (arg === "--name") {
            options.projectName = readNextValue("--name");
            continue;
        }
        if (arg.startsWith("--name=")) {
            options.projectName = arg.slice("--name=".length).trim();
            continue;
        }
        if (arg === "--industry") {
            options.industry = readNextValue("--industry");
            continue;
        }
        if (arg.startsWith("--industry=")) {
            options.industry = arg.slice("--industry=".length).trim();
            continue;
        }
        if (arg === "--lean") {
            continue;
        }
        if (arg.startsWith("--")) {
            console.error(`Error: unknown init option "${arg}"`);
            showInitUsage();
            process.exit(1);
        }
        if (!rootDir) {
            rootDir = arg;
            continue;
        }
        console.error(`Error: unexpected argument "${arg}"`);
        showInitUsage();
        process.exit(1);
    }
    return { rootDir, options };
}
async function main() {
    try {
        const { args, ...budgetFlags } = (0, outputBudget_1.extractOutputBudgetArgs)(process.argv.slice(2));
        await BaseCommand_1.BaseCommand.runWithOutputBudget(args, budgetFlags, () => dispatch(args));
    }
    catch (error) {
        BaseCommand_1.defaultLogger.error("CLI Error:", error instanceof Error ? error.message : error);
        process.exit(1);
    }
}
async function dispatch(args) {
    if (args.length === 0) {
        showHelp();
        return;
    }
    const command = args[0];
    const commandArgs = args.slice(1);
    if (command === "help" || command === "--help" || command === "-h") {
        const rawTopic = commandArgs[0];
        if (rawTopic === undefined) {
            showHelp();
            return;
        }
        const topic = rawTopic === "--help" || rawTopic === "-h" ? "help" : rawTopic;
        const topicHelp = (0, subcommandHelp_1.getCommandHelpText)(topic);
        if (topicHelp === undefined) {
            console.error((0, subcommandHelp_1.getUnknownHelpTopicText)(topic));
            process.exit(1);
        }
        console.log(topicHelp);
        return;
    }
    if ((0, subcommandHelp_1.isHelpRequest)(commandArgs)) {
        const helpTopic = command === "-v" || command === "--version" ? "version" : command;
        const commandHelp = (0, subcommandHelp_1.getCommandHelpText)(helpTopic);
        if (commandHelp === undefined) {
            console.error(`Unknown command: ${command}`);
            showHelp();
            process.exit(1);
        }
        console.log(commandHelp);
        return;
    }
    if (command !== "version" &&
        command !== "-v" &&
        command !== "--version" &&
        command !== "bridge" &&
        command !== "connect" &&
        command !== "bind") {
        const wake = autoWakePersonalBridgeIfConfigured(process.cwd());
        if (wake && !wake.reused) {
            await new Promise((r) => setTimeout(r, 950));
        }
    }
    switch (command) {
        case "init": {
            const initCmd = new InitCommand_1.InitCommand();
            const { rootDir, options } = parseInitCommandArgs(commandArgs);
            await initCmd.execute(rootDir, options);
            break;
        }
        case "plan": {
            const sub = commandArgs[0];
            if (!sub || sub === "help" || sub === "--help" || sub === "-h") {
                console.log((0, subcommandHelp_1.getPlan3HelpText)());
                break;
            }
            const wbCmd = new WorkbenchCommand();
            if (sub === "stage") {
                await wbCmd.execute("stage", "create", ...commandArgs.slice(1));
                break;
            }
            if (sub === "task") {
                await wbCmd.execute("task", "plan", ...commandArgs.slice(1));
                break;
            }
            if (sub === "batch") {
                const fileArg = commandArgs[1];
                if (!fileArg || fileArg.startsWith("--")) {
                    throw new Error("Usage: ospec plan batch <plan.json> [--json]");
                }
                await wbCmd.execute("task", "plan", "--json-file", fileArg, ...commandArgs.slice(2));
                break;
            }
            if (sub === "goal" || sub === "spec") {
                await wbCmd.execute("spec", ...commandArgs.slice(1));
                break;
            }
            if (sub === "artifacts") {
                await wbCmd.execute("task", "artifacts", ...commandArgs.slice(1));
                break;
            }
            if (sub === "waves") {
                await wbCmd.execute("waves", ...commandArgs.slice(1));
                break;
            }
            if (sub === "change") {
                await wbCmd.execute("change", ...commandArgs.slice(1));
                break;
            }
            if (sub === "archive") {
                await wbCmd.execute("archive", ...commandArgs.slice(1));
                break;
            }
            console.error(`Unknown plan subcommand: ${sub}`);
            console.log((0, subcommandHelp_1.getPlan3HelpText)());
            process.exit(1);
            break;
        }
        case "status": {
            const candidateArg = commandArgs.find((a) => !a.startsWith("--"));
            const statusRoot = path.resolve(candidateArg || process.cwd());
            const wbCmd = new WorkbenchCommand();
            await wbCmd.execute("status", ...(candidateArg ? ["--path", statusRoot] : []), ...commandArgs.filter((a) => a.startsWith("--")));
            break;
        }
        case "clone": {
            const wbCmd = new WorkbenchCommand();
            await wbCmd.execute("clone", ...commandArgs);
            break;
        }
        case "skill": {
            const skillCmd = new SkillCommand_1.SkillCommand();
            await skillCmd.execute(commandArgs[0] || "status", commandArgs[1], commandArgs[2]);
            break;
        }
        case "connect":
        case "bind": {
            const wbCmd = new WorkbenchCommand();
            await wbCmd.connect(commandArgs);
            break;
        }
        case "server": {
            const serverCmd = new ServerCommand();
            await serverCmd.execute(commandArgs[0] || "status", ...commandArgs.slice(1));
            break;
        }
        case "mcp": {
            const mcpCmd = new McpCommand();
            await mcpCmd.execute(commandArgs);
            break;
        }
        case "bridge": {
            const bridgeCmd = new BridgeCommand();
            await bridgeCmd.execute(commandArgs);
            break;
        }
        case "kb": {
            const kbCmd = new KbCommand();
            await kbCmd.execute(commandArgs[0] || "list", ...commandArgs.slice(1));
            break;
        }
        case "work": {
            const sub = commandArgs[0] || "list";
            if (sub === "help" || sub === "--help" || sub === "-h") {
                console.log((0, subcommandHelp_1.getWorkHelpText)());
                break;
            }
            const mappedSub = sub === "block" ? "blocker" : sub;
            const wbCmd = new WorkbenchCommand();
            await wbCmd.execute("task", mappedSub, ...commandArgs.slice(1));
            break;
        }
        case "workbench": {
            const wbCmd = new WorkbenchCommand();
            await wbCmd.execute(commandArgs[0] || "status", ...commandArgs.slice(1));
            break;
        }
        case "version":
        case "-v":
        case "--version":
            console.log(`OSpec CLI v${CLI_VERSION}`);
            break;
        default:
            console.error(`Unknown command: ${command}`);
            showHelp();
            process.exit(1);
    }
}
function isProcessEntryPoint() {
    return typeof require !== "undefined" && typeof module !== "undefined" && require.main === module;
}
if (isProcessEntryPoint()) {
    main().catch((error) => {
        console.error("Fatal error:", error);
        process.exit(1);
    });
}
