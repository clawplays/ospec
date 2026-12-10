#!/usr/bin/env node

const nodeFs = require('fs');
const fsp = require('fs/promises');
const net = require('net');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const cliPath = path.join(rootDir, 'dist', 'cli.js');
const packageJson = require(path.join(rootDir, 'package.json'));

let smokeEnv = null;

async function pathExists(targetPath) {
  try {
    await fsp.access(targetPath, nodeFs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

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

function runJson(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || rootDir,
    env: options.env || smokeEnv || process.env,
    encoding: 'utf8',
    shell: options.shell ?? false,
  });
  if (result.status !== 0) {
    const combined = `${result.stdout || ''}${result.stderr || ''}`.trim();
    throw new Error(`Command failed: ${command} ${args.join(' ')}\n${combined}`);
  }
  return JSON.parse((result.stdout || '').trim());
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

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const address = srv.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function main() {
  const tempDir = await fsp.mkdtemp(
    path.join(os.tmpdir(), 'ospec-release-smoke-'),
  );
  const agentHomeDir = path.join(tempDir, 'agent-home');
  const spillDir = path.join(tempDir, 'spill');

  // Sandbox ALL harness homes & OSPEC_HOME so verification never mutates the host machine.
  smokeEnv = {
    ...process.env,
    CLAUDE_HOME: path.join(agentHomeDir, '.claude'),
    CODEX_HOME: path.join(agentHomeDir, '.codex'),
    AGY_HOME: path.join(agentHomeDir, '.gemini', 'config'),
    CURSOR_HOME: path.join(agentHomeDir, '.cursor'),
    OSPEC_HOME: path.join(agentHomeDir, '.ospec'),
    OSPEC_SPILL_ROOT: spillDir,
  };

  let startedPort = null;

  try {
    console.log(`[release:smoke] using temp dir: ${tempDir}`);
    console.log(`[release:smoke] agent & ospec home sandboxed at: ${agentHomeDir}`);

    // 1. Publication content scan
    let output = run('node', [
      path.join(rootDir, 'scripts', 'release-content-scan.js'),
    ]);
    assertContains(output, '[release:scan] scanned', 'release scan output');

    // 2. Root CLI help, version, and pure-3.0 package check
    output = run('node', [cliPath, '--version']);
    assertContains(output, `OSpec CLI v${packageJson.version}`, 'version output');

    output = run('node', [cliPath, '--help']);
    assertContains(output, `OSpec CLI v${packageJson.version}`, 'root help');
    assertContains(output, 'connect [ospec-url]', 'root help connect');
    assertContains(output, 'plan <change|spec|stage|task|batch|waves|archive>', 'root help plan');
    assertNotContains(output, '--legacy', 'root help legacy removal');

    // Verify 2.x legacy commands are cleanly removed
    const removedFailure = runExpectFailure('node', [cliPath, 'loop']);
    assertContains(removedFailure, 'Unknown command: loop', 'removed 2.x loop command');

    // Verify library entrypoint loads cleanly without 2.x services
    const sdkKeys = run('node', [
      '-e',
      'const m = require("./dist/index.js"); console.log(Object.keys(m).sort().join(","));',
    ]);
    assertContains(sdkKeys, 'WorkbenchCommand', 'SDK WorkbenchCommand export');
    assertContains(sdkKeys, 'BridgeCommand', 'SDK BridgeCommand export');
    assertContains(sdkKeys, 'KbCommand', 'SDK KbCommand export');

    output = runNpm(['pack', '--dry-run']);
    assertContains(output, 'SKILL.md', 'npm pack contents');
    assertContains(output, 'skill.yaml', 'npm pack contents');
    assertContains(output, 'agents/openai.yaml', 'npm pack contents');
    assertContains(output, 'dist/workbench-app/server.mjs', 'npm pack workbench server');
    assertNotContains(output, 'TaskGraphExecutionService', 'npm pack excludes 2.x services');
    assertNotContains(output, 'ospec-goal', 'npm pack excludes 2.x skills');

    // 3. Help contracts across all 3.0 subcommands
    for (const topic of ['init', 'connect', 'clone', 'plan', 'work', 'kb', 'mcp', 'bridge', 'server', 'skill', 'status']) {
      output = run('node', [cliPath, topic, '--help']);
      assertContains(output, 'ospec', `${topic} help`);
    }

    // 4. Multi-harness global skill install, check & status (--all + explicit dir)
    const explicitCodexDir = path.join(tempDir, 'codex-workbench-skill');
    output = run('node', [cliPath, 'skill', 'install', explicitCodexDir]);
    assertContains(output, 'Installed ospec Codex skill: ospec-workbench', 'codex skill install');
    output = run('node', [cliPath, 'skill', 'status', explicitCodexDir]);
    assertContains(output, 'In sync: yes', 'codex skill status');
    output = run('node', [cliPath, 'skill', 'check', explicitCodexDir]);
    assertContains(output, 'Status: PASS', 'codex skill check');

    output = run('node', [cliPath, 'skill', 'install', '--all']);
    assertContains(output, 'Claude Code', 'install --all claude');
    assertContains(output, 'Antigravity', 'install --all agy');
    assertContains(output, 'Cursor', 'install --all cursor');

    output = run('node', [cliPath, 'skill', 'status', '--all']);
    assertContains(output, '✓ in-sync', 'status --all in-sync');
    assertNotContains(output, 'out-of-sync', 'status --all zero drift');

    // Verify Claude/Agy packages omit Codex-only skill.yaml
    if (await pathExists(path.join(smokeEnv.CLAUDE_HOME, 'skills', 'ospec-workbench', 'skill.yaml'))) {
      throw new Error('Claude skill package should not include skill.yaml');
    }

    // 5. Ospec 3.0 Project Init, 4-Layer KB Scan, Locate, Audit & Cross-Workflow Migrate
    const projectDir = path.join(tempDir, 'project with spaces');
    await fsp.mkdir(path.join(projectDir, 'src', 'core'), { recursive: true });
    await fsp.writeFile(
      path.join(projectDir, 'package.json'),
      JSON.stringify({ name: 'demo-app', version: '1.0.0', scripts: { test: 'node -e "process.exit(0)"' } }, null, 2),
      'utf8',
    );
    await fsp.writeFile(
      path.join(projectDir, 'src', 'core', 'engine.ts'),
      'export function runEngine() { return "ok"; }\n',
      'utf8',
    );
    await fsp.writeFile(
      path.join(projectDir, 'CLAUDE.md'),
      '# Engineering Rules\n\n- Always run unit tests before merge.\n',
      'utf8',
    );

    output = run('node', [
      cliPath,
      'init',
      projectDir,
      '--name',
      'Smoke SaaS',
      '--industry',
      'saas',
      '--tech-stack',
      'node,typescript',
    ]);
    assertContains(output, 'Ospec 3.0 project initialized', 'init output');
    if (!(await pathExists(path.join(projectDir, '.ospec', 'project.json')))) {
      throw new Error('Expected .ospec/project.json after ospec init');
    }

    const auditJson = runJson('node', [cliPath, 'kb', 'audit', '--path', projectDir, '--json']);
    if (typeof auditJson.coveragePercent !== 'number' || auditJson.coveragePercent < 100) {
      throw new Error(`Expected 100% KB coverage on sample project, got ${auditJson.coveragePercent}`);
    }

    const locateJson = runJson('node', [cliPath, 'kb', 'locate', '--file', 'src/core/engine.ts', '--path', projectDir, '--json']);
    if (!Array.isArray(locateJson.alwaysReadDocs) || locateJson.alwaysReadDocs.length === 0) {
      throw new Error('Expected L0 alwaysReadDocs from ospec kb locate');
    }

    const migratePreview = runJson('node', [cliPath, 'kb', 'migrate', '--path', projectDir, '--json']);
    if (!Array.isArray(migratePreview.detectedWorkflows) || !migratePreview.detectedWorkflows.includes('claude')) {
      throw new Error('Expected ospec kb migrate to detect CLAUDE.md');
    }

    const unboundStatus = runJson('node', [cliPath, 'status', projectDir, '--json']);
    if (unboundStatus.bound !== false || unboundStatus.kbCoveragePercent !== 100) {
      throw new Error('Expected unbound ospec status to report local 4-layer KB coverage');
    }

    // 6. Live Local Workbench Daemon + Connect + Spec/Change Plan + Claim/Done E2E (when Node >= 22.5)
    const { checkNodeSqliteSupport } = require(path.join(rootDir, 'dist', 'workbench', 'config.js'));
    if (checkNodeSqliteSupport().supported) {
      startedPort = await findFreePort();
      const dbPath = path.join(tempDir, 'smoke-workbench.db');
      const srvJson = runJson('node', [
        cliPath,
        'server',
        'start',
        '--port',
        String(startedPort),
        '--db',
        dbPath,
        '--json',
      ]);
      if (!srvJson.running) {
        throw new Error('Expected ospec server start --json to report running=true');
      }

      const wbUrl = `http://127.0.0.1:${startedPort}`;
      const connJson = runJson('node', [
        cliPath,
        'connect',
        wbUrl,
        '--path',
        projectDir,
        '--name',
        'Smoke SaaS',
        '--industry',
        'saas',
        '--json',
      ]);
      if (!connJson.connected || !connJson.project?.id) {
        throw new Error('Expected ospec connect to bind project to local Workbench');
      }

      const changeJson = runJson(
        'node',
        [
          cliPath,
          'plan',
          'change',
          'Add engine health endpoint',
          '--affects',
          'src/core/engine.ts',
          '--verify',
          'npm test',
          '--json',
        ],
        { cwd: projectDir },
      );
      if (!changeJson.task?.id) {
        throw new Error('Expected ospec plan change to create a task');
      }

      const wavesJson = runJson('node', [cliPath, 'plan', 'waves', '--json'], { cwd: projectDir });
      if (!Array.isArray(wavesJson.waves)) {
        throw new Error('Expected ospec plan waves to return topological waves');
      }

      const radarJson = runJson('node', [cliPath, 'work', 'radar', '--json'], { cwd: projectDir });
      if (typeof radarJson.collisionCount !== 'number') {
        throw new Error('Expected ospec work radar to return collision metrics');
      }

      const boundStatus = runJson('node', [cliPath, 'status', projectDir, '--json']);
      if (!boundStatus.bound || !boundStatus.reachable) {
        throw new Error('Expected bound ospec status to report reachable=true');
      }

      runJson('node', [cliPath, 'server', 'stop', '--port', String(startedPort), '--json']);
      startedPort = null;
    }

    console.log('[release:smoke] all pure Ospec 3.0 smoke checks passed!');
  } finally {
    if (startedPort !== null) {
      try {
        run('node', [cliPath, 'server', 'stop', '--port', String(startedPort)]);
      } catch {
        // best-effort cleanup
      }
    }
    await fsp.rm(tempDir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(`[release:smoke] ${error.message}`);
  process.exit(1);
});
