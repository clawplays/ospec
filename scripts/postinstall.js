#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

function isGlobalInstall() {
  return process.env.npm_config_global === 'true';
}

function shouldSkip() {
  if (!isGlobalInstall()) {
    return true;
  }

  if (process.env.CI === 'true') {
    return true;
  }

  if (process.env.OSPEC_SKIP_POSTINSTALL === '1') {
    return true;
  }

  return false;
}

function loadSkillCommand() {
  const distPath = path.join(__dirname, '..', 'dist', 'commands', 'SkillCommand.js');
  if (!fs.existsSync(distPath)) {
    throw new Error(`Missing built CLI module: ${distPath}`);
  }
  const { SkillCommand, MANAGED_SKILLS, MANAGED_PROVIDERS } = require(distPath);
  return {
    skillCommand: new SkillCommand(),
    managedSkills: MANAGED_SKILLS,
    managedProviders: MANAGED_PROVIDERS,
  };
}

async function main() {
  if (shouldSkip()) {
    return;
  }

  try {
    const { skillCommand, managedSkills, managedProviders } = loadSkillCommand();

    for (const skillName of managedSkills) {
      for (const provider of managedProviders) {
        try {
          const result = await skillCommand.installSkill(provider, skillName);
          console.log(
            `[ospec] synced ${result.providerLabel} skill ${result.skillName} -> ${result.targetDir}`,
          );
        } catch {
          // Best-effort per provider across Windows / macOS / Linux
        }
      }
    }

    const cleanup = await skillCommand.cleanupLegacyPluginSkills();
    if (cleanup.removedPaths.length > 0) {
      console.log(
        `[ospec] removed ${cleanup.removedPaths.length} stale legacy plugin skill(s)`,
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[ospec] postinstall global skill sync skipped: ${message}`);
    console.warn(
      '[ospec] Tip: run `ospec skill install --all` to sync Ospec 3.0 skills manually.',
    );
  }
}

if (require.main === module) {
  void main();
}

module.exports = {
  isGlobalInstall,
  main,
  shouldSkip,
};
