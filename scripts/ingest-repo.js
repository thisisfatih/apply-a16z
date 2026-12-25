#!/usr/bin/env node
'use strict';

/**
 * ingest-repo.js
 * Deterministically extracts startup context from a local repository and
 * optional CSV metrics export, then merges non-destructively into
 * ./.apply-a16z/state.json. Zero external npm dependencies.
 *
 * Usage:
 *   node scripts/ingest-repo.js [repo-path] [--website https://...] [--csv metrics.csv] [--cwd .] [--json]
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadState, saveState } = require('./state');

function runGit(repoPath, args) {
  try {
    return execFileSync('git', args, {
      cwd: repoPath,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 8000,
    }).trim();
  } catch {
    return '';
  }
}

function readFileSafe(filePath, maxBytes = 16000) {
  try {
    if (!fs.existsSync(filePath)) return '';
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return '';
    const raw = fs.readFileSync(filePath, 'utf8');
    return raw.slice(0, maxBytes);
  } catch {
    return '';
  }
}

function detectManifests(repoPath) {
  const stack = new Set();
  const meta = {
    name: '',
    description: '',
    homepage: '',
    repository: '',
    keywords: [],
    dependencies: [],
  };

  // package.json
  const pkgRaw = readFileSafe(path.join(repoPath, 'package.json'));
  if (pkgRaw) {
    try {
      const pkg = JSON.parse(pkgRaw);
      stack.add('JavaScript/TypeScript (Node)');
      meta.name = meta.name || pkg.name || '';
      meta.description = meta.description || pkg.description || '';
      meta.homepage = meta.homepage || pkg.homepage || '';
      if (typeof pkg.repository === 'string') {
        meta.repository = meta.repository || pkg.repository;
      } else if (pkg.repository?.url) {
        meta.repository = meta.repository || pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
      }
      if (Array.isArray(pkg.keywords)) {
        meta.keywords.push(...pkg.keywords);
      }
      const deps = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
      meta.dependencies.push(...deps.slice(0, 30));
      if (deps.includes('next')) stack.add('Next.js');
      if (deps.includes('react')) stack.add('React');
      if (deps.includes('typescript')) stack.add('TypeScript');
      if (deps.some((d) => /openai|anthropic|@google\/genai|langchain|ai/.test(d))) stack.add('AI/LLM SDK');
    } catch {
      // ignore invalid package.json
    }
  }

  // pyproject.toml
  const pyRaw = readFileSafe(path.join(repoPath, 'pyproject.toml'));
  if (pyRaw) {
    stack.add('Python');
    const nameMatch = pyRaw.match(/^name\s*=\s*["']([^"']+)["']/m);
    const descMatch = pyRaw.match(/^description\s*=\s*["']([^"']+)["']/m);
    if (nameMatch && !meta.name) meta.name = nameMatch[1];
    if (descMatch && !meta.description) meta.description = descMatch[1];
    if (/torch|transformers|vllm|diffusers/i.test(pyRaw)) stack.add('PyTorch/ML');
    if (/fastapi|django|flask/i.test(pyRaw)) stack.add('Python Web API');
  }

  // Cargo.toml
  const cargoRaw = readFileSafe(path.join(repoPath, 'Cargo.toml'));
  if (cargoRaw) {
    stack.add('Rust');
    const nameMatch = cargoRaw.match(/^name\s*=\s*["']([^"']+)["']/m);
    const descMatch = cargoRaw.match(/^description\s*=\s*["']([^"']+)["']/m);
    if (nameMatch && !meta.name) meta.name = nameMatch[1];
    if (descMatch && !meta.description) meta.description = descMatch[1];
  }

  // go.mod
  if (fs.existsSync(path.join(repoPath, 'go.mod'))) {
    stack.add('Go');
  }

  // Swift / iOS / Mobile / Hardware
  if (fs.existsSync(path.join(repoPath, 'Package.swift'))) stack.add('Swift');
  if (fs.existsSync(path.join(repoPath, 'Dockerfile')) || fs.existsSync(path.join(repoPath, 'docker-compose.yml'))) {
    stack.add('Docker');
  }

  return { meta, stack: Array.from(stack) };
}

function extractReadme(repoPath) {
  const candidates = ['README.md', 'readme.md', 'README.MD', 'README.txt', 'README'];
  for (const name of candidates) {
    const content = readFileSafe(path.join(repoPath, name), 8000);
    if (content) {
      const lines = content.split('\n').map((l) => l.trim());
      const titleLine = lines.find((l) => l.startsWith('# '));
      const title = titleLine ? titleLine.replace(/^#\s+/, '').trim() : '';
      const excerpt = content
        .replace(/```[\s\S]*?```/g, '[code block]')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 2200);
      return { file: name, title, excerpt };
    }
  }
  return { file: null, title: '', excerpt: '' };
}

function extractGitSignals(repoPath) {
  const isGit = runGit(repoPath, ['rev-parse', '--is-inside-work-tree']) === 'true';
  if (!isGit) {
    return { isGit: false };
  }

  const remoteRaw = runGit(repoPath, ['remote', 'get-url', 'origin']);
  let remoteUrl = remoteRaw;
  if (remoteRaw.startsWith('git@github.com:')) {
    remoteUrl = 'https://github.com/' + remoteRaw.slice('git@github.com:'.length).replace(/\.git$/, '');
  } else if (remoteRaw.endsWith('.git')) {
    remoteUrl = remoteRaw.slice(0, -4);
  }

  const totalCommits = Number(runGit(repoPath, ['rev-list', '--count', 'HEAD'])) || 0;
  const commits30d = Number(runGit(repoPath, ['rev-list', '--count', '--since=30.days', 'HEAD'])) || 0;
  const commits7d = Number(runGit(repoPath, ['rev-list', '--count', '--since=7.days', 'HEAD'])) || 0;

  // Earliest commit date (approximate project start)
  const firstCommitIso = runGit(repoPath, ['log', '--reverse', '--format=%aI', '-n', '1']);
  const latestCommitIso = runGit(repoPath, ['log', '--format=%aI', '-n', '1']);

  // Recent notable commits (last 30 days, max 15)
  const recentLog = runGit(repoPath, ['log', '--since=30.days', '--no-merges', '--format=%ad | %s', '--date=short', '-n', '15']);
  const recentShipped = recentLog ? recentLog.split('\n').filter(Boolean) : [];

  // Tags / releases (latest 8)
  const tagsRaw = runGit(repoPath, ['tag', '--sort=-creatordate']);
  const recentTags = tagsRaw ? tagsRaw.split('\n').filter(Boolean).slice(0, 8) : [];

  // Contributors (name, email, commits)
  const shortlog = runGit(repoPath, ['shortlog', '-sne', 'HEAD']);
  const contributors = [];
  if (shortlog) {
    for (const line of shortlog.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(.+?)\s+<([^>]+)>$/);
      if (m) {
        const name = m[2].trim();
        const email = m[3].trim();
        if (!/\[bot\]|noreply@anthropic|dependabot/i.test(name + email)) {
          contributors.push({ name, email, commits: Number(m[1]) });
        }
      }
    }
  }

  return {
    isGit: true,
    remoteUrl,
    totalCommits,
    commits30d,
    commits7d,
    firstCommitIso,
    latestCommitIso,
    recentTags,
    recentShipped,
    contributors: contributors.slice(0, 10),
  };
}

function parseCsvMetrics(csvPath) {
  const raw = readFileSafe(csvPath, 64000);
  if (!raw) return null;
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return null;

  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]);
  const rowCount = lines.length - 1;
  const sampleRows = lines.slice(1, Math.min(lines.length, 6)).map(parseLine);

  // Sum obvious amount/revenue/mrr columns if numeric
  const numericTotals = {};
  headers.forEach((h, idx) => {
    if (/amount|mrr|arr|revenue|net|total|paid|price/i.test(h)) {
      let sum = 0;
      let count = 0;
      for (let r = 1; r < lines.length; r++) {
        const cols = parseLine(lines[r]);
        const cleaned = (cols[idx] || '').replace(/[$,\s]/g, '');
        const num = Number(cleaned);
        if (cleaned !== '' && Number.isFinite(num)) {
          sum += num;
          count++;
        }
      }
      if (count > 0) {
        numericTotals[h] = { sum: Math.round(sum * 100) / 100, rows: count };
      }
    }
  });

  return {
    file: path.resolve(csvPath),
    headers,
    rowCount,
    numericTotals,
    sampleRows,
  };
}

function ingestRepository({ repoPath = process.cwd(), websiteUrl = '', csvPath = '', cwd = process.cwd() } = {}) {
  const absRepo = path.resolve(repoPath);
  if (!fs.existsSync(absRepo)) {
    throw new Error(`Repository path not found: ${absRepo}`);
  }

  const { meta, stack } = detectManifests(absRepo);
  const readme = extractReadme(absRepo);
  const git = extractGitSignals(absRepo);
  const csvMetrics = csvPath ? parseCsvMetrics(path.resolve(csvPath)) : null;

  const repoSummary = {
    ingestedAt: new Date().toISOString(),
    repoPath: absRepo,
    name: meta.name || readme.title || path.basename(absRepo),
    description: meta.description || '',
    homepage: websiteUrl || meta.homepage || '',
    repoUrl: git.remoteUrl || meta.repository || '',
    stack,
    keywords: meta.keywords,
    readmeFile: readme.file,
    readmeTitle: readme.title,
    readmeExcerpt: readme.excerpt,
    git,
  };

  // Merge non-destructively into ./.apply-a16z/state.json
  const state = loadState(cwd);
  state.sources.repoPath = absRepo;
  if (repoSummary.repoUrl) state.sources.repoUrl = repoSummary.repoUrl;
  if (repoSummary.homepage) {
    state.sources.websiteUrl = repoSummary.homepage;
    if (!state.company.company_website) state.company.company_website = repoSummary.homepage;
  }
  if (csvMetrics) {
    if (!state.sources.metricFiles.includes(csvMetrics.file)) {
      state.sources.metricFiles.push(csvMetrics.file);
    }
    state.ingested.metrics = csvMetrics;
  }

  state.ingested.repo = repoSummary;

  // Pre-fill empty company fields (never overwrite founder-confirmed fields)
  if (!state.company.startup_name && repoSummary.name) {
    state.company.startup_name = repoSummary.name;
  }
  if (git.firstCommitIso && !state.company.founded_year) {
    const dt = new Date(git.firstCommitIso);
    if (!Number.isNaN(dt.getTime())) {
      state.company.founded_year = String(dt.getUTCFullYear());
      state.company.founded_month = String(dt.getUTCMonth() + 1).padStart(2, '0');
    }
  }

  // Record shipping velocity proof if pre-revenue proof is empty
  if (git.isGit && git.commits30d > 0) {
    const proofLine = `${git.commits30d} commits shipped in last 30 days (${git.totalCommits} total since ${git.firstCommitIso?.slice(0, 10) || 'start'})`;
    if (!state.traction.preRevenueProof.some((p) => p.includes('commits shipped in last 30 days'))) {
      state.traction.preRevenueProof.push(proofLine);
    }
  }

  saveState(state, cwd);
  return { repoSummary, csvMetrics, state };
}

function parseArgs(argv) {
  const opts = { repoPath: process.cwd(), websiteUrl: '', csvPath: '', cwd: process.cwd(), json: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--website' && argv[i + 1]) {
      opts.websiteUrl = argv[++i];
    } else if (arg === '--csv' && argv[i + 1]) {
      opts.csvPath = argv[++i];
    } else if (arg === '--cwd' && argv[i + 1]) {
      opts.cwd = argv[++i];
    } else if (arg === '--json') {
      opts.json = true;
    } else if (!arg.startsWith('--')) {
      positional.push(arg);
    }
  }
  if (positional[0]) opts.repoPath = positional[0];
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  try {
    const { repoSummary, csvMetrics } = ingestRepository(opts);
    if (opts.json) {
      process.stdout.write(JSON.stringify({ repoSummary, csvMetrics }, null, 2) + '\n');
    } else {
      console.log(`Ingested repo: ${repoSummary.name}`);
      if (repoSummary.repoUrl) console.log(`  Repo URL:    ${repoSummary.repoUrl}`);
      if (repoSummary.homepage) console.log(`  Website:     ${repoSummary.homepage}`);
      if (repoSummary.stack.length) console.log(`  Stack:       ${repoSummary.stack.join(', ')}`);
      if (repoSummary.git.isGit) {
        console.log(
          `  Git signal:  ${repoSummary.git.totalCommits} commits total, ` +
          `${repoSummary.git.commits30d} in last 30d, ${repoSummary.git.commits7d} in last 7d`
        );
        if (repoSummary.git.firstCommitIso) {
          console.log(`  First commit:${repoSummary.git.firstCommitIso.slice(0, 10)}`);
        }
        if (repoSummary.git.contributors.length) {
          const split = repoSummary.git.contributors
            .slice(0, 4)
            .map((c) => `${c.name} (${c.commits})`)
            .join(', ');
          console.log(`  Builders:    ${split}`);
        }
      }
      if (csvMetrics) {
        console.log(`  Metrics CSV: ${csvMetrics.rowCount} rows (${Object.keys(csvMetrics.numericTotals).join(', ') || 'parsed'})`);
      }
      console.log(`Saved state to ./.apply-a16z/state.json`);
    }
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

module.exports = {
  ingestRepository,
  detectManifests,
  extractReadme,
  extractGitSignals,
  parseCsvMetrics,
};
