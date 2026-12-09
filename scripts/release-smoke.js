#!/usr/bin/env node

const nodeFs = require('fs');
const fsp = require('fs/promises');

const os = require('os');

const path = require('path');

const { spawnSync } = require('child_process');

async function pathExists(targetPath) {
  try {
    await fsp.access(targetPath, nodeFs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function readJson(filePath) {
  return JSON.parse(
    (await fsp.readFile(filePath, 'utf8')).replace(/^\uFEFF/, ''),
  );
}

async function writeJson(filePath, value, options = {}) {
  const spaces = Number.isInteger(options?.spaces) ? options.spaces : 2;
  await fsp.writeFile(
    filePath,
    `${JSON.stringify(value, null, spaces)}\n`,
    'utf8',
  );
}

async function remove(targetPath) {
  await fsp.rm(targetPath, { recursive: true, force: true });
}

const fs = {
  mkdtemp: fsp.mkdtemp.bind(fsp),
  pathExists,
  readFile: fsp.readFile.bind(fsp),
  readJson,
  readdir: fsp.readdir.bind(fsp),
  remove,
  writeFile: fsp.writeFile.bind(fsp),
  writeJson,
};

const rootDir = path.resolve(__dirname, '..');

const cliPath = path.join(rootDir, 'dist', 'cli.js');

const packageJson = require(path.join(rootDir, 'package.json'));

/**
 * Agent-home sandbox for the whole smoke run.
 *
 * This script runs `node dist/cli.js init <tempdir>`, and `init` installs the
 * ospec skills into the CALLER's agent home. With no `env` passed to spawnSync
 * the child inherited the developer's, so every `npm run release:smoke`
 * silently rewrote the real `~/.claude/skills` and `~/.codex/skills` with
 * whatever the working tree currently says. It is a verification gate; it must
 * not mutate the machine it verifies on.
 *
 * Only CLAUDE_HOME and CODEX_HOME are redirected -- deliberately not HOME or
 * USERPROFILE. `InitCommand.resolveProviderHome` prefers those two and only
 * falls back to `homedir()` when they are unset, so this is sufficient; and
 * redirecting HOME would take `~/.npmrc` away from the `npm pack` / `npm
 * install` steps below and could break a private-registry or proxy setup that
 * has nothing to do with what is being smoke-tested.
 *
 * Populated by main() once the temp dir exists; before that the value is null
 * and spawns inherit the environment, which is correct for the no-op window.
 */
let smokeEnv = null;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || rootDir,

    env: options.env || smokeEnv || process.env,

    encoding: 'utf8',

    shell: options.shell ?? false,
  });

  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();

  if (result.status !== 0) {
    throw new Error(`Command failed: ${command} ${args.join(' ')}\n${output}`);
  }

  return output;
}

function runExpectFailure(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || rootDir,

    env: options.env || smokeEnv || process.env,

    encoding: 'utf8',

    shell: options.shell ?? false,
  });

  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();

  if (result.status === 0) {
    throw new Error(
      `Expected command to fail: ${command} ${args.join(' ')}\n${output}`,
    );
  }

  return output;
}

function runNpm(args, options = {}) {
  if (process.platform === 'win32') {
    return run('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], options);
  }

  return run('npm', args, options);
}

function assertContains(output, expected, label) {
  if (!output.includes(expected)) {
    throw new Error(
      `Expected ${label} to include "${expected}"\nActual output:\n${output}`,
    );
  }
}

function assertNotContains(output, unexpected, label) {
  if (output.includes(unexpected)) {
    throw new Error(
      `Expected ${label} to exclude "${unexpected}"\nActual output:\n${output}`,
    );
  }
}

function toPosixRelative(from, to) {
  return path.relative(from, to).replace(/\\/g, '/');
}

async function ensureDir(targetPath) {
  await fsp.mkdir(targetPath, { recursive: true });
}

async function approveDispatchedReview(featureDir, dispatch) {
  const reviewPath = path.join(featureDir, dispatch.reviewArtifactPath);
  const content = await fs.readFile(reviewPath, 'utf8');
  await fs.writeFile(
    reviewPath,
    content
      .replace('decision: PENDING', 'decision: APPROVED')
      .replace(
        /reviewed_at:\s*(?:null)?/,
        `reviewed_at: ${new Date().toISOString()}`,
      ),
    'utf8',
  );
  await fs.writeJson(reviewPath.replace(/\.md$/i, '.findings.json'), {
    version: '1.0',
    findings: [],
  });
}

async function approveNativeCodeReview(execution, featureDir, dispatch) {
  const loopConfig = await fs.readJson(
    path.join(featureDir, 'artifacts', 'loop', 'loop.json'),
  );
  const actionId = `release-smoke-review-action-${dispatch.id}`;
  const actionItemId = `release-smoke-review-item-${dispatch.id}`;
  const executorId = `release-smoke-reviewer-${dispatch.id}`;
  await execution.bindReviewLoopAction(featureDir, {
    dispatchId: dispatch.id,
    actionId,
    actionItemId,
    controllerSessionReportedAt: loopConfig.capability.reportedAt,
    runtimeAdapter: dispatch.runtimeAdapter,
  });
  await execution.claimReviewLoopExecutor(featureDir, {
    dispatchId: dispatch.id,
    actionId,
    actionItemId,
    executorId,
    claimedAt: new Date().toISOString(),
  });
  await approveDispatchedReview(featureDir, dispatch);
  await execution.completeReviewLoopExecutor(featureDir, {
    dispatchId: dispatch.id,
    actionId,
    actionItemId,
    executorId,
    completedAt: new Date().toISOString(),
    succeeded: true,
  });
}

async function writeCompletedReleaseSmokeArtifacts(featureDir, feature) {
  const agentsDir = path.join(featureDir, 'artifacts', 'agents');

  await ensureDir(agentsDir);

  const { FileService } = require(
    path.join(rootDir, 'dist', 'services', 'FileService.js'),
  );
  const { TaskGraphExecutionService } = require(
    path.join(rootDir, 'dist', 'services', 'TaskGraphExecutionService.js'),
  );
  const execution = new TaskGraphExecutionService(new FileService());

  const designReview = await execution.reviewDocument(featureDir, {
    stage: 'design',
  });
  if (designReview.dispatch.mode !== 'inline_preflight') {
    throw new Error(
      'Expected release smoke design preflight to complete inline',
    );
  }
  const planReview = await execution.reviewDocument(featureDir, {
    stage: 'plan',
  });
  if (planReview.dispatch.mode !== 'inline_preflight') {
    throw new Error('Expected release smoke plan preflight to complete inline');
  }

  await fs.writeJson(
    path.join(agentsDir, 'task-graph.json'),
    {
      version: '1.0',
      feature,
      status: 'completed',
      optional_steps: [],
      generated_from: [
        'proposal.md',
        'design.md',
        'implementation-plan.md',
        'tasks.md',
      ],
      tasks: [
        {
          id: 'task-1',
          title: 'Implement the change',
          status: 'DONE',
          depends_on: [],
          parallelizable: false,
          conflicts_with: [],
          target_files: ['.ospec/docs/project/overview.md'],
          verification_commands: [
            'node dist/cli.js verify .ospec/changes/active/release-smoke',
          ],
          expected_result: 'Release smoke change verifies and archives cleanly',
          context: 'Exercise release closeout with real provenance artifacts.',
          interfaces: [],
          documentation_updates: ['.ospec/docs/project/overview.md'],
          worker_role: 'implementer',
          review: {
            decision: 'PENDING',
            review_artifact_path: null,
          },
        },
      ],
    },
    { spaces: 2 },
  );

  const taskReview = await execution.review(featureDir, {
    taskId: 'task-1',
  });
  await approveNativeCodeReview(execution, featureDir, taskReview.dispatch);
  await execution.syncWorkerStatus(featureDir);
  const finalReview = await execution.review(featureDir);
  await approveNativeCodeReview(execution, featureDir, finalReview.dispatch);
  await execution.syncWorkerStatus(featureDir);

  await execution.recordVerification(featureDir, {
    command: 'node dist/cli.js verify .ospec/changes/active/release-smoke',
    status: 'PASSED',
    exitCode: 0,
    summary: 'Release smoke fixture verification passed.',
  });
  await execution.syncWorkerStatus(featureDir);
}

async function findArchivedChangeDir(archivedRoot, changeName) {
  if (!(await fs.pathExists(archivedRoot))) {
    return null;
  }

  const entries = await fs.readdir(archivedRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const entryPath = path.join(archivedRoot, entry.name);

    const statePath = path.join(entryPath, 'state.json');

    if (await fs.pathExists(statePath)) {
      const state = await fs.readJson(statePath);

      if (state.feature === changeName && state.status === 'archived') {
        return entryPath;
      }
    }

    const nestedMatch = await findArchivedChangeDir(entryPath, changeName);

    if (nestedMatch) {
      return nestedMatch;
    }
  }

  return null;
}

async function main() {
  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), 'ospec-release-smoke-'),
  );
  const projectDir = path.join(tempDir, 'project with spaces');

  const tempSkillDir = path.join(tempDir, 'codex-skill');

  const tempClaudeSkillDir = path.join(tempDir, 'claude-skill');

  const agentHomeDir = path.join(tempDir, 'agent-home');

  smokeEnv = {
    ...process.env,

    CLAUDE_HOME: path.join(agentHomeDir, '.claude'),

    CODEX_HOME: path.join(agentHomeDir, '.codex'),
  };

  try {
    console.log(`[release:smoke] using temp dir: ${tempDir}`);

    console.log(`[release:smoke] agent home sandboxed at: ${agentHomeDir}`);

    let output = run('node', [
      path.join(rootDir, 'scripts', 'release-content-scan.js'),
    ]);

    assertContains(output, '[release:scan] scanned', 'release scan output');

    output = run('node', [cliPath, '--help']);

    assertContains(output, `OSpec CLI v${packageJson.version}`, 'root help');

    output = runNpm(['pack', '--dry-run']);

    assertContains(output, 'SKILL.md', 'npm pack contents');

    assertContains(output, 'skill.yaml', 'npm pack contents');

    assertContains(output, 'agents/openai.yaml', 'npm pack contents');

    output = run('node', [cliPath, 'docs', '--help']);

    assertContains(output, 'ospec docs status', 'docs help');

    output = run('node', [cliPath, 'skills', '--help']);

    assertContains(output, 'ospec skills status', 'skills help');

    output = run('node', [cliPath, 'index', '--help']);

    assertContains(output, 'ospec index build', 'index help');

    output = run('node', [cliPath, 'workflow', '--help']);

    assertContains(output, 'ospec workflow show', 'workflow help');

    output = run('node', [cliPath, 'queue', '--help']);

    assertContains(output, 'ospec queue add', 'queue help');

    output = run('node', [cliPath, 'run', '--help']);

    assertContains(output, 'ospec run start', 'run help');

    output = run('node', [cliPath, 'skill', 'install', tempSkillDir]);

    assertContains(
      output,
      'Installed ospec Codex skill: ospec-workbench',
      'skill install output',
    );

    output = run('node', [cliPath, 'skill', 'status', tempSkillDir]);

    assertContains(output, 'Codex Skill Status', 'skill status output');

    assertContains(output, 'Skill: ospec-workbench', 'skill name output');

    assertContains(
      output,
      'agents/openai.yaml: present',
      'skill metadata output',
    );

    assertContains(output, 'In sync: yes', 'skill sync output');

    const installedSkillMd = await fs.readFile(
      path.join(tempSkillDir, 'SKILL.md'),
      'utf8',
    );

    assertContains(
      installedSkillMd,
      'name: ospec-workbench',
      'installed SKILL.md',
    );

    assertContains(
      installedSkillMd,
      'ospec connect',
      'installed SKILL.md',
    );

    output = run('node', [
      cliPath,
      'skill',
      'install',
      'ospec-init',
      path.join(tempDir, 'codex-ospec-init'),
    ]);

    assertContains(
      output,
      'Installed ospec Codex skill: ospec-init',
      'explicit skill install output',
    );

    assertContains(
      await fs.readFile(
        path.join(tempDir, 'codex-ospec-init', 'skill.yaml'),
        'utf8',
      ),

      'name: ospec-init',

      'installed init skill.yaml',
    );

    output = run('node', [
      cliPath,
      'skill',
      'install-claude',
      tempClaudeSkillDir,
    ]);

    assertContains(
      output,
      'Installed ospec Claude Code skill: ospec-workbench',
      'claude skill install output',
    );

    output = run('node', [
      cliPath,
      'skill',
      'status-claude',
      tempClaudeSkillDir,
    ]);

    assertContains(
      output,
      'Claude Code Skill Status',
      'claude skill status output',
    );

    assertContains(output, 'Skill: ospec-workbench', 'claude skill name output');

    assertContains(output, 'SKILL.md: present', 'claude skill file output');

    assertContains(output, 'In sync: yes', 'claude skill sync output');

    const installedClaudeSkillMd = await fs.readFile(
      path.join(tempClaudeSkillDir, 'SKILL.md'),

      'utf8',
    );

    assertContains(
      installedClaudeSkillMd,
      'name: ospec-workbench',
      'installed Claude SKILL.md',
    );

    if (await fs.pathExists(path.join(tempClaudeSkillDir, 'skill.yaml'))) {
      throw new Error('Claude skill package should not include skill.yaml');
    }

    output = run('node', [
      cliPath,
      'skill',
      'install-claude',
      'ospec-init',
      path.join(tempDir, 'claude-ospec-init'),
    ]);

    assertContains(
      output,
      'Installed ospec Claude Code skill: ospec-init',
      'explicit claude skill install output',
    );

    if (
      !(await fs.pathExists(
        path.join(tempDir, 'claude-ospec-init', 'SKILL.md'),
      ))
    ) {
      throw new Error('Claude explicit skill install should include SKILL.md');
    }

    // 3.0 Lean Init & Workbench CLI Help Smoke
    const leanProjectDir = path.join(tempDir, 'lean-ospec3-project');
    output = run('node', [cliPath, 'init', leanProjectDir]);
    if (!(await fs.pathExists(path.join(leanProjectDir, '.ospec', 'project.json')))) {
      throw new Error('Expected Ospec 3.0 lean init to create .ospec/project.json');
    }
    output = run('node', [cliPath, 'server', '--help']);
    assertContains(output, 'ospec server', 'server help');
    output = run('node', [cliPath, 'connect', '--help']);
    assertContains(output, 'ospec connect', 'connect help');
    output = run('node', [cliPath, 'bridge', '--help']);
    assertContains(output, 'ospec bridge', 'bridge help');

    // Classic Protocol Shell Smoke (--legacy)
    output = run('node', [cliPath, 'init', projectDir, '--legacy']);

    assertContains(
      output,
      'initialized to change-ready state',
      'init output',
    );
    assertContains(
      output,
      'Protocol shell: created',
      'init protocol shell output',
    );
    assertContains(
      output,
      `Next: ospec new <change-name> "${projectDir}"`,
      'init next command output',
    );

    output = run('node', [cliPath, 'update', projectDir]);
    assertContains(output, 'Updated OSpec assets for', 'first update output');
    assertContains(output, 'update provenance:', 'first update provenance');

    output = run('node', [cliPath, 'update', projectDir]);
    assertContains(
      output,
      'Updated OSpec assets for',
      'repeated update output',
    );
    const updateProvenance = await fs.readJson(
      path.join(projectDir, '.ospec', 'update-provenance.json'),
    );
    if (
      updateProvenance.source !== 'ospec update' ||
      updateProvenance.ospecCliVersion !== packageJson.version ||
      !Array.isArray(updateProvenance.files) ||
      updateProvenance.files.length === 0
    ) {
      throw new Error(
        'Repeated update must retain current, non-empty provenance',
      );
    }

    output = run('node', [cliPath, 'queue', 'add', 'queued-smoke', projectDir]);

    assertContains(
      output,
      'Queued change queued-smoke created',
      'queue add output',
    );

    output = run('node', [cliPath, 'queue', 'status', projectDir]);

    assertContains(output, 'queued-smoke', 'queue status output');

    output = run('node', [cliPath, 'status', projectDir]);

    assertContains(output, 'Project Status', 'status output');

    output = run('node', [cliPath, 'docs', 'status', projectDir]);

    assertContains(output, 'Docs Status', 'docs status output');

    output = run('node', [cliPath, 'skills', 'status', projectDir]);

    assertContains(output, 'Skills Status', 'skills status output');

    output = run('node', [cliPath, 'index', 'check', projectDir]);

    assertContains(output, 'Index Status', 'index status output');

    // Use the goal workflow for the full-lifecycle smoke so the goal-only
    // artifacts (design.md, implementation-plan.md, task-graph.json) exist;
    // the classic change flow intentionally omits them.
    output = run('node', [
      cliPath,
      'goal',
      'release-smoke',
      projectDir,
      '--target',
      'codex',
      '--execution-model',
      'controller',
      '--harness-interactive',
      'true',
      '--native-subagents',
      'supported',
    ]);

    assertContains(
      output,
      'Change release-smoke created',
      'goal change output',
    );
    output = runExpectFailure('node', [
      cliPath,
      'new',
      'second-active',
      projectDir,
    ]);
    assertContains(
      output,
      `ospec progress "${path.join(projectDir, '.ospec', 'changes', 'active', 'release-smoke')}"`,
      'quoted progress suggestion',
    );
    assertContains(
      output,
      `ospec queue add second-active "${projectDir}"`,
      'quoted queue suggestion',
    );

    const featureDir = path.join(
      projectDir,
      '.ospec',
      'changes',
      'active',
      'release-smoke',
    );

    const statePath = path.join(featureDir, 'state.json');

    const proposalPath = path.join(featureDir, 'proposal.md');

    const designPath = path.join(featureDir, 'design.md');

    const implementationPlanPath = path.join(
      featureDir,
      'implementation-plan.md',
    );

    const tasksPath = path.join(featureDir, 'tasks.md');

    const verificationPath = path.join(featureDir, 'verification.md');

    const reviewPath = path.join(featureDir, 'review.md');

    const projectOverviewPath = path.join(
      projectDir,
      '.ospec',
      'docs',
      'project',
      'overview.md',
    );

    const activeOverviewLink = `[.ospec/docs/project/overview.md](${toPosixRelative(featureDir, projectOverviewPath)})`;

    assertContains(
      await fs.readFile(proposalPath, 'utf8'),
      activeOverviewLink,
      'proposal link',
    );

    const tasksContent = await fs.readFile(tasksPath, 'utf8');

    assertContains(tasksContent, activeOverviewLink, 'tasks link');

    assertContains(
      tasksContent,
      '- [ ] task-1 Implement the change',
      'tasks checklist format',
    );

    assertNotContains(
      tasksContent,
      '- [ ] 1.',
      'tasks hybrid checklist numbering',
    );

    assertContains(
      await fs.readFile(verificationPath, 'utf8'),
      activeOverviewLink,
      'verification link',
    );

    assertContains(
      await fs.readFile(reviewPath, 'utf8'),
      activeOverviewLink,
      'review link',
    );

    const state = await fs.readJson(statePath);

    state.status = 'ready_to_archive';

    state.current_step = 'ready_to_archive';

    state.completed = [
      'proposal_complete',
      'tasks_complete',
      'implementation_complete',
      'skill_updated',
      'index_regenerated',
      'verification_passed',
    ];

    state.pending = ['tests_passed', 'archived'];

    state.blocked_by = [];

    await fs.writeJson(statePath, state, { spaces: 2 });

    await fs.writeFile(
      tasksPath,
      (await fs.readFile(tasksPath, 'utf8')).replace(/- \[ \]/g, '- [x]'),
      'utf8',
    );

    await fs.writeFile(
      proposalPath,
      (await fs.readFile(proposalPath, 'utf8'))
        .replace(/\b(?:TBD|TODO)\b/g, 'Release smoke fixture')
        .replace(/待补充|未定|قيد التحديد/g, 'Release smoke fixture')
        .replace(/- \[ \]/g, '- [x]'),
      'utf8',
    );

    await fs.writeFile(
      designPath,
      (await fs.readFile(designPath, 'utf8'))
        .replace(/\b(?:TBD|TODO)\b/g, 'Release smoke fixture')
        .replace(/待补充|未定|قيد التحديد/g, 'Release smoke fixture')
        .replace(/- \[ \]/g, '- [x]'),
      'utf8',
    );

    await fs.writeFile(
      implementationPlanPath,
      (await fs.readFile(implementationPlanPath, 'utf8'))
        .replace(/\b(?:TBD|TODO)\b/g, 'Release smoke fixture')
        .replace(/待补充|未定|قيد التحديد/g, 'Release smoke fixture')
        .replace(/- \[ \]/g, '- [x]'),
      'utf8',
    );

    await fs.writeFile(
      verificationPath,
      (await fs.readFile(verificationPath, 'utf8')).replace(
        /- \[ \]/g,
        '- [x]',
      ),
      'utf8',
    );

    await writeCompletedReleaseSmokeArtifacts(featureDir, 'release-smoke');

    output = run('node', [cliPath, 'finalize', featureDir]);

    assertContains(output, 'Change finalized:', 'finalize output');

    const archivedFeatureDir = await findArchivedChangeDir(
      path.join(projectDir, '.ospec', 'changes', 'archived'),
      'release-smoke',
    );

    if (!archivedFeatureDir) {
      throw new Error('Expected release-smoke to be archived');
    }

    const archivedOverviewLink = `[.ospec/docs/project/overview.md](${toPosixRelative(archivedFeatureDir, projectOverviewPath)})`;

    assertContains(
      await fs.readFile(path.join(archivedFeatureDir, 'proposal.md'), 'utf8'),
      archivedOverviewLink,
      'archived proposal link',
    );

    assertContains(
      await fs.readFile(path.join(archivedFeatureDir, 'tasks.md'), 'utf8'),
      archivedOverviewLink,
      'archived tasks link',
    );

    assertContains(
      await fs.readFile(
        path.join(archivedFeatureDir, 'verification.md'),
        'utf8',
      ),
      archivedOverviewLink,
      'archived verification link',
    );

    const archivedReviewContent = await fs.readFile(
      path.join(archivedFeatureDir, 'review.md'),
      'utf8',
    );

    assertContains(
      archivedReviewContent,
      'review_source: artifacts/reviews/final-review.md',
      'archived review derivation marker',
    );

    assertContains(
      archivedReviewContent,
      'decision: APPROVED',
      'archived review decision',
    );

    output = run('node', [cliPath, 'queue', 'next', projectDir]);

    assertContains(
      output,
      'Activated next queued change: queued-smoke',
      'queue next output',
    );

    const activatedQueuedDir = path.join(
      projectDir,
      '.ospec',
      'changes',
      'active',
      'queued-smoke',
    );

    const queuedTasksContent = await fs.readFile(
      path.join(activatedQueuedDir, 'tasks.md'),
      'utf8',
    );
    assertContains(
      queuedTasksContent,
      '## Fast Task Checklist',
      'activated queued change compact checklist',
    );
    assertContains(
      queuedTasksContent,
      'documentation_impact',
      'activated queued change documentation contract',
    );
    for (const goalOnlyFile of ['design.md', 'implementation-plan.md']) {
      if (await fs.pathExists(path.join(activatedQueuedDir, goalOnlyFile))) {
        throw new Error(
          `Classic queued change must not create Goal file ${goalOnlyFile}`,
        );
      }
    }

    console.log('[release:smoke] all checks passed');
  } finally {
    await fs.remove(tempDir);
  }
}

main().catch((error) => {
  console.error(`[release:smoke] ${error.message}`);

  process.exit(1);
});
