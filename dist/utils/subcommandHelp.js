"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLI_COMMAND_NAMES = exports.CLI_COMMANDS = void 0;
exports.getInitUsageText = getInitUsageText;
exports.getInitHelpText = getInitHelpText;
exports.getConnectHelpText = getConnectHelpText;
exports.getWorkbenchHelpText = getWorkbenchHelpText;
exports.getServerHelpText = getServerHelpText;
exports.getKbHelpText = getKbHelpText;
exports.getWorkHelpText = getWorkHelpText;
exports.getPlan3HelpText = getPlan3HelpText;
exports.getSkillHelpText = getSkillHelpText;
exports.getStatusHelpText = getStatusHelpText;
exports.getHelpTopicHelpText = getHelpTopicHelpText;
exports.getVersionHelpText = getVersionHelpText;
exports.isHelpAction = isHelpAction;
exports.hasHelpFlag = hasHelpFlag;
exports.isHelpRequest = isHelpRequest;
exports.resolveStdoutContract = resolveStdoutContract;
exports.getCommandHelpText = getCommandHelpText;
exports.getGlobalHelpText = getGlobalHelpText;
exports.getUnknownHelpTopicText = getUnknownHelpTopicText;
const HELP_ACTIONS = new Set(["help", "--help", "-h"]);
const HELP_FLAGS = new Set(["--help", "-h"]);
function getInitUsageText() {
    return 'Usage: ospec init [root-dir] [--workbench <url>] [--token <pat>] [--name "..."] [--industry game|saas|erp|miniapp] [--summary "..."] [--tech-stack a,b] [--architecture "..."]';
}
function getInitHelpText() {
    return `
Ospec Init:
  ${getInitUsageText()}
    Initialize Ospec 3.0 4-layer living knowledge base (.ospec/project.json, L0 rules/architecture/routing,
    auto-scanned L2 module docs, and L1 feature catalog/inverted index), sync global skills, and optionally
    connect to an Ospec Web Workbench instance.
`;
}
function getConnectHelpText() {
    return `
Ospec Connect:
  ospec connect [ospec-url] [options]
    Handshake with Ospec (defaults to http://localhost:3456), optionally pair team member
    identity (--member / --password), start personal workstation bridge daemon, bind or
    auto-create the current project, and write non-secret .ospec/project.json.

Options:
  --member <name|account>  Pair human member identity & save ~/.ospec/credentials.json
  --password <secret>      Personal or team password when login auth is enabled
  --host-only              Pair personal workstation daemon without binding current folder
  --role <role>            Optional role label for open-LAN auto-onboarding
  --dept <department>      Optional department label for open-LAN auto-onboarding
  --name <project-name>    Project name (defaults to directory basename)
  --industry <type>        game | saas | erp | miniapp (default: saas)
  --priority <level>       P0 | P1 | P2 (default: P1)
  --summary <text>         Project goal summary
  --path <dir>             Target repository directory (default: cwd)
  --json                   Output machine-readable JSON
`;
}
function getWorkbenchHelpText() {
    return `
Ospec Commands:
  ospec connect [url] [--member <name>] [--password <pass>] [--name <name>] [--industry game|saas|erp|miniapp]
                                                   - pair member & bind/create project on Ospec
  ospec status [--path <dir>] [--json]             - show Ospec binding, stages, 4-layer KB & collision radar
  ospec plan stage --name <name> [--gate <title>] [--status active|pending] [--json]
                                                   - create a stage in the bound Ospec project
  ospec plan spec <spec.md> [--preview] [--auto-chain] [--assign-defaults] [--json]
                                                   - compile Spec/PRD Markdown into Stages + L1->L2->L3 DAG tasks
  ospec plan task --stage <id> --title <title> [--desc <text>] [--level 1|2|3] [--parent <taskId>]
                  [--depends <id1,id2>] [--days <n>] [--priority P0|P1|P2] [--manual-gate]
                  [--files a.md,b.csv] [--json-file tree.json] [--spec-file spec.md] [--json]
                                                   - create single task or atomic L1->L2->L3 tree
  ospec plan waves [--json]                        - inspect topological concurrent Waves & Critical Path (CPM)
  ospec plan artifacts <taskId> --files a.md,b.csv [--status in_progress|in_review|done]
                                 [--summary "..."] [--json]
                                                   - attach real repo fileRefs & update task progress
  ospec work next [--client <type>] [--json]       - auto-claim & lock highest-priority (P0>P1>P2) unlocked task
  ospec work list [--claimable] [--status <status>] [--json]
                                                   - list tasks for the bound project
  ospec work claim <taskId> [--client <type>] [--json]
                                                   - atomically claim task lease
  ospec work packet <taskId> [--json]              - fetch self-contained TaskPacket
  ospec work done [runId] [--lease <token>] [--cmd "<test-cmd>"] [--files a.ts,b.ts] [--note "..."] [--json]
                                                   - submit deliverables & verification evidence
  ospec work evaluate <taskCodeOrId> [--cross] [--json]
                                                   - decoupled independent verification
  ospec work handoff <taskCodeOrId> [--out <file.md>] [--json]
                                                   - generate @-handoff cross-client context packet
  ospec work radar [--json]                        - check live multi-developer file collision radar
  ospec kb locate [--file <path>] [--feature <slug>] [--q <query>] [--json]
                                                   - progressive L0/L2 knowledge slice retrieval
`;
}
function getServerHelpText() {
    return `
Ospec Server (Detached Background Daemon · requires Node.js >= 22.5.0):
  ospec server start [--port 3456] [--db <sqlite-path>] [--dir <ospec-dir>] [--json]
                                    - start pre-bundled Ospec Workbench as an independent OS daemon
  ospec server stop [--port 3456]   - stop the managed Ospec daemon
  ospec server status [--json]      - check live health, URL, DB path, and PID
  ospec server logs [--lines 40]    - print recent Ospec server logs
`;
}
function getKbHelpText() {
    return `
Ospec Four-Layer Progressive Living Knowledge Base (L0~L3 + Cross-Workflow Migration):
  ospec kb init [--force] [--no-scan] [--path <dir>] [--json]
                                                     - bootstrap L0 (rules/architecture/routing), scan real code areas into L2 (.ospec/modules/*.md) & build L1 index
  ospec kb migrate [--apply] [--source auto|claude|codex|cursor|agy|windsurf|copilot|openspec|speckit|adr|ospec2]
                                                     - preview (default) or apply (--apply) non-destructive KB migration from other AI workflows into Ospec 4-layer KB
  ospec kb list [--path <dir>] [--json]              - list L0/L1/L2/L3 project docs & token budget summary
  ospec kb index [--path <dir>] [--json]             - rebuild L1 living catalog (docs/project/feature-catalog.md) & inverted index (.ospec/index.json) + sync Workbench
  ospec kb locate [--file <path>] [--feature <slug>] [--q "<query>"] [--limit N] [--json]
                                                     - progressive #Lstart-Lend slice retrieval + Docs Obligations check (saves ~90%+ tokens)
  ospec kb audit [--path <dir>] [--json]             - audit code-area documentation coverage (%) & L0 <=150-line budget health
  ospec kb read <name-or-path> [--path <dir>]        - read one living doc (e.g. rules, architecture, modules/core-engine)
  ospec kb write <name-or-path> (--content "..." | --file <md>)
                                                     - create or update .ospec/<name>.md on demand
  ospec kb promote [name] --title "..." [--file <md>] [--category "..."]
                                                     - propose a project doc to Ospec global shared knowledge (alias: propose)
`;
}
function getWorkHelpText() {
    return `
Ospec Task Execution Commands:
  ospec work next [--client <type>] [--branch <name>] [--json]- auto-claim & lock highest-priority (P0>P1>P2) unlocked task from open pool
  ospec work list [--claimable] [--status <status>] [--json]  - list project tasks
  ospec work claim <taskCodeOrId> [--client <type>] [--json]  - atomically claim a specific task lease
  ospec work packet <taskCodeOrId> [--json]                   - fetch redacted self-contained TaskPacket (with L0/L2 KB slices & obligations)
  ospec work heartbeat [runId] [--lease <token>] [--pct 0-100] [--note "..."]
                                                              - renew lease & report execution progress
  ospec work done [runId] [--lease <token>] [--cmd "<test-cmd>"] [--files a.ts,b.ts] [--note "..."]
                                                              - submit deliverables & verification evidence (alias: submit)
  ospec work release [runId] [--lease <token>] [--reason "..."]
                                                              - release active lease back to open todo pool
  ospec work block [runId] [--lease <token>] --reason "..." [--severity high|medium|low]
                                                              - report blocker & auto-create project risk (alias: blocker)
  ospec work evaluate <taskCodeOrId> [--cross] [--json]       - decoupled independent verification (rules + Docs Obligations + hygiene + blind review)
  ospec work handoff <taskCodeOrId> [--out <file.md>] [--json]- generate @-handoff cross-client / cross-member context packet
  ospec work radar [--json]                                   - check live multi-developer / multi-wave file collision radar
`;
}
function getPlan3HelpText() {
    return `
Ospec Stage, Dual-Track (Change / Goal) & L1->L2->L3 Decomposition Commands:
  ospec plan change "<title>" [--affects a.ts,b.ts] [--verify "<cmd>"] [--priority P0|P1|P2] [--json]
                                                              - create lightweight Quick Change task + proposal + auto-attach Docs Obligations
  ospec plan spec <spec.md> [--preview] [--auto-chain] [--assign-defaults] [--json]
                                                              - compile Goal Spec/PRD (## Stage + 0/2/4-space L1/L2/L3 + [P0] [1.5d] [dep:1] [手动门禁] \`fileRefs\` @files(...))
  ospec plan stage "<阶段名>" [--gate "<门禁名>"] [--status active|pending] [--json]
                                                              - create a stage pipeline node on Ospec
  ospec plan task "<任务名>" --stage <id> [--level 1|2|3] [--parent <taskId>] [--depends <id1,id2>]
                  [--days <n>] [--priority P0|P1|P2] [--manual-gate] [--files a.ts,b.ts] [--desc "<验收标准>"] [--json]
                                                              - create single task or atomic L1->L2->L3 tree
  ospec plan batch <tree.json> [--json]                       - batch-create atomic L1->L2->L3 DAG tree (key/parentKey/dependsOnKeys)
  ospec plan waves [--json]                                   - view topological concurrent Waves & Critical Path (CPM)
  ospec plan artifacts <taskCodeOrId> --files a.ts,b.ts [--status in_progress|in_review|done] [--summary "..."]
                                                              - attach real local fileRefs & update progress
  ospec plan archive [--track goal|change] [--title "..."] [--summary "..."] [--json]
                                                              - archive completed Change/Goal tasks into sleeping L3 .ospec/records/ & refresh L1 index

Decomposition Rules (L1 -> L2 -> L3):
  - L1 (2~5d): Core module/epic per stage. Never leave complex work as a single flat L1.
  - L2 (1~2d): Sub-module under L1 (--parent <L1_ID> or parentKey / 2-space indent).
  - L3 (0.5~1.5d): Atomic single-worktree execution unit under L2 with explicit --desc (acceptance criteria) & --files (fileRefs).
  - Wire --depends / dependsOnKeys ONLY for true data/API prerequisites so independent L2/L3 tasks run in parallel Waves.
  - Leave tasks unassigned by default (open claim pool); use --manual-gate ONLY on architecture/core-design/release sign-off nodes.
`;
}
function getSkillHelpText() {
    return `
Skill Package Commands:
  ospec skill install --all                      - install ospec & ospec-workbench across Codex, Claude Code, Antigravity, and Cursor
  ospec skill status --all                       - inspect sync status across all 4 harnesses
  ospec skill status [skill-name] [dir]          - inspect one Codex Ospec skill; managed skills are ospec and ospec-workbench
  ospec skill install [skill-name] [dir]         - install one Codex Ospec skill; managed skills are ospec and ospec-workbench
  ospec skill status-claude [skill-name] [dir]   - inspect one Claude Code Ospec skill
  ospec skill install-claude [skill-name] [dir]  - install one Claude Code Ospec skill
  ospec skill status-agy [skill-name] [dir]      - inspect one Antigravity (Agy) Ospec skill (~/.gemini/config/skills)
  ospec skill install-agy [skill-name] [dir]     - install one Antigravity (Agy) Ospec skill (~/.gemini/config/skills)
  ospec skill status-cursor [skill-name] [dir]   - inspect one Cursor Ospec skill (~/.cursor/skills)
  ospec skill install-cursor [skill-name] [dir]  - install one Cursor Ospec skill (~/.cursor/skills)
  ospec skill author [dir]                       - show Ospec skill authoring workflow guidance
  ospec skill check [dir]                        - check a local skill package before install or publication
  ospec skill help                               - show skill command help
`;
}
function getStatusHelpText() {
    return `
Status Commands:
  ospec status [path] [--json]  - show Ospec 3.0 project binding, 4-layer KB coverage, workstation bridge & collision radar
`;
}
function getHelpTopicHelpText() {
    return `
Help Commands:
  ospec help             - show the compact command list
  ospec help <command>   - show one command's help
  ospec <command> --help - same as ospec help <command>
  An unknown help topic fails with exit 1 and lists the valid topics.
`;
}
function getVersionHelpText() {
    return `
Version Commands:
  ospec version             - print the OSpec CLI version
  ospec -v, ospec --version - aliases for ospec version
`;
}
function isHelpAction(action) {
    return HELP_ACTIONS.has(action || "");
}
function hasHelpFlag(commandArgs) {
    return commandArgs.some((arg) => HELP_FLAGS.has(arg));
}
function isHelpRequest(commandArgs) {
    return hasHelpFlag(commandArgs) || commandArgs[0] === "help";
}
const PROSE = { mode: "never" };
const MACHINE_OUTPUT_FLAGS = new Set(["--json", "--compact-json", "--brief"]);
function resolveStdoutContract(args) {
    const commandName = args[0];
    const action = args[1];
    const entry = exports.CLI_COMMANDS.find((candidate) => candidate.name === commandName);
    const declared = entry?.machineParsedStdout;
    let machineParsed = false;
    let selfReducing = false;
    if (declared?.mode === "always") {
        machineParsed = true;
        selfReducing = Boolean(action && declared.selfReducingActions?.includes(action));
    }
    else if (declared?.mode === "actions" && action && declared.actions.includes(action)) {
        machineParsed = true;
        selfReducing = Boolean(declared.selfReducingActions?.includes(action));
    }
    if (!machineParsed) {
        for (let index = 0; index < args.length; index += 1) {
            const arg = args[index];
            if (MACHINE_OUTPUT_FLAGS.has(arg)) {
                machineParsed = true;
                break;
            }
            if (arg === "--format" && String(args[index + 1] || "").trim().toLowerCase() === "json") {
                machineParsed = true;
                break;
            }
            if (arg.startsWith("--format=") && arg.slice("--format=".length).trim().toLowerCase() === "json") {
                machineParsed = true;
                break;
            }
        }
    }
    return { machineParsed, selfReducing };
}
exports.CLI_COMMANDS = [
    { name: "init", signature: "init [dir] [--workbench <url>]", summary: "Initialize 4-layer living KB & project baseline", help: getInitHelpText, machineParsedStdout: PROSE },
    { name: "connect", signature: "connect [ospec-url]", summary: "Pair member, start personal bridge & bind/create project (alias: bind)", help: getConnectHelpText, machineParsedStdout: PROSE },
    { name: "bind", signature: "bind [ospec-url]", summary: "Alias for connect: onboard existing repository to Ospec Workbench", help: getConnectHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: "clone", signature: "clone <git-url> [dir]", summary: "Clone remote Git repo (auto-proxy) & bind to Ospec Workbench", help: () => "\nUsage: ospec clone <git-repo-url> [target-dir] [--branch <branch>] [--name <project-name>] [--industry game|saas|erp|miniapp] [--url <ospec-url>]\n", machineParsedStdout: PROSE },
    { name: "plan", signature: "plan <change|spec|stage|task|batch|waves|archive>", summary: "Dual-track Quick Change / Goal Spec DAG waves, L1-L3 tasks & L3 archive", help: getPlan3HelpText, machineParsedStdout: PROSE },
    { name: "work", signature: "work <next|list|claim|packet|done|release|block|evaluate|handoff|radar>", summary: "Claim task lease, heartbeat/done/release, independent evaluate, @-handoff & radar", help: getWorkHelpText, machineParsedStdout: PROSE },
    { name: "kb", signature: "kb <init|migrate|list|index|locate|audit|read|write|promote>", summary: "4-layer progressive KB, zero-KB code scan init & cross-workflow KB migration", help: getKbHelpText, machineParsedStdout: PROSE },
    { name: "mcp", signature: "mcp [--path <dir>]", summary: "Zero-config auto-reconnecting Stdio MCP proxy for any AI client", help: () => '\nUsage: ospec mcp [--path <dir>]\n  Configure {"command":"ospec","args":["mcp"]} once in Agy/Claude/Codex/Cursor/T3.\n  Auto-discovers workbench URL & port, auto-starts local server, and bridges remote servers.\n', machineParsedStdout: PROSE },
    { name: "bridge", signature: "bridge [start|status|stop] [--path <dir>]", summary: "Personal workstation daemon & folder bridge to remote Ospec Workbench", help: () => "\nUsage:\n  ospec bridge start [--read-only]   Start detached background personal workstation bridge daemon\n  ospec bridge status [--json]       Check personal workstation bridge daemon status\n  ospec bridge stop                  Stop personal workstation bridge daemon\n  ospec bridge [--path <dir>]        Run foreground read-only bridge (--allow-runner to enable AI CLI dispatch)\n", machineParsedStdout: PROSE },
    { name: "server", signature: "server <start|stop|status|logs>", summary: "Manage detached background Ospec Workbench daemon (default port 3456)", help: getServerHelpText, machineParsedStdout: PROSE },
    { name: "skill", signature: "skill <install|install-claude|install-agy|install-cursor>", summary: "Install & check global Ospec skills (--all for all harnesses)", help: getSkillHelpText, machineParsedStdout: PROSE },
    { name: "status", signature: "status [path]", summary: "Show project, 4-layer KB & Workbench status", help: getStatusHelpText, machineParsedStdout: PROSE },
    { name: "workbench", signature: "workbench [action]", summary: "Full Workbench gateway command group", help: getWorkbenchHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: "help", signature: "help [command]", summary: "Show this help, or one command's help", help: getHelpTopicHelpText, machineParsedStdout: PROSE },
    { name: "version", signature: "version, -v, --version", summary: "Show version", help: getVersionHelpText, machineParsedStdout: PROSE },
];
exports.CLI_COMMAND_NAMES = exports.CLI_COMMANDS.map((entry) => entry.name);
function getCommandHelpText(commandName) {
    const entry = exports.CLI_COMMANDS.find((candidate) => candidate.name === commandName);
    return entry ? entry.help() : undefined;
}
function getGlobalHelpText(version) {
    const width = exports.CLI_COMMANDS.reduce((longest, entry) => (entry.hidden ? longest : Math.max(longest, entry.signature.length)), 0);
    const rows = exports.CLI_COMMANDS
        .filter((entry) => !entry.hidden)
        .map((entry) => `  ${entry.signature.padEnd(width)}  ${entry.summary}`)
        .join("\n");
    return `
OSpec CLI v${version}

Usage: ospec <command> [options]
Help:  ospec <command> --help   |   ospec help <command>

Commands:
${rows}

Every command accepts --help, -h, or a leading "help", prints only help, and never acts on it.

Global output flags (every command; same names as the OSPEC_* env vars):
  --max-output-chars <n|off>             readable cap, default 5120 (first 4096 + last 1024)
  --max-structured-output-chars <n|off>  separate cap for --json/--compact-json/--brief, default 32768
Over the cap the complete text is written to artifacts/spill/<ts>-<cmd>.txt and referenced inline. Machine
output is never cut, only replaced by one valid JSON line with "ospecOutputSpill": true. "off" removes a
cap: a DEBUGGING ESCAPE HATCH, not a normal mode. Help output is never capped and never spills.
`;
}
function getUnknownHelpTopicText(topic) {
    const topics = exports.CLI_COMMANDS.filter((entry) => !entry.hidden).map((entry) => entry.name).join(", ");
    return `Unknown help topic: ${topic}\nValid topics: ${topics}\nRun "ospec help" for the command list.`;
}
