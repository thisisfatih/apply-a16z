#!/usr/bin/env node
'use strict';

/**
 * bin/apply-a16z.js
 * Zero-dependency CLI wrapper for apply-a16z.
 * Works standalone in any terminal or alongside Claude Code / Cursor / Codex / Antigravity.
 */

const fs = require('fs');
const {
  loadState,
  getLocalStatePath,
  validateAnswers,
  computeMissingPersonalFields,
} = require('../scripts/state');
const { ingestRepository } = require('../scripts/ingest-repo');
const { generateDeck } = require('../scripts/generate-deck');
const { generateVideoStudio } = require('../scripts/generate-video-studio');
const { installPlatform, SUPPORTED_TARGETS } = require('../scripts/install-platform');

function printHelp() {
  console.log(`apply-a16z — Zero-friction a16z speedrun application toolkit

Usage:
  apply-a16z install <cursor|codex|agy|copilot|claude|all> [--scope project|user]
  apply-a16z ingest [repo-path] [--website <url>] [--csv <metrics.csv>] [--json]
  apply-a16z status
  apply-a16z check
  apply-a16z deck [--input <state.json>] [--out <path.html>]
  apply-a16z video [--input <state.json>] [--out <path.html>]
  apply-a16z help

All workspace state is stored locally in ./.apply-a16z/state.json.
Nothing leaves your machine.`);
}

function parseFlag(argv, flag) {
  const idx = argv.indexOf(flag);
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1];
  return '';
}

function cmdIngest(argv) {
  const websiteUrl = parseFlag(argv, '--website');
  const csvPath = parseFlag(argv, '--csv');
  const asJson = argv.includes('--json');
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--website' || argv[i] === '--csv') {
      i++;
    } else if (!argv[i].startsWith('--')) {
      positional.push(argv[i]);
    }
  }
  const repoPath = positional[0] || process.cwd();
  const { repoSummary, csvMetrics } = ingestRepository({ repoPath, websiteUrl, csvPath });

  if (asJson) {
    process.stdout.write(JSON.stringify({ repoSummary, csvMetrics }, null, 2) + '\n');
    return;
  }

  console.log(`Ingested: ${repoSummary.name}`);
  if (repoSummary.repoUrl) console.log(`  Repo:       ${repoSummary.repoUrl}`);
  if (repoSummary.homepage) console.log(`  Website:    ${repoSummary.homepage}`);
  if (repoSummary.stack.length) console.log(`  Stack:      ${repoSummary.stack.join(', ')}`);
  if (repoSummary.git.isGit) {
    console.log(
      `  Velocity:   ${repoSummary.git.commits30d} commits (30d) · ${repoSummary.git.totalCommits} total`
    );
  }
  if (csvMetrics) {
    console.log(`  CSV rows:   ${csvMetrics.rowCount}`);
  }
  console.log(`State saved: ${getLocalStatePath()}`);
}

function cmdStatus() {
  const statePath = getLocalStatePath();
  if (!fs.existsSync(statePath)) {
    console.log('No ./.apply-a16z/state.json found in this directory.');
    console.log('Run: apply-a16z ingest . --website https://yourstartup.com');
    return;
  }
  const state = loadState();
  const checks = validateAnswers(state);
  const missing = computeMissingPersonalFields(state);

  console.log(`Company:  ${state.company?.startup_name || '(unnamed)'}`);
  console.log(`Stage:    ${state.stage || 'ingest'}`);
  console.log(`Score:    ${state.scores?.overall != null ? `${state.scores.overall}/100 (${state.scores.verdict || ''})` : 'not scored yet'}`);
  console.log('');
  console.log('Text fields:');
  for (const c of checks) {
    const badge = c.ok ? 'OK  ' : 'WARN';
    const note = c.issues.length ? ` — ${c.issues.join(', ')}` : '';
    console.log(`  [${badge}] ${c.label}: ${c.chars}/${c.limit} chars${note}`);
  }
  console.log('');
  console.log(`Missing form-fill personal/company fields (${missing.length}):`);
  if (missing.length === 0) {
    console.log('  None — ready for /fill');
  } else {
    missing.slice(0, 12).forEach((m) => console.log(`  - ${m}`));
    if (missing.length > 12) console.log(`  ... and ${missing.length - 12} more`);
  }
  console.log('');
  console.log('Artifacts:');
  console.log(`  Deck HTML:    ${state.artifacts?.deckHtml || '(not generated — run: apply-a16z deck)'}`);
  console.log(`  Deck PDF:     ${state.artifacts?.deckPdf || '(export via Chrome/Playwright)'}`);
  console.log(`  Video Studio: ${state.artifacts?.videoStudioHtml || '(not generated — run: apply-a16z video)'}`);
}

function cmdCheck() {
  const statePath = getLocalStatePath();
  if (!fs.existsSync(statePath)) {
    console.error('FAIL: ./.apply-a16z/state.json not found');
    process.exit(1);
  }
  const state = loadState();
  const checks = validateAnswers(state);
  let failures = 0;
  for (const c of checks) {
    if (!c.ok) {
      console.error(`FAIL [${c.label}]: ${c.issues.join('; ')}`);
      failures++;
    } else {
      console.log(`OK   [${c.label}]: ${c.chars}/${c.limit} chars`);
    }
  }
  if (failures > 0) {
    process.exit(1);
  }
  console.log('All drafted text fields pass character-limit and forbidden-phrase checks.');
}

function cmdDeck(argv) {
  const inputPath = parseFlag(argv, '--input');
  const outPath = parseFlag(argv, '--out');
  const res = generateDeck({ inputPath, outPath });
  console.log(`Generated ${res.slideCount}-slide pitch deck: ${res.outPath}`);
  if (res.warnings.length) {
    console.log('Audit notes:');
    res.warnings.forEach((w) => console.log(`  - ${w}`));
  }
}

function cmdVideo(argv) {
  const inputPath = parseFlag(argv, '--input');
  const outPath = parseFlag(argv, '--out');
  const res = generateVideoStudio({ inputPath, outPath });
  console.log(`Generated founder video studio (${res.cueCount} cue cards): ${res.outPath}`);
  console.log('Reminder: speak on camera in your own voice (no AI voice or AI avatar).');
}

function cmdInstall(argv) {
  const scope = parseFlag(argv, '--scope');
  const target = argv.find((a) => !a.startsWith('--') && a !== scope);
  if (!target) {
    console.error(`Usage: apply-a16z install <${SUPPORTED_TARGETS.join('|')}> [--scope project|user]`);
    process.exit(1);
  }
  const results = installPlatform({ target, scope });
  for (const r of results) {
    if (r.manual) {
      console.log(`[${r.target}] Run in Claude Code:`);
      r.commands.forEach((c) => console.log(`  ${c}`));
    } else {
      console.log(`[${r.target}] Installed ${r.skillCount} skills (${r.scope} scope):`);
      r.paths.forEach((p) => console.log(`  - ${p}`));
    }
  }
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  switch (cmd) {
    case 'install':
      cmdInstall(rest);
      break;
    case 'ingest':
      cmdIngest(rest);
      break;
    case 'status':
      cmdStatus();
      break;
    case 'check':
      cmdCheck();
      break;
    case 'deck':
      cmdDeck(rest);
      break;
    case 'video':
      cmdVideo(rest);
      break;
    case 'help':
    case '--help':
    case '-h':
    case undefined:
      printHelp();
      break;
    default:
      console.error(`Unknown command: ${cmd}\n`);
      printHelp();
      process.exit(1);
  }
}

main();
