/**
 * validate-plugin-json.js
 * Validates all platform plugin manifests (Claude Code, Cursor, Codex,
 * Antigravity, GitHub Copilot, and package.json) and ensures versions stay in sync.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

const JSON_MANIFESTS = [
  { rel: '.claude-plugin/plugin.json', required: ['name', 'version', 'description'] },
  { rel: 'plugin.json', required: ['name', 'version', 'description'] },
  { rel: '.cursor-plugin/plugin.json', required: ['name', 'version', 'description', 'rules', 'skills'] },
  { rel: '.codex-plugin/plugin.json', required: ['name', 'version', 'description', 'skills'] },
  { rel: '.antigravity-plugin/plugin.json', required: ['name', 'version', 'description'] },
  { rel: 'package.json', required: ['name', 'version', 'description', 'bin'] },
];

const REQUIRED_FILES = [
  'AGENTS.md',
  'hooks.json',
  'rules/AGENTS.md',
  '.cursor/rules/apply-a16z.mdc',
  '.github/copilot-instructions.md',
  '.github/agents/apply-a16z.agent.md',
];

let errors = 0;

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  errors++;
}

const versions = new Map();

for (const item of JSON_MANIFESTS) {
  const fullPath = path.join(ROOT, item.rel);
  if (!fs.existsSync(fullPath)) {
    fail(`${item.rel} not found`);
    continue;
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (e) {
    fail(`${item.rel} is not valid JSON: ${e.message}`);
    continue;
  }

  for (const field of item.required) {
    if (parsed[field] === undefined || parsed[field] === '') {
      fail(`${item.rel} missing required field: "${field}"`);
    }
  }

  if (parsed.version) {
    if (!/^\d+\.\d+\.\d+/.test(parsed.version)) {
      fail(`${item.rel} version "${parsed.version}" does not look like semver`);
    } else {
      versions.set(item.rel, parsed.version);
    }
  }
}

// Marketplace manifest check
const mktPath = path.join(ROOT, '.claude-plugin', 'marketplace.json');
if (fs.existsSync(mktPath)) {
  try {
    const mkt = JSON.parse(fs.readFileSync(mktPath, 'utf8'));
    const entry = mkt.plugins?.[0];
    if (entry?.version) versions.set('.claude-plugin/marketplace.json', entry.version);
  } catch (e) {
    fail(`.claude-plugin/marketplace.json invalid JSON: ${e.message}`);
  }
}

// README badge version check
const readmePath = path.join(ROOT, 'README.md');
if (fs.existsSync(readmePath)) {
  const readme = fs.readFileSync(readmePath, 'utf8');
  const m = readme.match(/version-(\d+\.\d+\.\d+)-green/);
  if (!m) fail('README.md missing version badge');
  else versions.set('README.md', m[1]);
}

// Verify all versions match
const uniqueVersions = new Set(versions.values());
if (uniqueVersions.size > 1) {
  const detail = Array.from(versions.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
  fail(`Version mismatch across manifests: ${detail}`);
}

// Verify root hooks.json is valid Antigravity schema JSON
const agyHooksPath = path.join(ROOT, 'hooks.json');
if (fs.existsSync(agyHooksPath)) {
  try {
    const h = JSON.parse(fs.readFileSync(agyHooksPath, 'utf8'));
    if (!h['apply-a16z-session']?.SessionStart || !h['apply-a16z-session']?.Stop) {
      fail('hooks.json missing apply-a16z-session SessionStart/Stop handlers');
    }
  } catch (e) {
    fail(`hooks.json invalid JSON: ${e.message}`);
  }
}

for (const rel of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    fail(`Missing required platform file: ${rel}`);
  }
}

if (errors === 0) {
  console.log(`OK: all ${JSON_MANIFESTS.length} manifests and platform files are valid (v${Array.from(uniqueVersions)[0]})`);
} else {
  process.exit(1);
}
