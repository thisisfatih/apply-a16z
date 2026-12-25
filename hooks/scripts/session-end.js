#!/usr/bin/env node
'use strict';

/**
 * session-end.js
 * Runs at Stop for both Claude Code (default plain-text stdout) and
 * Antigravity / agy (--agy flag, reads workspace cwd from stdin JSON and emits
 * strict camelCase Stop protojson).
 * Syncs workspace state (./.apply-a16z/state.json) to ~/.apply-a16z/progress.json.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const isAgy = process.argv.includes('--agy');
const PROGRESS_DIR = path.join(os.homedir(), '.apply-a16z');
const PROGRESS_FILE = path.join(PROGRESS_DIR, 'progress.json');

function readAgyStdinCwd() {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    if (!raw) return process.cwd();
    const payload = JSON.parse(raw);
    return payload.cwd || (Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]) || process.cwd();
  } catch {
    return process.cwd();
  }
}

function ensureProgressDir() {
  if (!fs.existsSync(PROGRESS_DIR)) {
    fs.mkdirSync(PROGRESS_DIR, { recursive: true });
  }
}

function writeProgress(payload) {
  ensureProgressDir();
  payload.savedAt = new Date().toISOString();
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(payload, null, 2));
}

function finish(message) {
  if (isAgy) {
    process.stdout.write(JSON.stringify({ decision: 'allow' }) + '\n');
  } else if (message) {
    process.stdout.write(message + '\n');
  }
}

const workspaceDir = isAgy ? readAgyStdinCwd() : process.cwd();
const localStateFile = path.join(workspaceDir, '.apply-a16z', 'state.json');

if (fs.existsSync(localStateFile)) {
  try {
    const local = JSON.parse(fs.readFileSync(localStateFile, 'utf8'));
    writeProgress({
      workspace: workspaceDir,
      company: local.company?.startup_name || '',
      stage: local.stage || 'ingest',
      completedFields: local.completedFields || [],
      draftedFields: local.draftedFields || [],
      pendingFields: local.pendingFields || [],
      totalFields: local.totalFields || 5,
      overallScore: local.scores?.overall ?? null,
    });
    finish('[apply-a16z] Application state synced to progress cache.');
    process.exit(0);
  } catch {
    finish('[apply-a16z] Warning: could not read ./.apply-a16z/state.json.');
    process.exit(0);
  }
}

const envState = process.env.CLAUDE_APPLICATION_STATE;
if (envState) {
  try {
    const parsed = JSON.parse(envState);
    writeProgress(parsed);
    finish('[apply-a16z] Application progress saved.');
  } catch {
    finish('[apply-a16z] Warning: could not parse application state — progress not saved.');
  }
} else {
  finish('[apply-a16z] No application state to save.');
}
