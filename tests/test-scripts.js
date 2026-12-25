'use strict';

/**
 * test-scripts.js
 * Validates zero-dependency runtime scripts:
 *   - scripts/state.js
 *   - scripts/ingest-repo.js
 *   - scripts/generate-deck.js
 *   - scripts/generate-video-studio.js
 *   - bin/apply-a16z.js
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const {
  createEmptyState,
  loadState,
  saveState,
  validateAnswers,
  computeMissingPersonalFields,
} = require('../scripts/state');
const { ingestRepository } = require('../scripts/ingest-repo');
const { generateDeck } = require('../scripts/generate-deck');
const { generateVideoStudio } = require('../scripts/generate-video-studio');
const { installPlatform } = require('../scripts/install-platform');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apply-a16z-test-'));

try {
  // 1. State round-trip & validation
  const state = createEmptyState();
  state.company.startup_name = 'RelayOps';
  state.company.primary_category = 'B2B / Enterprise Applications';
  state.company.company_website = 'https://relayops.example';
  state.company.build_city = 'San Francisco';
  state.company.build_country = 'United States';
  state.founders = [
    {
      first_name: 'Ada',
      last_name: 'Lovelace',
      email: 'ada@relayops.example',
      city: 'San Francisco',
      country: 'United States',
      citizenship: 'United Kingdom',
      university: 'University of London',
      education: 'BSc',
      years_exp: 8,
      technical: 'Yes',
      linkedin: 'https://linkedin.com/in/ada',
      github: 'https://github.com/ada',
      experience: 'Built freight routing engine processing 1.4M shipments/mo. Cut dispatch latency 62%.',
    },
    {
      first_name: 'Grace',
      last_name: 'Hopper',
      email: 'grace@relayops.example',
      city: 'San Francisco',
      country: 'United States',
      citizenship: 'United States',
      university: 'Yale University',
      education: 'PhD',
      years_exp: 10,
      technical: 'Yes',
      linkedin: 'https://linkedin.com/in/grace',
      github: 'https://github.com/grace',
      experience: 'Sold $4.2M in logistics contracts to 19 mid-market brokers in 14 months.',
    },
  ];
  state.answers.one_liner = 'AI customs clearance for freight brokers — $240K ARR in 8 weeks';
  state.answers.startup_description =
    'Mid-market freight brokers lose $180K/yr per office re-keying customs packets across 14 PDF formats. ' +
    'RelayOps parses carrier bills directly into CBP filings in 9 seconds. ' +
    'We discovered customs holds happen from HS-code tariff mismatches, not OCR typos. ' +
    '11 paying brokers, $240K ARR in 8 weeks, zero churn.';
  state.answers.team_description =
    'Met at Flexport in 2021; shipped the automated manifests pipeline together. Ada writes core ML and backend; Grace owns enterprise sales.';
  state.answers.traction_notes =
    '0 to $240K ARR in 8 weeks across 11 paying brokers. 4 expanded seats within 30 days.';
  state.earnedSecret = {
    statement: 'Customs delays come from tariff-code classification drift, not document OCR errors.',
    evidence: ['Audited 12,000 real CBP holds across 3 pilot brokers', 'Cut hold rate from 9.4% to 0.8%'],
    moat: 'Proprietary labeled hold-resolution graph updated from live broker rejections.',
  };
  state.traction = {
    arr: 240000,
    acv: 21800,
    ndr: 118,
    revenue_growth: 45,
    preRevenueProof: [],
    timeline: [
      { label: 'Wk 2', value: 40000 },
      { label: 'Wk 4', value: 95000 },
      { label: 'Wk 6', value: 160000 },
      { label: 'Wk 8', value: 240000 },
    ],
  };
  state.deck = {
    whyNow: 'New CBP ACE API rules + multimodal vision accuracy crossed 99.4% on scanned commercial invoices in 2026.',
    competitors: [
      { name: 'Legacy EDI portals', approach: 'Manual broker templates', whyTheyFail: 'Break on every new carrier PDF layout' },
      { name: 'Generic OCR APIs', approach: 'Raw text extraction', whyTheyFail: 'No tariff-code validation against live CBP holds' },
    ],
    market: {
      buyerSegment: 'US mid-market customs brokers',
      buyerCount: '6,400',
      acv: '$22K',
      bottomUpTotal: '$140M',
      expansionPath: 'Expand from customs clearance into freight audit and duty drawback ($60K+ ACV).',
    },
    screenshots: [],
    next12Weeks: ['Hit $600K ARR with 25 brokers', 'Launch automated duty drawback module'],
  };

  saveState(state, tmpDir);
  const loaded = loadState(tmpDir);
  assert.strictEqual(loaded.company.startup_name, 'RelayOps');
  assert.strictEqual(computeMissingPersonalFields(loaded).length, 0);

  const checks = validateAnswers(loaded);
  assert.ok(checks.every((c) => c.ok), `Expected all answers valid, got: ${JSON.stringify(checks)}`);

  // Verify bad phrase & over-limit detection
  const badState = createEmptyState();
  badState.answers.one_liner = 'A'.repeat(105) + ' passionate';
  const badChecks = validateAnswers(badState);
  const oneLinerCheck = badChecks.find((c) => c.label === 'One-liner');
  assert.strictEqual(oneLinerCheck.ok, false);
  assert.ok(oneLinerCheck.issues.some((i) => i.includes('over limit')));
  assert.ok(oneLinerCheck.issues.some((i) => i.includes('forbidden phrase')));

  // 2. Repo + CSV ingestion
  const csvPath = path.join(tmpDir, 'stripe.csv');
  fs.writeFileSync(csvPath, 'customer,mrr,status\nAcme,2000,active\nBeta,3500,active\n');
  const { repoSummary, csvMetrics } = ingestRepository({
    repoPath: ROOT,
    websiteUrl: 'https://relayops.example',
    csvPath,
    cwd: tmpDir,
  });
  assert.ok(repoSummary.git.isGit, 'Expected git detection on repo');
  assert.ok(repoSummary.git.totalCommits > 0, 'Expected positive commit count');
  assert.strictEqual(csvMetrics.rowCount, 2);
  assert.strictEqual(csvMetrics.numericTotals.mrr.sum, 5500);
  // Ensure ingestion did not clobber founder-confirmed company name
  assert.strictEqual(loadState(tmpDir).company.startup_name, 'RelayOps');

  // 3. Pitch deck HTML generation & audit
  const deckRes = generateDeck({ cwd: tmpDir });
  assert.ok(fs.existsSync(deckRes.outPath), 'Deck HTML should exist');
  assert.ok(deckRes.slideCount >= 7 && deckRes.slideCount <= 10, `Expected 7-10 slides, got ${deckRes.slideCount}`);
  assert.strictEqual(deckRes.warnings.length, 0, `Expected zero deck audit warnings, got: ${deckRes.warnings.join('; ')}`);
  const deckHtml = fs.readFileSync(deckRes.outPath, 'utf8');
  assert.ok(deckHtml.includes('Why this team wins'), 'Team slide missing');
  assert.ok(deckHtml.includes('<svg viewBox='), 'SVG traction chart missing');

  // 4. Video studio HTML generation
  const videoRes = generateVideoStudio({ cwd: tmpDir });
  assert.ok(fs.existsSync(videoRes.outPath), 'Video studio HTML should exist');
  assert.strictEqual(videoRes.cueCount, 5);
  const videoHtml = fs.readFileSync(videoRes.outPath, 'utf8');
  assert.ok(videoHtml.includes('no AI-generated voice'), 'Missing a16z own-voice policy reminder');
  assert.ok(videoHtml.includes('MediaRecorder'), 'Missing local WebRTC MediaRecorder');
  assert.ok(videoHtml.includes('Ada Lovelace') && videoHtml.includes('Grace Hopper'), 'Missing co-founder split');

  // 5. CLI smoke tests
  const cliPath = path.join(ROOT, 'bin', 'apply-a16z.js');
  const helpOut = execFileSync(process.execPath, [cliPath, 'help'], { cwd: tmpDir, encoding: 'utf8' });
  assert.ok(helpOut.includes('apply-a16z ingest'));
  assert.ok(helpOut.includes('apply-a16z install'));
  const checkOut = execFileSync(process.execPath, [cliPath, 'check'], { cwd: tmpDir, encoding: 'utf8' });
  assert.ok(checkOut.includes('All drafted text fields pass'));
  const statusOut = execFileSync(process.execPath, [cliPath, 'status'], { cwd: tmpDir, encoding: 'utf8' });
  assert.ok(statusOut.includes('RelayOps'));

  // 6. Multi-platform installer tests (Cursor, Codex, Antigravity, Copilot)
  const fakeProject = path.join(tmpDir, 'founder-project');
  const fakeHome = path.join(tmpDir, 'founder-home');
  fs.mkdirSync(fakeProject, { recursive: true });
  fs.mkdirSync(fakeHome, { recursive: true });

  const installedAll = installPlatform({ target: 'all', cwd: fakeProject, homeDir: fakeHome });
  assert.strictEqual(installedAll.length, 4);

  // Verify Cursor project install + resolved paths
  assert.ok(fs.existsSync(path.join(fakeProject, '.cursor', 'rules', 'apply-a16z.mdc')));
  const cursorSkill = fs.readFileSync(path.join(fakeProject, '.cursor', 'skills', 'apply', 'SKILL.md'), 'utf8');
  assert.ok(!cursorSkill.includes('${CLAUDE_PLUGIN_ROOT}'), 'Cursor installed skill should resolve plugin root');

  // Verify Codex user install
  assert.ok(fs.existsSync(path.join(fakeHome, '.agents', 'skills', 'ingest-context', 'SKILL.md')));

  // Verify Antigravity (agy) native plugin install
  const agyPluginDir = path.join(fakeHome, '.gemini', 'config', 'plugins', 'apply-a16z');
  assert.ok(fs.existsSync(path.join(agyPluginDir, 'plugin.json')));
  assert.ok(fs.existsSync(path.join(agyPluginDir, 'hooks.json')));
  assert.ok(fs.existsSync(path.join(agyPluginDir, 'rules', 'AGENTS.md')));
  assert.ok(fs.existsSync(path.join(agyPluginDir, 'skills', 'video-studio', 'SKILL.md')));

  // Verify GitHub Copilot project install (scoped instructions + custom agent + skills)
  assert.ok(fs.existsSync(path.join(fakeProject, '.github', 'instructions', 'apply-a16z.instructions.md')));
  assert.ok(fs.existsSync(path.join(fakeProject, '.github', 'agents', 'apply-a16z.agent.md')));
  assert.ok(fs.existsSync(path.join(fakeProject, '.github', 'skills', 'build-deck', 'SKILL.md')));

  // 7. Antigravity (--agy) hook JSON contract tests
  const agyStartOut = execFileSync(
    process.execPath,
    [path.join(ROOT, 'hooks', 'scripts', 'session-start.js'), '--agy'],
    { input: JSON.stringify({ cwd: tmpDir }), encoding: 'utf8' }
  );
  const agyStartJson = JSON.parse(agyStartOut);
  assert.ok(
    agyStartJson.injectSteps?.[0]?.systemMessage?.systemMessage?.includes('RelayOps'),
    'Antigravity SessionStart hook should emit injectSteps for active workspace'
  );

  const agyStopOut = execFileSync(
    process.execPath,
    [path.join(ROOT, 'hooks', 'scripts', 'session-end.js'), '--agy'],
    { input: JSON.stringify({ cwd: tmpDir }), encoding: 'utf8' }
  );
  assert.strictEqual(JSON.parse(agyStopOut).decision, 'allow');

  console.log('OK: all state, ingest, deck, video-studio, installer, hook, and CLI tests passed');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
