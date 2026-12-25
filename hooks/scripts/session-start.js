#!/usr/bin/env node
'use strict';

/**
 * session-start.js
 * Runs at SessionStart for both Claude Code (default plain-text stdout) and
 * Antigravity / agy (--agy flag, reads workspace cwd from stdin JSON and emits
 * strict camelCase SessionStart protojson).
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const isAgy = process.argv.includes('--agy');
const PROGRESS_DIR = path.join(os.homedir(), '.apply-a16z');
const PROGRESS_FILE = path.join(PROGRESS_DIR, 'progress.json');

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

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

function emitMessage(msg, silentWhenEmpty = false) {
  if (isAgy) {
    if (!msg && silentWhenEmpty) {
      process.stdout.write('{}\n');
      return;
    }
    process.stdout.write(
      JSON.stringify({
        injectSteps: [
          {
            systemMessage: {
              systemMessage: msg,
            },
          },
        ],
      }) + '\n'
    );
  } else if (msg) {
    process.stdout.write(msg + '\n');
  }
}

const workspaceDir = isAgy ? readAgyStdinCwd() : process.cwd();
const localStateFile = path.join(workspaceDir, '.apply-a16z', 'state.json');

const localState = readJsonSafe(localStateFile);
if (localState) {
  const company = localState.company?.startup_name || 'unnamed startup';
  const stage = localState.stage || 'ingest';
  const completed = localState.completedFields?.length ?? 0;
  const total = localState.totalFields ?? 5;
  const lastSaved = localState.updatedAt ? new Date(localState.updatedAt).toLocaleString() : 'unknown';
  emitMessage(
    `[apply-a16z] Resumed "${company}" from ./.apply-a16z/state.json (stage: ${stage}, ` +
    `completed: ${completed}/${total}, last saved: ${lastSaved}). ` +
    `Run /apply to continue, /deck for slides, /video for recording studio, /score to evaluate, or /fill to auto-fill.`
  );
  process.exit(0);
}

if (isAgy) {
  // Stay silent in unrelated workspaces when installed globally in Antigravity
  emitMessage('', true);
  process.exit(0);
}

const globalProgress = readJsonSafe(PROGRESS_FILE);
if (globalProgress) {
  const lastSaved = globalProgress.savedAt ? new Date(globalProgress.savedAt).toLocaleString() : 'unknown';
  emitMessage(
    `[apply-a16z] Resumed application in progress (last saved: ${lastSaved}). ` +
    `Completed fields: ${globalProgress.completedFields?.length ?? 0} / ${globalProgress.totalFields ?? 5}. ` +
    `Run /apply to continue or /score to evaluate current draft.`
  );
} else {
  emitMessage(
    `[apply-a16z] No application in progress. Run /apply <repo-or-website> to auto-ingest and start your a16z speedrun application.`
  );
}
