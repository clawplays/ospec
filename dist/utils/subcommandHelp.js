"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLI_COMMAND_NAMES = exports.CLI_COMMANDS = void 0;
exports.getConnectHelpText = getConnectHelpText;
exports.getWorkbenchHelpText = getWorkbenchHelpText;
exports.getServerHelpText = getServerHelpText;
exports.getKbHelpText = getKbHelpText;
exports.getWorkHelpText = getWorkHelpText;
exports.getPlan3HelpText = getPlan3HelpText;
exports.isHelpAction = isHelpAction;
exports.hasHelpFlag = hasHelpFlag;
exports.isHelpRequest = isHelpRequest;
exports.getDocsHelpText = getDocsHelpText;
exports.getSkillsHelpText = getSkillsHelpText;
exports.getSkillHelpText = getSkillHelpText;
exports.getIndexHelpText = getIndexHelpText;
exports.getWorkflowHelpText = getWorkflowHelpText;
exports.getChangesHelpText = getChangesHelpText;
exports.getQueueHelpText = getQueueHelpText;
exports.getRunHelpText = getRunHelpText;
exports.getExecuteHelpText = getExecuteHelpText;
exports.getSessionHelpText = getSessionHelpText;
exports.getInitUsageText = getInitUsageText;
exports.getInitHelpText = getInitHelpText;
exports.getFinalizeUsageText = getFinalizeUsageText;
exports.getFinalizeHelpText = getFinalizeHelpText;
exports.getNewLikeUsage = getNewLikeUsage;
exports.getChangeHelpText = getChangeHelpText;
exports.getGoalHelpText = getGoalHelpText;
exports.getBrainstormHelpText = getBrainstormHelpText;
exports.getPlanHelpText = getPlanHelpText;
exports.getVerifyHelpText = getVerifyHelpText;
exports.getProgressHelpText = getProgressHelpText;
exports.getArchiveHelpText = getArchiveHelpText;
exports.getStatusHelpText = getStatusHelpText;
exports.getTriageHelpText = getTriageHelpText;
exports.getLayoutHelpText = getLayoutHelpText;
exports.getUpdateUsageText = getUpdateUsageText;
exports.getUpdateHelpText = getUpdateHelpText;
exports.getLoopHelpText = getLoopHelpText;
exports.getHelpTopicHelpText = getHelpTopicHelpText;
exports.getVersionHelpText = getVersionHelpText;
exports.resolveStdoutContract = resolveStdoutContract;
exports.getCommandHelpText = getCommandHelpText;
exports.getGlobalHelpText = getGlobalHelpText;
exports.getUnknownHelpTopicText = getUnknownHelpTopicText;
const HELP_ACTIONS = new Set(['help', '--help', '-h']);
const HELP_FLAGS = new Set(['--help', '-h']);
function getConnectHelpText() {
    return `
Ospec Connect:
  ospec connect [ospec-url] [options]
    Handshake with Ospec (defaults to http://localhost:3456), optionally pair team member
    identity (--member / --password), bind or auto-create the current project, and write
    non-secret .ospec/config.json.

Options:
  --member <name|account>  Pair human member identity & save ~/.ospec/credentials.json
  --password <secret>      Personal or team password when login auth is enabled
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
  ospec workbench status [--path <dir>] [--json]   - show Ospec binding, stages & live project brief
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
  ospec work submit <runId> --lease <token> [--pr <url>] [--files a.md,b.csv] [--note "..."] [--json]
                                                   - submit deliverables & verification evidence
  ospec work block <runId> --lease <token> --reason "..." [--severity high|medium|low] [--json]
                                                   - report blocker & auto-create project risk
  ospec kb search --q <query> [--json]             - hybrid knowledge locate (local .ospec + Ospec shared KB)
`;
}
function getServerHelpText() {
    return `
Ospec Server (Detached Background Daemon):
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
function isHelpAction(action) {
    return HELP_ACTIONS.has(action || '');
}
/**
 * A `--help`/`-h` anywhere in a subcommand's arguments is a help request, never
 * a positional value. Commands must print help and exit 0 without acting.
 */
function hasHelpFlag(commandArgs) {
    return commandArgs.some(arg => HELP_FLAGS.has(arg));
}
/**
 * Asking for help must never be mistaken for naming something. Both the flag
 * forms and the bare `help` word in the leading positional slot are help
 * requests, so `ospec goal help` prints help instead of creating a goal
 * literally named "help".
 */
function isHelpRequest(commandArgs) {
    return hasHelpFlag(commandArgs) || commandArgs[0] === 'help';
}
function getDocsHelpText() {
    return `
Docs Commands:
  ospec docs status [path]    - show project docs coverage and missing items
  ospec docs generate [path]  - refresh, repair, or backfill the project knowledge layer after initialization
                               - does not create business scaffold or docs/project/bootstrap-summary.md
  ospec docs sync-protocol [path] - refresh protocol/AI adopted docs for an existing project
                                   - affects future work only; does not migrate existing changes
  ospec docs locate --feature <slug> | --affects <path> [--path <dir>] [--limit N] [--json]
                              - find the ONE feature section to read: path#heading + line range
                              - --affects resolves through the code: declarations, most specific first
  ospec docs obligations [change-path] [--apply] [--json]
                              - show this change's located documentation obligations
                              - read-only without --apply; --apply records them and
                                injects the resolved target into the change
  ospec docs confirm [change-path] --id <obligation-id> [--note "..."]
                              - record a verification-type obligation as verified_unchanged,
                                for a refactor that genuinely changed no documented behaviour
  ospec docs audit [path] [--json]
                              - list feature sections whose code: paths changed since the
                                archive named by their ospec:last-change comment (read-only)
  ospec docs coverage [path] [--json]
                              - the inverse of audit: list code areas no binding covers,
                                busiest undocumented areas first (read-only)
  ospec docs bind [path] --plan [--apply] [--no-git] - inventory unbound documents and uncovered areas, suggest slug/heading/code for each from archives, modules and git (--no-git skips the git evidence), and write docs-binding-plan.json
  ospec docs bind [path] --execute [--apply] - insert the adjudicated <!-- ospec:doc --> declarations and write draft skeletons for "create" areas; prose is never written
  ospec docs bind [path] --verify            - gate: refuse while any plan entry is unadjudicated, unapplied, or still a draft
  ospec docs audit --stale [path] [--json]
                              - staleness signals: dead bindings (code: paths all gone),
                                design documents whose EVERY decision is superseded, and
                                documents already marked status: deprecated (the retire
                                queue); read-only
  ospec docs retire [path] [--apply] [--json]
                              - collect status: deprecated documents and move them into
                                changes/archived/retired-docs/ with a manifest row;
                                dry run without --apply, never a plain delete
  ospec docs migrate [path] --plan [--apply]     - inventory the old generated documents, cluster the archives into candidate feature groups, and write docs/features/<domain>.md draft skeletons
  ospec docs migrate [path] --verify             - gate: refuse to proceed unless every old knowledge document maps to a feature section or is marked historical
  ospec docs migrate [path] --finalize [--apply] - delete the old generated documents, after printing and recording the list
                                   - every phase is a dry run without --apply; only --finalize --apply deletes anything
  ospec docs help             - show docs command help
`;
}
function getSkillsHelpText() {
    return `
Skills Commands:
  ospec skills status [path]  - show layered skill coverage and index status
  ospec skills help           - show skills command help
`;
}
function getSkillHelpText() {
    return `
Skill Package Commands:
  ospec skill install --all                      - install ospec-workbench across Codex, Claude Code, Antigravity, and Cursor
  ospec skill status [skill-name] [dir]          - inspect one Codex Ospec skill; managed skills are ospec, ospec-change, ospec-goal, and ospec-workbench
  ospec skill install [skill-name] [dir]         - install one Codex Ospec skill; managed skills are ospec, ospec-change, ospec-goal, and ospec-workbench
  ospec skill status-claude [skill-name] [dir]   - inspect one Claude Code Ospec skill
  ospec skill install-claude [skill-name] [dir]  - install one Claude Code Ospec skill
  ospec skill status-agy [skill-name] [dir]      - inspect one Antigravity (Agy) Ospec skill (~/.gemini/config/skills)
  ospec skill install-agy [skill-name] [dir]     - install one Antigravity (Agy) Ospec skill (~/.gemini/config/skills)
  ospec skill status-cursor [skill-name] [dir]   - inspect one Cursor Ospec skill (~/.cursor/skills)
  ospec skill install-cursor [skill-name] [dir]  - install one Cursor Ospec skill (~/.cursor/skills)
  ospec skill author [dir]                       - show Ospec-native skill authoring workflow guidance
  ospec skill check [dir]                        - check a local skill package before install or publication
  ospec skill help                               - show skill command help
`;
}
function getIndexHelpText() {
    return `
Index Commands:
  ospec index check [path]  - inspect index presence, freshness, and stats
  ospec index build [path]  - rebuild SKILL.index.json
  ospec index query <keyword...> [--path <dir>] [--limit N] [--json] - return only the index entries matching the keywords; use this instead of reading the whole SKILL.index.json
  ospec index gc [path] [--apply] [--json] - list archived_changes entries whose archive directory is gone; --apply removes them
  ospec index tool-path     - print the installed CLI's own build-index tool path (used by the git hooks)
  ospec index help          - show index command help
`;
}
function getWorkflowHelpText() {
    return `
Workflow Commands:
  ospec workflow show [path]        - show workflow configuration for the project
  ospec workflow list-flags [path]  - list supported workflow flags
  ospec workflow set-mode <mode> [path] - switch the project workflow mode and sync .skillrc.workflow
  ospec workflow help               - show workflow command help
`;
}
function getChangesHelpText() {
    return `
Changes Commands:
  ospec changes status [path]  - show PASS/WARN/FAIL protocol status for every active change
  ospec changes show <archive> [--md|--json] [--path <dir>] - render an archived change (summary, affects, files, verification commands, evidence links) from the index and the archive directory; writes nothing. The archive name matches by prefix or keyword.
  ospec finalize [path]        - verify and archive a completed change before commit
  ospec changes help           - show changes command help
`;
}
function getQueueHelpText() {
    return `
Queue Commands:
  ospec queue status [path]                    - show queued changes without activating them (alias: ospec queue list)
  ospec queue add <change-name> [path] [--flags flag1,flag2] - create a queued change explicitly
  ospec queue activate <change-name> [path]    - move one queued change into changes/active
  ospec queue next [path]                      - activate the next queued change
  ospec queue help                             - show queue command help
`;
}
function getRunHelpText() {
    return `
Run Commands:
  ospec run start [path] [--profile manual-safe|archive-chain] - start explicit queue tracking
  ospec run status [path]                                      - show queue run status and active task graph snapshot
  ospec run step [path]                                        - advance one explicit queue step (aliases: ospec run tick, ospec run advance)
  ospec run resume [path]                                      - resume a paused or failed queue run
  ospec run stop [path]                                        - pause the current queue run (alias: ospec run pause)
  ospec run logs [path]                                        - show recent queue run log lines
  ospec run help                                               - show run command help
`;
}
function getExecuteHelpText() {
    return `
Execute Commands:
  Goal-only unless noted; classic Changes use ospec progress, top-level ospec verify, and ospec finalize.
  ospec execute bootstrap [goal-path|project-path] - write a one-Goal startup/resume snapshot with project session brief context and next safe action
  ospec execute handoff [goal-path|project-path] [--target codex|gpt|claude|gemini|grok|opencode|cursor|copilot|shell|generic] - write a cross-harness worker handoff guide with native agent mapping and project session context
  ospec execute preflight [goal-path|project-path] [--stage design|plan] [--force] - run or reuse a zero-token deterministic planning preflight
  ospec execute status [goal-path|project-path] [--brief] [--repair] - show task graph controller state (read-only; --repair also reconciles goal progress and takes the task-graph mutation lease); prefer --brief and the emitted packet path for controller loops
  ospec execute next [goal-path|project-path]   - show dispatchable next task(s)
  ospec execute route [goal-path|project-path]  - write a workflow-route artifact with the next recommended OSpec command
  ospec execute workspace [goal-path|project-path] - inspect git workspace safety and write workspace-status artifacts
  ospec execute worktree [goal-path|project-path] [--branch name] [--path path] [--base ref] - write an isolated worktree preparation plan without creating it
  ospec execute worktree [goal-path|project-path] --create [--branch name] [--path path] [--base ref] - explicitly run git worktree add and record the result
  ospec execute worktree [goal-path|project-path] --cleanup [--path path] - explicitly run git worktree remove for the planned or provided worktree path
  ospec execute finish [goal-path|project-path] [--target main] [--remote origin] - write a closeout readiness plan without finalizing, merging, pushing, or deleting worktrees
  ospec execute dispatch [goal-path|project-path] [--task task-id] [--limit N] - create parallel-safe worker dispatch packet(s) with session context, worker profiles, and target tool mapping
  ospec execute launch [goal-path|project-path] [--task task-id] [--target codex|gpt|claude|gemini|grok|opencode|cursor|copilot|shell|generic] [--dry-run] [--json] - write the capability-based runtime adapter launch plan without starting workers; --json prints the machine-readable artifact
  ospec execute collect [goal-path|project-path] [--task task-id] [--run run-id] [--status DONE|DONE_WITH_CONCERNS|NEEDS_CONTEXT|BLOCKED] [--summary "..."] - collect a worker run into task completion state
  ospec execute retry [goal-path|project-path] --task task-id [--run run-id] [--summary "..."] [--force] - reopen a blocked or failed task and create a fresh dispatch packet
  ospec execute complete <task-id> [goal-path|project-path] --report-file report.json [--usage-file usage.json] - preferred: record a worker result from a validated structured report (status/summary/changedPaths/evidence/concerns); the Markdown human view is rendered from it to artifacts/agents/worker-reports/<task-id>.md
  ospec execute complete <task-id> [goal-path|project-path] [--status DONE|DONE_WITH_CONCERNS|NEEDS_CONTEXT|BLOCKED] [--summary "..."] [--usage-file usage.json] - record a worker result and ingest the dispatch usage sidecar automatically when present; NEEDS_CONTEXT/BLOCKED writes blocker escalation artifacts
  ospec execute review-decision [goal-path|project-path] --review artifacts/reviews/... --decision-file decision.json - settle an issued review from a validated JSON decision; writes the review Markdown and the sibling *.findings.json so severities are explicit instead of parsed from Markdown
  ospec execute defer-blocker <task-id> [goal-path|project-path] --reason "..." - explicitly defer a durable external acceptance blocker to final review so dependency-safe implementation can continue; the task stays BLOCKED and finalization/archive remain gated
  ospec execute sync [goal-path|project-path]   - sync worker status, bootstrap/state.json, and the project session brief
  ospec execute review [goal-path|project-path] [--task task-id] [--stage spec|quality] - create a non-controller task-level or final review packet; controller Goals use ospec loop tick
  ospec execute feedback [goal-path|project-path] [--stage spec|quality] [--summary "..."] - write a review feedback handling plan without editing source files
  ospec execute repair [goal-path|project-path] - convert all NEEDS_CHANGES final-review findings into one grouped repair task and dispatch
  ospec execute decision [change-path|project-path] --id id --question "..." --option id:label:impact --option id:label:impact [--recommended id] [--required|--optional] - record a durable user choice gate that can block dispatch until selected
  ospec execute decision [change-path|project-path] --id id --select option-id --answered-by user [--summary "..."] - record the user's selected option with explicit provenance and unblock required decision gates
  ospec execute debug [goal-path|project-path] --phase reproduce|isolate|hypothesize|fix|verify --symptom "..." --root-cause "..." [--status CONFIRMED|FIXED|BLOCKED|SKIPPED] [--hypothesis "..."] [--command "..."] [--summary "..."] - record staged debugging evidence
  ospec execute tdd [goal-path|project-path] --phase red|green|refactor --command "npm test -- focused" [--status PASSED|FAILED|BLOCKED|SKIPPED] [--exit-code 1] [--test "..."] [--summary "..."] - record TDD cycle evidence
  ospec execute require-verification [goal-path|project-path] --id id --kind browser|e2e|test|lint|build|manual|other --description "..." [--required|--optional] - persist a verification surface that final verification and archive must enforce
  ospec execute verify [goal-path|project-path] --command "npm test" [--status PASSED|FAILED|BLOCKED|SKIPPED] [--satisfies requirement-id] [--exit-code N] [--summary "..."] - record verification evidence; PASSED requires --exit-code 0
  ospec execute help                              - show execute command help
`;
}
function getSessionHelpText() {
    return `
Session Commands:
  ospec session [path]             - write .ospec/session-brief.json and .ospec/session-brief.md with active change, queue, cache fingerprint, and safe next command context
  ospec session hook [path]        - write session-start and using-ospec hook artifacts, plus the Claude Code hook bundle under .ospec/hooks/claude/
  ospec session [path] --hook      - same as ospec session hook [path]
  ospec session hook [path] --apply        - also merge the OSpec hooks into .claude/settings.json (idempotent, reversible)
  ospec session hook [path] --target claude - claude is the only supported harness hook bundle and the default; every other target is rejected
`;
}
function getInitUsageText() {
    return 'Usage: ospec init [root-dir] [--workbench <url>] [--token <pat>] [--name "..."] [--industry game|saas|erp|miniapp] [--summary "..."] [--tech-stack a,b] [--architecture "..."] [--legacy]';
}
function getInitHelpText() {
    return getInitUsageText();
}
function getFinalizeUsageText() {
    return 'Usage: ospec finalize [changes/active/<change>] [--force-archive --confirm-force-archive <exact-change-name> (--reason "..." | --reason-file <path>)]';
}
function getFinalizeHelpText() {
    return `
Finalize Commands:
  ${getFinalizeUsageText()}
  ospec finalize [path]  - verify a change and archive it in one step
  --force-archive        - archive without a passing verification; requires --confirm-force-archive and a reason
Examples:
  ospec finalize ./changes/active/onboarding-flow
  ospec finalize ./changes/active/onboarding-flow --force-archive --confirm-force-archive onboarding-flow --reason "Accepted incomplete verification risk"
`;
}
function getNewLikeUsage(commandName) {
    return commandName === 'goal'
        ? 'Usage: ospec goal <goal-name> [root-dir] [--flags flag1,flag2] [--feature slug]... [--target codex|gpt|claude|gemini|grok|opencode|cursor|copilot|shell|generic] [--execution-model controller] [--harness-interactive true|false] [--native-subagents supported|unknown|unsupported] [--native-goal supported|unknown|unsupported]'
        : `Usage: ospec ${commandName} <change-name> [root-dir] [--flags flag1,flag2] [--feature slug]...`;
}
function getChangeHelpText(commandName = 'change') {
    const alias = commandName === 'change' ? 'ospec new' : 'ospec change';
    return `
Change Commands:
  ${getNewLikeUsage(commandName)}
  Creates a classic fast-flow change under changes/active/<change-name>.
  --flags flag1,flag2  - workflow flags (for example high_risk, multi_file_change)
                         Run ospec workflow list-flags for this project's exact set.
  --feature slug       - a feature document slug this change touches; repeat for several.
                         Omit it and the command prints candidates to confirm; the
                         list may also stay empty and be filled in during planning.
  Alias: ${alias}
  Full OSpec goals use ospec goal instead.
Examples:
  ospec ${commandName} onboarding-flow
  ospec ${commandName} landing-refresh . --flags high_risk,multi_file_change
  ospec ${commandName} login-timeout-fix . --feature login-timeout
`;
}
function getGoalHelpText() {
    return `
Goal Commands:
  ${getNewLikeUsage('goal')}
  Creates a full OSpec goal with document, task graph, worker, review, and evidence workflow.
  --flags flag1,flag2   - workflow flags (for example complex_feature, multi_file_change)
  --feature slug        - a feature document slug this goal touches; repeat for several
  --target              - worker harness the goal is written for
  --execution-model     - controller (only supported model)
  --harness-interactive - true|false
  --native-subagents / --native-goal - supported|unknown|unsupported
  Drive the goal afterwards with ospec execute and ospec loop.
Examples:
  ospec goal billing-refactor . --flags complex_feature,multi_file_change
  ospec goal billing-refactor . --target codex --execution-model controller --harness-interactive true --native-subagents supported
`;
}
function getBrainstormHelpText() {
    return `
Brainstorm Commands:
  ospec brainstorm [path] --topic "..." [--change name] [--output id] [--visual] [--decision-gates] - write an optional pre-change brainstorm artifact
  ospec brainstorm resolve [path] --brainstorm <id> --gate <gate-id> --select <option-id> --answered-by user [--note "..."] - record a brainstorm decision gate answer
`;
}
function getPlanHelpText() {
    return `
Plan Commands:
  ospec plan [path] [--change change-path] [--from-brainstorm file] [--output id] [--apply] - write an optional implementation plan draft
  --apply  - write the plan into the change instead of leaving it as a draft
`;
}
function getVerifyHelpText() {
    return `
Verify Commands:
  ospec verify [change-path]  - verify change completion and refresh verification evidence
  Resolves the active change when no path is given.
Examples:
  ospec verify ./changes/active/onboarding-flow
`;
}
function getProgressHelpText() {
    return `
Progress Commands:
  ospec progress [change-path]  - show workflow progress for one change
  Resolves the active change when no path is given.
Examples:
  ospec progress ./changes/active/onboarding-flow
`;
}
function getArchiveHelpText() {
    return `
Archive Commands:
  ospec archive [change-path]           - archive a ready change into changes/archived
  ospec archive [change-path] --check   - only check archive readiness; read-only, never moves files and never repairs the task graph
  ospec archive [change-path] --check --repair - as --check, but also reconcile and repair goal progress (takes the task-graph mutation lease)
Examples:
  ospec archive ./changes/active/onboarding-flow --check
  ospec archive ./changes/active/onboarding-flow --check --repair
`;
}
function getStatusHelpText() {
    return `
Status Commands:
  ospec status [path]  - show project status: layout, active changes, queue, docs, and skills
Examples:
  ospec status
  ospec status .
`;
}
function getTriageHelpText() {
    return `
Triage Commands:
  ospec triage list [path]                 - list triage inbox items
  ospec triage claim [path] --id <id> [--by <name>] - claim one triage item
  ospec triage promote [path] --id <id>    - promote one triage item into the change queue
`;
}
function getLayoutHelpText() {
    return `
Layout Commands:
  ospec layout migrate [path] --to nested  - migrate a classic project layout to the nested .ospec layout
`;
}
function getUpdateUsageText() {
    return 'Usage: ospec update [path] [--clean-plugin-steps]';
}
function getUpdateHelpText() {
    return `
Update Commands:
  ${getUpdateUsageText()}
  ospec update [path]  - repair legacy projects and refresh docs/tooling/skills
  --clean-plugin-steps - also drop plugin-era optional_steps from active and queued
                         change documents; off by default because those are your own
                         change records and the stale entries are inert
  Removes pre-2.0 plugin guidance from managed files automatically and records what
  it removed in .ospec/plugin-migration.json. .ospec/plugins/ is user data and is
  never modified.
  Safe to re-run; it does not create or archive changes.
Examples:
  ospec update .
  ospec update . --clean-plugin-steps
`;
}
function getLoopHelpText() {
    return `
Loop Commands:
  Controller loop for Goals; classic Changes use ospec execute and ospec verify.
  ospec loop step [goal-path] --batch-file <path|-> [--json] [--no-tick] [--max-batch-chars N] - preferred: apply a whole batch (claims + results) and tick in ONE call, then emit the next action batch as compact JSON; replaces heartbeat x N + finalize x N + run --once
  ospec loop run|tick [goal-path] [--once] [--json] [--compact-json] - run one controller iteration and emit the next action items; budgets and concurrency come from ospec loop configure, not from flags
  ospec loop status [goal-path] [--brief] [--json]    - show loop state, leases, and budgets
  ospec loop poll [goal-path] [--json]                - return one loop-state snapshot immediately, including tickNow; it never waits for a change
  ospec loop tick-plan [goal-path]                    - show the next tick plan without executing it
  ospec loop pause [goal-path] / ospec loop resume [goal-path] - pause or resume the loop
  ospec loop configure [goal-path] [flags] - persist loop configuration; repeated allowlist flags replace the whole list instead of appending
    scheduling: [--interval text] [--max-iterations N|none] [--expires-at iso|none] [--budget-minutes N|none] [--budget-tokens N|none]
    concurrency: [--max-parallel N] [--max-parallel-reason text|none] [--continue-while-progressing true|false] [--no-progress-limit N]
    review: [--review-every N] [--review-gating strict|optimistic] [--max-task-repair-rounds N] [--max-final-repair-rounds N]
    harness: [--target codex|gpt|claude|gemini|grok|opencode|cursor|copilot|shell|generic] [--execution-model controller] [--harness-interactive true|false] [--native-subagents supported|unknown|unsupported] [--native-goal supported|unknown|unsupported] [--native-harness-metadata json|none]
    allowlist: [--test-command "..."] [--allow-path path] [--allow-command cmd] [--allow-command-policy json]
    limits: [--fresh-context true|false] [--prompt-max-chars N] [--implementation-max-runtime-minutes N] [--review-max-runtime-minutes N] [--verification-max-runtime-minutes N] [--evidence-result-grace-minutes N]
  ospec loop allowlist <derive|check|apply|clear> [goal-path] [--json] - manage the command allowlist
    derive|check|apply require --from-task-graph; apply also requires --expected-current-hash and --expected-candidate-hash from a fresh derive/check, and accepts [--expected-task-graph-hash H] [--approve-expansion]; clear requires --confirm
  ospec loop heartbeat [goal-path] --action-item <id> --executor <id> [--lease-ms N] - renew a worker lease (per-item fallback; prefer the "claims" array of ospec loop step)
  ospec loop result [goal-path] --action-item <id> --executor <id> [--exit-code N] [--tokens-used N] [--timed-out] [--summary "..."] - record a worker result
  ospec loop finalize [goal-path] --action-item <id> --executor <id> [--exit-code N] [--tokens-used N] [--timed-out] [--summary "..."] - record a final worker result
  ospec loop recover [goal-path] [--force]            - recover expired leases and stuck loop state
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
  ospec version   - print the OSpec CLI version
  ospec -v, ospec --version - aliases for ospec version
`;
}
/** Shorthand for the common answer, kept readable in the table below. */
const PROSE = { mode: 'never' };
/**
 * `loop` is the one command with a machine-parsed DEFAULT.
 *
 * `loop step` is Phase 5 / F1's batched controller round-trip: `--compact-json`
 * is its default, so it emits a JSON document on every invocation including the
 * failure path, with no flag in argv to notice. Sniffing argv would classify the
 * flagship command of this phase as prose and cut its document in half.
 *
 * It is deliberately NOT declared `selfReducing`. `loop step` does reduce its
 * own payload semantically -- dropping optional fields, then paginating actions
 * -- and could therefore have taken the exemption. It does not, because track A
 * set its own `--max-batch-chars` default to 24576, strictly below the 32768
 * structured cap here. Its reduction always binds first, so the cap below is a
 * backstop that a real batch never reaches, and a cap that never fires is easier
 * to reason about than an exemption that has to be remembered. If a future
 * command cannot order its thresholds that way, the exemption is still there:
 * add it to `selfReducingActions`, or call
 * `declareSelfReducingStructuredOutput()` at run time.
 *
 * Every other `loop` action -- run, tick, status, poll, configure, allowlist --
 * prints prose unless `--json`, `--compact-json` or `--brief` asks otherwise.
 */
const LOOP_STDOUT = {
    mode: 'actions',
    actions: ['step'],
};
/** Flags that escalate any command to machine-parsed stdout. */
const MACHINE_OUTPUT_FLAGS = new Set(['--json', '--compact-json', '--brief']);
/**
 * Answer "is this invocation's stdout parsed by a machine?" from the registry
 * declaration first and the flags second.
 *
 * `args` is the full command line as typed, starting with the command word.
 */
function resolveStdoutContract(args) {
    const commandName = args[0];
    const action = args[1];
    const entry = exports.CLI_COMMANDS.find(candidate => candidate.name === commandName);
    const declared = entry?.machineParsedStdout;
    let machineParsed = false;
    let selfReducing = false;
    if (declared?.mode === 'always') {
        machineParsed = true;
        selfReducing = Boolean(action && declared.selfReducingActions?.includes(action));
    }
    else if (declared?.mode === 'actions' && action && declared.actions.includes(action)) {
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
            if (arg === '--format' && String(args[index + 1] || '').trim().toLowerCase() === 'json') {
                machineParsed = true;
                break;
            }
            if (arg.startsWith('--format=') && arg.slice('--format='.length).trim().toLowerCase() === 'json') {
                machineParsed = true;
                break;
            }
        }
    }
    return { machineParsed, selfReducing };
}
/**
 * Single source of truth for CLI routing help. Every `case` label in the
 * cli.ts command switch has exactly one entry here, so `--help` and
 * `ospec help <topic>` can never diverge from the commands that exist.
 */
exports.CLI_COMMANDS = [
    { name: 'init', signature: 'init [dir] [--workbench <url>]', summary: 'Initialize 4-layer living KB & project baseline (--legacy for 2.x)', help: getInitHelpText, machineParsedStdout: PROSE },
    { name: 'connect', signature: 'connect [ospec-url]', summary: 'Pair member, start personal bridge & bind/create project (alias: bind)', help: getConnectHelpText, machineParsedStdout: PROSE },
    { name: 'bind', signature: 'bind [ospec-url]', summary: 'Alias for connect: onboard existing repository to Ospec Workbench', help: getConnectHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'clone', signature: 'clone <git-url> [dir]', summary: 'Clone remote Git repo (auto-proxy) & bind to Ospec Workbench', help: () => '\nUsage: ospec clone <git-repo-url> [target-dir] [--branch <branch>] [--name <project-name>] [--industry game|saas|erp|miniapp] [--url <ospec-url>]\n', machineParsedStdout: PROSE },
    { name: 'plan', signature: 'plan <change|spec|stage|task|batch|waves|archive>', summary: 'Dual-track Quick Change / Goal Spec DAG waves, L1-L3 tasks & L3 archive', help: getPlan3HelpText, machineParsedStdout: PROSE },
    { name: 'work', signature: 'work <next|list|claim|packet|done|release|block|evaluate|handoff|radar>', summary: 'Claim task lease, heartbeat/done/release, independent evaluate, @-handoff & radar', help: getWorkHelpText, machineParsedStdout: PROSE },
    { name: 'kb', signature: 'kb <init|migrate|list|index|locate|audit|read|write|promote>', summary: '4-layer progressive KB, zero-KB code scan init & cross-workflow KB migration', help: getKbHelpText, machineParsedStdout: PROSE },
    { name: 'mcp', signature: 'mcp [--path <dir>]', summary: 'Zero-config auto-reconnecting Stdio MCP proxy for any AI client', help: () => '\nUsage: ospec mcp [--path <dir>]\n  Configure {"command":"ospec","args":["mcp"]} once in Agy/Claude/Codex/Cursor/T3.\n  Auto-discovers workbench URL & port, auto-starts local server, and bridges remote servers.\n', machineParsedStdout: PROSE },
    { name: 'bridge', signature: 'bridge [start|status|stop] [--path <dir>]', summary: 'Personal workstation daemon & folder bridge to remote Ospec Workbench', help: () => '\nUsage:\n  ospec bridge start [--read-only]   Start detached background personal workstation bridge daemon\n  ospec bridge status [--json]       Check personal workstation bridge daemon status\n  ospec bridge stop                  Stop personal workstation bridge daemon\n  ospec bridge [--path <dir>]        Run foreground bridge for a project or host\n', machineParsedStdout: PROSE },
    { name: 'server', signature: 'server <start|stop|status|logs>', summary: 'Manage detached background Ospec Workbench daemon (default port 3456)', help: getServerHelpText, machineParsedStdout: PROSE },
    { name: 'skill', signature: 'skill <install|install-claude|install-agy|install-cursor>', summary: 'Install & check global Ospec skills (--all for all harnesses)', help: getSkillHelpText, machineParsedStdout: PROSE },
    { name: 'workbench', signature: 'workbench [action]', summary: 'Full Workbench gateway command group', help: getWorkbenchHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'update', signature: 'update [path]', summary: 'Legacy 2.x project updater', help: getUpdateHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'layout', signature: 'layout [action]', summary: 'Legacy 2.x layout migrator', help: getLayoutHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'change', signature: 'change <name> [root]', summary: 'Legacy 2.x fast-flow change', help: () => getChangeHelpText('change'), hidden: true, machineParsedStdout: PROSE },
    { name: 'new', signature: 'new <change-name> [root]', summary: 'Legacy alias for change', help: () => getChangeHelpText('new'), hidden: true, machineParsedStdout: PROSE },
    { name: 'goal', signature: 'goal <goal-name> [root]', summary: 'Legacy 2.x goal workflow', help: getGoalHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'brainstorm', signature: 'brainstorm [path]', summary: 'Legacy 2.x brainstorm artifact', help: getBrainstormHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'queue', signature: 'queue [action] [path]', summary: 'Legacy 2.x queue helpers', help: getQueueHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'run', signature: 'run [action] [path]', summary: 'Legacy 2.x queue runner', help: getRunHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'triage', signature: 'triage [action] [path]', summary: 'Legacy 2.x triage inbox', help: getTriageHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'execute', signature: 'execute [action] [path]', summary: 'Legacy 2.x task graph controller', help: getExecuteHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'loop', signature: 'loop [action] [path]', summary: 'Legacy 2.x goal loop controller', help: getLoopHelpText, hidden: true, machineParsedStdout: LOOP_STDOUT },
    { name: 'session', signature: 'session [path]', summary: 'Legacy 2.x session brief', help: getSessionHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'status', signature: 'status [path]', summary: 'Show project & Workbench status', help: getStatusHelpText, machineParsedStdout: PROSE },
    { name: 'progress', signature: 'progress [path]', summary: 'Legacy 2.x change progress', help: getProgressHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'changes', signature: 'changes [action] [path]', summary: 'Legacy 2.x active changes', help: getChangesHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'index', signature: 'index [action] [path]', summary: 'Legacy 2.x index helpers', help: getIndexHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'workflow', signature: 'workflow [action]', summary: 'Legacy 2.x workflow config', help: getWorkflowHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'docs', signature: 'docs [action] [path]', summary: 'Legacy 2.x docs helpers', help: getDocsHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'skills', signature: 'skills [action] [path]', summary: 'Legacy 2.x layered skills status', help: getSkillsHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'verify', signature: 'verify [path]', summary: 'Legacy 2.x change verify', help: getVerifyHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'archive', signature: 'archive [path]', summary: 'Legacy 2.x change archive', help: getArchiveHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'finalize', signature: 'finalize [path]', summary: 'Legacy 2.x verify and archive', help: getFinalizeHelpText, hidden: true, machineParsedStdout: PROSE },
    { name: 'help', signature: 'help [command]', summary: "Show this help, or one command's help", help: getHelpTopicHelpText, machineParsedStdout: PROSE },
    { name: 'version', signature: 'version, -v, --version', summary: 'Show version', help: getVersionHelpText, machineParsedStdout: PROSE },
];
exports.CLI_COMMAND_NAMES = exports.CLI_COMMANDS.map(entry => entry.name);
function getCommandHelpText(commandName) {
    const entry = exports.CLI_COMMANDS.find(candidate => candidate.name === commandName);
    return entry ? entry.help() : undefined;
}
/**
 * Compact routing help. Detail lives behind `ospec <command> --help` so the
 * default output stays cheap for agents to read.
 */
function getGlobalHelpText(version) {
    const width = exports.CLI_COMMANDS.reduce((longest, entry) => (entry.hidden ? longest : Math.max(longest, entry.signature.length)), 0);
    const rows = exports.CLI_COMMANDS
        .filter(entry => !entry.hidden)
        .map(entry => `  ${entry.signature.padEnd(width)}  ${entry.summary}`)
        .join('\n');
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
    const topics = exports.CLI_COMMANDS.filter(entry => !entry.hidden).map(entry => entry.name).join(', ');
    return `Unknown help topic: ${topic}\nValid topics: ${topics}\nRun "ospec help" for the command list.`;
}
