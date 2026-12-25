#!/usr/bin/env node
'use strict';

/**
 * install-platform.js
 * Installs apply-a16z natively for Cursor, OpenAI Codex, Antigravity (agy),
 * and GitHub Copilot (project or user scope), resolving ${CLAUDE_PLUGIN_ROOT}
 * paths in installed copies so every skill, doc, agent, and script works
 * out of the box with zero broken links. Zero npm dependencies.
 *
 * Usage:
 *   node scripts/install-platform.js <cursor|codex|agy|copilot|claude|all> [--scope project|user] [--cwd <dir>] [--home <dir>]
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const PKG_ROOT = path.resolve(__dirname, '..');
const SUPPORTED_TARGETS = ['cursor', 'codex', 'agy', 'copilot', 'claude', 'all'];

function copyDir(src, dest, rewriteRoot = null) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath, rewriteRoot);
    } else if (entry.isFile()) {
      if (rewriteRoot && /\.(md|mdc)$/i.test(entry.name)) {
        const content = fs.readFileSync(srcPath, 'utf8').replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, rewriteRoot);
        fs.writeFileSync(destPath, content, 'utf8');
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  }
}

function copyFileRewritten(src, dest, rewriteRoot = null) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (rewriteRoot && /\.(md|mdc)$/i.test(src)) {
    const content = fs.readFileSync(src, 'utf8').replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, rewriteRoot);
    fs.writeFileSync(dest, content, 'utf8');
  } else {
    fs.copyFileSync(src, dest);
  }
}

function installRuntimeBundle(bundleDir) {
  copyDir(path.join(PKG_ROOT, 'docs'), path.join(bundleDir, 'docs'));
  copyDir(path.join(PKG_ROOT, 'scripts'), path.join(bundleDir, 'scripts'));
  copyDir(path.join(PKG_ROOT, 'agents'), path.join(bundleDir, 'agents'), bundleDir);
}

function installSkillsTo(skillsDestDir, runtimeRoot) {
  const skillsSrc = path.join(PKG_ROOT, 'skills');
  const installed = [];
  for (const entry of fs.readdirSync(skillsSrc, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const srcDir = path.join(skillsSrc, entry.name);
    if (!fs.existsSync(path.join(srcDir, 'SKILL.md'))) continue;
    const destDir = path.join(skillsDestDir, entry.name);
    copyDir(srcDir, destDir, runtimeRoot);
    installed.push(entry.name);
  }
  return installed;
}

function installCursor({ scope, cwd, homeDir }) {
  const baseDir = scope === 'user' ? path.join(homeDir, '.cursor') : path.join(cwd, '.cursor');
  const bundleDir = path.join(baseDir, 'apply-a16z');
  const skillsDir = path.join(baseDir, 'skills');
  const ruleDest = path.join(baseDir, 'rules', 'apply-a16z.mdc');

  installRuntimeBundle(bundleDir);
  const skills = installSkillsTo(skillsDir, bundleDir);
  copyFileRewritten(path.join(PKG_ROOT, '.cursor', 'rules', 'apply-a16z.mdc'), ruleDest, bundleDir);

  return {
    target: 'cursor',
    scope,
    paths: [ruleDest, skillsDir, bundleDir],
    skillCount: skills.length,
  };
}

function installCodex({ scope, cwd, homeDir }) {
  const baseDir = scope === 'project' ? path.join(cwd, '.agents') : path.join(homeDir, '.agents');
  const bundleDir = path.join(baseDir, 'apply-a16z');
  const skillsDir = path.join(baseDir, 'skills');

  installRuntimeBundle(bundleDir);
  const skills = installSkillsTo(skillsDir, bundleDir);

  const paths = [skillsDir, bundleDir];
  if (scope === 'project') {
    const agentsFile = path.join(cwd, 'AGENTS.md');
    if (!fs.existsSync(agentsFile)) {
      copyFileRewritten(path.join(PKG_ROOT, 'AGENTS.md'), agentsFile, bundleDir);
      paths.push(agentsFile);
    }
  }

  return {
    target: 'codex',
    scope,
    paths,
    skillCount: skills.length,
  };
}

function installAgy({ scope, cwd, homeDir }) {
  const pluginDir =
    scope === 'project'
      ? path.join(cwd, '.agents', 'plugins', 'apply-a16z')
      : path.join(homeDir, '.gemini', 'config', 'plugins', 'apply-a16z');

  installRuntimeBundle(pluginDir);
  const skills = installSkillsTo(path.join(pluginDir, 'skills'), pluginDir);
  copyFileRewritten(path.join(PKG_ROOT, 'plugin.json'), path.join(pluginDir, 'plugin.json'));
  copyFileRewritten(path.join(PKG_ROOT, 'hooks.json'), path.join(pluginDir, 'hooks.json'));
  copyDir(path.join(PKG_ROOT, 'hooks', 'scripts'), path.join(pluginDir, 'hooks', 'scripts'));
  copyFileRewritten(
    path.join(PKG_ROOT, 'rules', 'AGENTS.md'),
    path.join(pluginDir, 'rules', 'AGENTS.md'),
    pluginDir
  );

  return {
    target: 'agy',
    scope,
    paths: [pluginDir],
    skillCount: skills.length,
  };
}

function installCopilot({ scope, cwd, homeDir }) {
  if (scope === 'user') {
    const baseDir = path.join(homeDir, '.copilot');
    const bundleDir = path.join(baseDir, 'apply-a16z');
    const skillsDir = path.join(baseDir, 'skills');
    installRuntimeBundle(bundleDir);
    const skills = installSkillsTo(skillsDir, bundleDir);
    return {
      target: 'copilot',
      scope,
      paths: [skillsDir, bundleDir],
      skillCount: skills.length,
    };
  }

  const ghDir = path.join(cwd, '.github');
  const bundleDir = path.join(ghDir, 'apply-a16z');
  const skillsDir = path.join(ghDir, 'skills');
  const agentDest = path.join(ghDir, 'agents', 'apply-a16z.agent.md');
  const instrDest = path.join(ghDir, 'instructions', 'apply-a16z.instructions.md');

  installRuntimeBundle(bundleDir);
  const skills = installSkillsTo(skillsDir, bundleDir);
  copyFileRewritten(path.join(PKG_ROOT, '.github', 'agents', 'apply-a16z.agent.md'), agentDest, bundleDir);

  // Use scoped .github/instructions/ so we never overwrite a founder's existing copilot-instructions.md
  fs.mkdirSync(path.dirname(instrDest), { recursive: true });
  const rawCopilotInstr = fs
    .readFileSync(path.join(PKG_ROOT, '.github', 'copilot-instructions.md'), 'utf8')
    .replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, bundleDir);
  const withFrontmatter = `---\napplyTo: "**"\n---\n\n${rawCopilotInstr}`;
  fs.writeFileSync(instrDest, withFrontmatter, 'utf8');

  return {
    target: 'copilot',
    scope,
    paths: [instrDest, agentDest, skillsDir, bundleDir],
    skillCount: skills.length,
  };
}

function installPlatform({ target, scope = '', cwd = process.cwd(), homeDir = os.homedir() }) {
  const normalized = String(target || '').toLowerCase().trim();
  if (!SUPPORTED_TARGETS.includes(normalized)) {
    throw new Error(`Unsupported target "${target}". Choose one of: ${SUPPORTED_TARGETS.join(', ')}`);
  }

  if (normalized === 'claude') {
    return [
      {
        target: 'claude',
        scope: 'user',
        manual: true,
        commands: [
          'claude plugin marketplace add thisisfatih/apply-a16z',
          'claude plugin install apply-a16z@apply-a16z',
        ],
      },
    ];
  }

  if (normalized === 'all') {
    return [
      installCursor({ scope: scope || 'project', cwd, homeDir }),
      installCodex({ scope: scope || 'user', cwd, homeDir }),
      installAgy({ scope: scope || 'user', cwd, homeDir }),
      installCopilot({ scope: scope || 'project', cwd, homeDir }),
    ];
  }

  switch (normalized) {
    case 'cursor':
      return [installCursor({ scope: scope || 'project', cwd, homeDir })];
    case 'codex':
      return [installCodex({ scope: scope || 'user', cwd, homeDir })];
    case 'agy':
      return [installAgy({ scope: scope || 'user', cwd, homeDir })];
    case 'copilot':
      return [installCopilot({ scope: scope || 'project', cwd, homeDir })];
    default:
      throw new Error(`Unhandled target: ${normalized}`);
  }
}

function parseArgs(argv) {
  const opts = { target: '', scope: '', cwd: process.cwd(), homeDir: os.homedir() };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--scope' && argv[i + 1]) opts.scope = argv[++i];
    else if (argv[i] === '--cwd' && argv[i + 1]) opts.cwd = path.resolve(argv[++i]);
    else if (argv[i] === '--home' && argv[i + 1]) opts.homeDir = path.resolve(argv[++i]);
    else if (!argv[i].startsWith('--') && !opts.target) opts.target = argv[i];
  }
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.target) {
    console.error(`Usage: node scripts/install-platform.js <${SUPPORTED_TARGETS.join('|')}> [--scope project|user]`);
    process.exit(1);
  }
  try {
    const results = installPlatform(opts);
    for (const r of results) {
      if (r.manual) {
        console.log(`[${r.target}] Run in Claude Code:`);
        r.commands.forEach((c) => console.log(`  ${c}`));
      } else {
        console.log(`[${r.target}] Installed ${r.skillCount} skills (${r.scope} scope):`);
        r.paths.forEach((p) => console.log(`  - ${p}`));
      }
    }
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

module.exports = { installPlatform, SUPPORTED_TARGETS };
