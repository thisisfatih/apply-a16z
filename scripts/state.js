#!/usr/bin/env node
'use strict';

/**
 * state.js
 * Shared zero-dependency state manager for apply-a16z.
 * Stores structured application state in ./.apply-a16z/state.json and mirrors
 * session progress to ~/.apply-a16z/progress.json so /apply, /score, /sharpen,
 * /deck, /video, and /fill share a single source of truth across sessions.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const LOCAL_DIR_NAME = '.apply-a16z';
const LOCAL_STATE_NAME = 'state.json';
const GLOBAL_PROGRESS_DIR = path.join(os.homedir(), '.apply-a16z');
const GLOBAL_PROGRESS_FILE = path.join(GLOBAL_PROGRESS_DIR, 'progress.json');

const FIELD_LIMITS = {
  one_liner: 100,
  startup_description: 800,
  team_description: 1000,
  founder_experience: 1000,
  traction_notes: 1000,
  anything_else: 1000,
};

const FORBIDDEN_PHRASES = [
  'passionate',
  'leverage',
  'game-changing',
  'game-changer',
  'world-class',
  'synergy',
  'unique opportunity',
  'innovative solution',
  'streamline workflows',
];

function createEmptyState() {
  return {
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    stage: 'ingest',
    sources: {
      repoPath: null,
      repoUrl: null,
      websiteUrl: null,
      cvPath: null,
      priorAppPath: null,
      deckPath: null,
      metricFiles: [],
    },
    ingested: {
      repo: null,
      website: null,
      metrics: null,
      footprint: null,
    },
    company: {
      startup_name: '',
      primary_category: '',
      secondary_category: [],
      founded_year: '',
      founded_month: '',
      company_website: '',
      build_country: '',
      build_city: '',
      relocate_to_sf: null,
      fulltime_status: '',
      founder_count: null,
      total_fte: null,
      launch_year: '',
      launch_month: '',
      discovery_source: '',
      discovery_detail: '',
    },
    founders: [],
    answers: {
      one_liner: '',
      startup_description: '',
      team_description: '',
      traction_notes: '',
      anything_else: '',
    },
    earnedSecret: {
      statement: '',
      evidence: [],
      moat: '',
    },
    traction: {
      arr: null,
      acv: null,
      ndr: null,
      revenue_growth: null,
      dau: null,
      wau: null,
      mau: null,
      user_growth: null,
      d1: null,
      d7: null,
      d30: null,
      m1: null,
      preRevenueProof: [],
      timeline: [],
    },
    funding: {
      total_raised: null,
      post_money: null,
      last_round_date: '',
      burn_rate: null,
      runway: null,
      investors: [],
      activeRound: null,
    },
    referral: {
      name: '',
      email: '',
      linkedin: '',
    },
    deck: {
      market: {
        buyerSegment: '',
        buyerCount: '',
        acv: '',
        bottomUpTotal: '',
        expansionPath: '',
      },
      competitors: [],
      screenshots: [],
      whyNow: '',
      next12Weeks: [],
    },
    video: {
      talkingPoints: [],
      targetSeconds: 90,
      recordedPath: '',
      demoCapturePath: '',
    },
    scores: {
      founder_experience: null,
      team_description: null,
      startup_description: null,
      one_liner: null,
      momentum: null,
      overall: null,
      verdict: '',
    },
    artifacts: {
      deckHtml: '',
      deckPdf: '',
      videoStudioHtml: '',
      exportMd: '',
      exportTxt: '',
      exportJson: '',
    },
    completedFields: [],
    draftedFields: [],
    pendingFields: [
      'founder-experience',
      'team-description',
      'startup-description',
      'one-liner',
      'traction-notes',
    ],
    totalFields: 5,
  };
}

function getLocalStatePath(cwd = process.cwd()) {
  return path.join(cwd, LOCAL_DIR_NAME, LOCAL_STATE_NAME);
}

function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return source !== undefined ? source : target;
  }
  const out = { ...target };
  for (const key of Object.keys(source)) {
    const val = source[key];
    if (
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      out[key] = deepMerge(target[key], val);
    } else if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

function loadState(cwd = process.cwd()) {
  const statePath = getLocalStatePath(cwd);
  const base = createEmptyState();
  if (!fs.existsSync(statePath)) {
    return base;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    return deepMerge(base, raw);
  } catch {
    return base;
  }
}

function syncGlobalProgress(state, cwd = process.cwd()) {
  try {
    if (!fs.existsSync(GLOBAL_PROGRESS_DIR)) {
      fs.mkdirSync(GLOBAL_PROGRESS_DIR, { recursive: true });
    }
    const summary = {
      savedAt: state.updatedAt || new Date().toISOString(),
      workspace: cwd,
      company: state.company?.startup_name || '',
      stage: state.stage || 'ingest',
      completedFields: state.completedFields || [],
      draftedFields: state.draftedFields || [],
      pendingFields: state.pendingFields || [],
      totalFields: state.totalFields || 5,
      overallScore: state.scores?.overall ?? null,
    };
    fs.writeFileSync(GLOBAL_PROGRESS_FILE, JSON.stringify(summary, null, 2));
  } catch {
    // Non-fatal if home dir is read-only (e.g. restricted sandbox)
  }
}

function saveState(state, cwd = process.cwd()) {
  const statePath = getLocalStatePath(cwd);
  const dir = path.dirname(statePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const merged = deepMerge(createEmptyState(), state);
  merged.updatedAt = new Date().toISOString();
  fs.writeFileSync(statePath, JSON.stringify(merged, null, 2));
  syncGlobalProgress(merged, cwd);
  return merged;
}

function checkTextField(label, text, limit) {
  const value = String(text || '').trim();
  const chars = [...value].length;
  const issues = [];
  if (!value) {
    issues.push('empty');
  }
  if (limit && chars > limit) {
    issues.push(`over limit (${chars}/${limit} chars)`);
  }
  const lower = value.toLowerCase();
  for (const phrase of FORBIDDEN_PHRASES) {
    const regex = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lower)) {
      issues.push(`forbidden phrase: "${phrase}"`);
    }
  }
  return { label, chars, limit, ok: issues.length === 0, issues };
}

function validateAnswers(state) {
  const results = [
    checkTextField('One-liner', state.answers?.one_liner, FIELD_LIMITS.one_liner),
    checkTextField('Startup description', state.answers?.startup_description, FIELD_LIMITS.startup_description),
    checkTextField('Team description', state.answers?.team_description, FIELD_LIMITS.team_description),
  ];

  const founders = Array.isArray(state.founders) ? state.founders : [];
  if (founders.length === 0) {
    results.push(checkTextField('Founder experience (Founder 1)', '', FIELD_LIMITS.founder_experience));
  } else {
    founders.forEach((f, idx) => {
      const name = [f.first_name, f.last_name].filter(Boolean).join(' ') || `Founder ${idx + 1}`;
      results.push(checkTextField(`Founder experience (${name})`, f.experience, FIELD_LIMITS.founder_experience));
    });
  }

  if (state.answers?.traction_notes) {
    results.push(checkTextField('Traction notes', state.answers.traction_notes, FIELD_LIMITS.traction_notes));
  }
  if (state.answers?.anything_else) {
    results.push(checkTextField('Anything else', state.answers.anything_else, FIELD_LIMITS.anything_else));
  }
  return results;
}

function computeMissingPersonalFields(state) {
  const requiredCompany = ['startup_name', 'primary_category', 'build_city', 'build_country'];
  const missing = [];
  for (const key of requiredCompany) {
    if (!state.company?.[key]) missing.push(`company.${key}`);
  }
  const founders = Array.isArray(state.founders) ? state.founders : [];
  if (founders.length === 0) {
    missing.push('founders (none added)');
  } else {
    const reqFounder = [
      'first_name',
      'last_name',
      'email',
      'city',
      'country',
      'citizenship',
      'university',
      'years_exp',
      'linkedin',
    ];
    founders.forEach((f, idx) => {
      for (const key of reqFounder) {
        if (f[key] === undefined || f[key] === null || f[key] === '') {
          missing.push(`founders[${idx}].${key}`);
        }
      }
    });
  }
  return missing;
}

module.exports = {
  LOCAL_DIR_NAME,
  LOCAL_STATE_NAME,
  GLOBAL_PROGRESS_DIR,
  GLOBAL_PROGRESS_FILE,
  FIELD_LIMITS,
  FORBIDDEN_PHRASES,
  createEmptyState,
  getLocalStatePath,
  loadState,
  saveState,
  syncGlobalProgress,
  checkTextField,
  validateAnswers,
  computeMissingPersonalFields,
};
