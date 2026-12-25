#!/usr/bin/env node
'use strict';

/**
 * generate-deck.js
 * Generates a clean, submission-ready 8-10 slide HTML pitch deck from
 * ./.apply-a16z/state.json (or --input <json>). Styled for crisp 16:9
 * print-to-PDF via headless Chromium / Playwright or browser Print.
 * Zero external npm dependencies.
 *
 * Usage:
 *   node scripts/generate-deck.js [--input path/to/state.json] [--out ./.apply-a16z/pitch-deck.html] [--cwd .]
 */

const fs = require('fs');
const path = require('path');
const { loadState, saveState, FORBIDDEN_PHRASES } = require('./state');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtMoney(val) {
  if (val === null || val === undefined || val === '') return '';
  const n = Number(val);
  if (!Number.isFinite(n)) return String(val);
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n.toLocaleString('en-US')}`;
}

function embedImageIfLocal(imgPath) {
  if (!imgPath) return '';
  if (/^https?:\/\/|^data:image\//i.test(imgPath)) return imgPath;
  try {
    const abs = path.resolve(imgPath);
    if (!fs.existsSync(abs)) return '';
    const ext = path.extname(abs).toLowerCase().replace('.', '');
    const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
    const b64 = fs.readFileSync(abs).toString('base64');
    return `data:${mime};base64,${b64}`;
  } catch {
    return '';
  }
}

function renderTractionChartSvg(timeline) {
  if (!Array.isArray(timeline) || timeline.length < 2) return '';
  const points = timeline
    .map((p) => ({ label: String(p.label || ''), value: Number(p.value) }))
    .filter((p) => Number.isFinite(p.value));
  if (points.length < 2) return '';

  const width = 560;
  const height = 240;
  const padL = 48;
  const padR = 20;
  const padT = 24;
  const padB = 36;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const barW = Math.max(18, Math.floor(plotW / points.length) - 14);

  const bars = points
    .map((p, i) => {
      const x = padL + i * (plotW / points.length) + ((plotW / points.length) - barW) / 2;
      const h = Math.max(4, Math.round((p.value / maxVal) * plotH));
      const y = padT + plotH - h;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h}" fill="#141413" rx="2" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" fill="#141413" font-family="ui-monospace, Menlo, monospace">${esc(p.value.toLocaleString('en-US'))}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${(height - 12).toFixed(1)}" text-anchor="middle" font-size="11" fill="#6B6963" font-family="system-ui, sans-serif">${esc(p.label)}</text>`;
    })
    .join('');

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="240" role="img" aria-label="Traction trajectory">
    <line x1="${padL}" y1="${padT + plotH}" x2="${width - padR}" y2="${padT + plotH}" stroke="#D8D4CB" stroke-width="1" />
    ${bars}
  </svg>`;
}

function buildSlides(state) {
  const company = state.company?.startup_name || '[FILL: Company Name]';
  const website = state.company?.company_website || state.sources?.websiteUrl || '';
  const oneLiner = state.answers?.one_liner || state.ingested?.repo?.description || '[FILL: 100-char one-liner]';
  const description = state.answers?.startup_description || '[FILL: SCQA Startup Description]';
  const earnedSecret = state.earnedSecret?.statement || '[FILL: Non-obvious earned secret]';
  const evidence = Array.isArray(state.earnedSecret?.evidence) ? state.earnedSecret.evidence : [];
  const moat = state.earnedSecret?.moat || '';
  const repo = state.ingested?.repo || {};
  const git = repo.git || {};
  const traction = state.traction || {};
  const founders = Array.isArray(state.founders) ? state.founders : [];
  const deck = state.deck || {};
  const today = new Date().toISOString().slice(0, 10);

  const slides = [];

  // Slide 1: Cover
  slides.push({
    id: 'cover',
    kicker: 'a16z speedrun application deck',
    html: `
      <div class="cover-wrap">
        <div class="eyebrow">a16z speedrun · ${esc(state.company?.primary_category || 'AI-Native Startup')}</div>
        <h1 class="cover-title">${esc(company)}</h1>
        <p class="cover-sub">${esc(oneLiner)}</p>
        <div class="cover-meta">
          ${website ? `<span>${esc(website)}</span>` : ''}
          ${state.company?.build_city ? `<span>${esc(state.company.build_city)}${state.company.build_country ? `, ${esc(state.company.build_country)}` : ''}</span>` : ''}
          <span>${esc(today)}</span>
        </div>
      </div>`,
  });

  // Slide 2: Problem & User (derived from SCQA Startup Description)
  const sentences = description.split(/(?<=[.!?])\s+/).filter(Boolean);
  const problemLead = sentences.slice(0, 2).join(' ') || description;
  const solutionLead = sentences.slice(2).join(' ') || description;

  slides.push({
    id: 'problem',
    kicker: '01 / Problem & User',
    html: `
      <h2>The structural bottleneck</h2>
      <div class="two-col">
        <div class="card">
          <div class="label">Who hurts today &amp; why it breaks</div>
          <p class="body-lg">${esc(problemLead)}</p>
        </div>
        <div class="card muted">
          <div class="label">What changed now</div>
          <p class="body-md">${esc(deck.whyNow || '[FILL: Specific technical, cost, or regulatory shift in last 12-24 months]')}</p>
        </div>
      </div>`,
  });

  // Slide 3: Earned Secret
  slides.push({
    id: 'earned-secret',
    kicker: '02 / Earned Secret',
    html: `
      <h2>What we learned that outsiders miss</h2>
      <blockquote class="secret-quote">${esc(earnedSecret)}</blockquote>
      <div class="two-col compact">
        <div class="card">
          <div class="label">Direct evidence</div>
          ${
            evidence.length > 0
              ? `<ul class="clean-list">${evidence.slice(0, 4).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>`
              : `<p class="body-sm muted-text">[FILL: 2-3 specific customer findings, product data points, or lived incidents]</p>`
          }
        </div>
        <div class="card">
          <div class="label">Why incumbents / fast followers can't copy quickly</div>
          <p class="body-sm">${esc(moat || '[FILL: 1-sentence structural moat]')}</p>
        </div>
      </div>`,
  });

  // Slide 4: Solution & Mechanism
  slides.push({
    id: 'solution',
    kicker: '03 / Solution & Mechanism',
    html: `
      <h2>How ${esc(company)} works</h2>
      <p class="body-lg lead-block">${esc(solutionLead)}</p>
      <div class="pill-row">
        ${(repo.stack || []).slice(0, 6).map((s) => `<span class="pill">${esc(s)}</span>`).join('')}
      </div>`,
  });

  // Slide 5: What's Built (Demo + Shipping Velocity)
  const embeddedShots = (deck.screenshots || [])
    .map((s) => ({ caption: s.caption || '', src: embedImageIfLocal(s.path || s) }))
    .filter((s) => s.src);
  const shipped = (git.recentShipped || []).slice(0, 5);

  slides.push({
    id: 'whats-built',
    kicker: '04 / What Is Built',
    html: `
      <h2>Live product &amp; shipping velocity</h2>
      <div class="two-col">
        <div class="card">
          <div class="label">Product visual${website ? ` · ${esc(website)}` : ''}</div>
          ${
            embeddedShots.length > 0
              ? `<img class="shot" src="${embeddedShots[0].src}" alt="${esc(embeddedShots[0].caption || 'Product screenshot')}" />`
              : `<div class="shot-placeholder">Drop a live product screenshot in <code>state.deck.screenshots</code> or run <code>/deck</code> with Playwright to auto-capture ${esc(website || 'your app')}.</div>`
          }
        </div>
        <div class="card">
          <div class="label">Execution proof</div>
          ${
            git.isGit
              ? `<div class="stat-inline"><strong>${esc(git.commits30d)}</strong> commits in last 30d · <strong>${esc(git.totalCommits)}</strong> total</div>`
              : ''
          }
          ${
            shipped.length > 0
              ? `<ul class="clean-list mono-list">${shipped.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>`
              : `<p class="body-sm muted-text">[FILL: 3-4 dated milestones shipped in the last 30 days]</p>`
          }
        </div>
      </div>`,
  });

  // Slide 6: Traction & Slope
  const kpis = [];
  if (traction.arr) kpis.push({ k: 'ARR', v: fmtMoney(traction.arr) });
  if (traction.acv) kpis.push({ k: 'Avg. ACV', v: fmtMoney(traction.acv) });
  if (traction.revenue_growth) kpis.push({ k: 'MoM Rev Growth', v: `${traction.revenue_growth}%` });
  if (traction.ndr) kpis.push({ k: 'NDR', v: `${traction.ndr}%` });
  if (traction.mau) kpis.push({ k: 'MAU', v: Number(traction.mau).toLocaleString('en-US') });
  if (traction.dau) kpis.push({ k: 'DAU', v: Number(traction.dau).toLocaleString('en-US') });
  if (traction.d30) kpis.push({ k: 'D30 Retention', v: `${traction.d30}%` });

  const chartSvg = renderTractionChartSvg(traction.timeline);
  const preRev = Array.isArray(traction.preRevenueProof) ? traction.preRevenueProof : [];

  slides.push({
    id: 'traction',
    kicker: '05 / Momentum & Slope',
    html: `
      <h2>Evidence of pull</h2>
      ${
        kpis.length > 0
          ? `<div class="kpi-grid">${kpis.slice(0, 4).map((m) => `<div class="kpi"><div class="kpi-val">${esc(m.v)}</div><div class="kpi-lbl">${esc(m.k)}</div></div>`).join('')}</div>`
          : ''
      }
      <div class="two-col compact">
        <div class="card">
          <div class="label">Context</div>
          <p class="body-sm">${esc(state.answers?.traction_notes || (preRev.length ? preRev.join(' · ') : '[FILL: Velocity, customer quality, retention, or pre-revenue dated proof]'))}</p>
        </div>
        <div class="card">
          <div class="label">Trajectory</div>
          ${chartSvg || `<ul class="clean-list">${(preRev.length ? preRev : ['[FILL: Add dated traction milestones in state.traction.timeline]']).slice(0, 4).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`}
        </div>
      </div>`,
  });

  // Slide 7: Competition (Structural — explicitly NO Harvey Ball checkbox table)
  const competitors = Array.isArray(deck.competitors) ? deck.competitors : [];
  slides.push({
    id: 'competition',
    kicker: '06 / Competitive Landscape',
    html: `
      <h2>Why incumbents and point tools fail</h2>
      ${
        competitors.length > 0
          ? `<table class="comp-table">
              <thead><tr><th>Alternative</th><th>What they optimize for</th><th>Structural failure mode</th></tr></thead>
              <tbody>
                ${competitors.slice(0, 4).map((c) => `<tr><td><strong>${esc(c.name)}</strong></td><td>${esc(c.approach)}</td><td>${esc(c.whyTheyFail)}</td></tr>`).join('')}
              </tbody>
            </table>`
          : `<div class="card"><p class="body-md muted-text">[FILL: Name 2-3 real competitors and the exact structural reason they cannot match your wedge. No feature-checkbox grids.]</p></div>`
      }`,
  });

  // Slide 8: Bottom-Up Market
  const mkt = deck.market || {};
  slides.push({
    id: 'market',
    kicker: '07 / Market (Bottom-Up)',
    html: `
      <h2>Beachhead math, not top-down TAM</h2>
      <div class="kpi-grid three">
        <div class="kpi"><div class="kpi-val">${esc(mkt.buyerCount || '[FILL: N buyers]')}</div><div class="kpi-lbl">${esc(mkt.buyerSegment || 'Target buyers')}</div></div>
        <div class="kpi"><div class="kpi-val">${esc(mkt.acv || (traction.acv ? fmtMoney(traction.acv) : '[FILL: $ACV]'))}</div><div class="kpi-lbl">Annual contract value</div></div>
        <div class="kpi"><div class="kpi-val accent">${esc(mkt.bottomUpTotal || '[FILL: $Beachhead]')}</div><div class="kpi-lbl">Initial addressable wedge</div></div>
      </div>
      <div class="card">
        <div class="label">Expansion path from beachhead</div>
        <p class="body-md">${esc(mkt.expansionPath || '[FILL: How winning the initial wedge expands ACV or unlocks adjacent workflows]')}</p>
      </div>`,
  });

  // Slide 9: Team (Mandatory per a16z guidance!)
  const teamHtml =
    founders.length > 0
      ? `<div class="team-grid">${founders.slice(0, 4).map((f) => {
          const fullName = [f.first_name, f.last_name].filter(Boolean).join(' ') || 'Founder';
          const links = [f.linkedin ? 'LinkedIn' : '', f.github ? 'GitHub' : ''].filter(Boolean).join(' · ');
          return `<div class="card">
            <div class="founder-head"><strong>${esc(fullName)}</strong>${links ? ` <span class="muted-text">(${esc(links)})</span>` : ''}</div>
            <p class="body-sm">${esc(f.experience || '[FILL: Output-based founder bio]')}</p>
          </div>`;
        }).join('')}</div>`
      : `<div class="card"><p class="body-md muted-text">[FILL: Add founder output-based bios in state.founders]</p></div>`;

  slides.push({
    id: 'team',
    kicker: '08 / Team',
    html: `
      <h2>Why this team wins</h2>
      ${teamHtml}
      <div class="card muted" style="margin-top:16px">
        <div class="label">Team history &amp; split</div>
        <p class="body-sm">${esc(state.answers?.team_description || '[FILL: How you met, what you shipped together, who builds, who sells]')}</p>
      </div>`,
  });

  // Optional Slide 10: Next 12 Weeks in SF (if provided)
  if (Array.isArray(deck.next12Weeks) && deck.next12Weeks.length > 0) {
    slides.push({
      id: 'plan',
      kicker: '09 / Next 12 Weeks (Speedrun)',
      html: `
        <h2>What we will ship during speedrun</h2>
        <div class="card">
          <ul class="clean-list body-md">${deck.next12Weeks.slice(0, 5).map((item) => `<li>${esc(item)}</li>`).join('')}</ul>
        </div>`,
    });
  }

  return slides;
}

function auditDeck(slides, html) {
  const warnings = [];
  if (slides.length < 7 || slides.length > 10) {
    warnings.push(`Slide count is ${slides.length} (recommended: 7-10)`);
  }
  if (!slides.some((s) => s.id === 'team')) {
    warnings.push('Missing mandatory Team slide');
  }
  const fillCount = (html.match(/\[FILL:/g) || []).length;
  if (fillCount > 0) {
    warnings.push(`${fillCount} placeholder [FILL: ...] slot(s) still need founder facts`);
  }
  const lower = html.toLowerCase();
  for (const phrase of FORBIDDEN_PHRASES) {
    const regex = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lower)) {
      warnings.push(`Forbidden buzzword detected: "${phrase}"`);
    }
  }
  return warnings;
}

function renderHtml(state, slides) {
  const company = state.company?.startup_name || 'Startup';
  const total = slides.length;
  const slideSections = slides
    .map(
      (s, i) => `
    <section class="slide" data-slide="${i + 1}">
      <header class="slide-top">
        <span class="kicker">${esc(s.kicker)}</span>
        <span class="slide-num">${i + 1} / ${total}</span>
      </header>
      <div class="slide-body">${s.html}</div>
    </section>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(company)} — a16z Speedrun Pitch Deck</title>
<style>
  :root {
    --bg: #FAF9F6;
    --surface: #FFFFFF;
    --muted-bg: #F2EFE9;
    --ink: #141413;
    --muted: #6B6963;
    --border: #E2DED5;
    --accent: #B53D1F;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #E8E5DE;
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .toolbar {
    position: fixed;
    top: 12px;
    right: 16px;
    z-index: 50;
    display: flex;
    gap: 8px;
    background: rgba(20, 20, 19, 0.9);
    color: #fff;
    padding: 8px 12px;
    border-radius: 6px;
    font-size: 12px;
  }
  .toolbar button {
    background: #fff;
    color: #141413;
    border: 0;
    border-radius: 4px;
    padding: 4px 10px;
    font-weight: 600;
    cursor: pointer;
  }
  .deck {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24px;
    padding: 28px 0 60px;
  }
  .slide {
    width: 1280px;
    height: 720px;
    background: var(--bg);
    border: 1px solid var(--border);
    padding: 48px 64px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .slide-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--border);
    padding-bottom: 14px;
    margin-bottom: 28px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }
  .slide-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
  }
  h1, h2 {
    margin: 0 0 22px;
    font-family: Georgia, "Times New Roman", serif;
    font-weight: 500;
    letter-spacing: -0.02em;
    line-height: 1.12;
  }
  h2 { font-size: 40px; }
  .cover-wrap {
    margin: auto 0;
    max-width: 960px;
  }
  .eyebrow {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent);
    margin-bottom: 18px;
  }
  .cover-title { font-size: 72px; margin-bottom: 20px; }
  .cover-sub { font-size: 28px; line-height: 1.35; color: #2E2D2A; margin: 0 0 36px; }
  .cover-meta {
    display: flex;
    gap: 24px;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 14px;
    color: var(--muted);
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    flex: 1;
  }
  .two-col.compact { flex: 0; }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    padding: 24px 26px;
    border-radius: 4px;
  }
  .card.muted { background: var(--muted-bg); }
  .label {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    margin-bottom: 12px;
  }
  .body-lg { font-size: 22px; line-height: 1.48; margin: 0; }
  .body-md { font-size: 18px; line-height: 1.5; margin: 0; }
  .body-sm { font-size: 15px; line-height: 1.5; margin: 0; }
  .muted-text { color: var(--muted); }
  .lead-block { max-width: 960px; margin-bottom: 28px; }
  .secret-quote {
    margin: 0 0 24px;
    padding: 22px 28px;
    border-left: 4px solid var(--accent);
    background: var(--surface);
    font-family: Georgia, serif;
    font-size: 26px;
    line-height: 1.38;
  }
  .clean-list {
    margin: 0;
    padding-left: 20px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 15px;
    line-height: 1.45;
  }
  .mono-list { font-family: ui-monospace, Menlo, monospace; font-size: 13px; }
  .pill-row { display: flex; flex-wrap: wrap; gap: 10px; }
  .pill {
    border: 1px solid var(--border);
    background: var(--surface);
    padding: 6px 14px;
    border-radius: 999px;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 13px;
  }
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
    margin-bottom: 20px;
  }
  .kpi-grid.three { grid-template-columns: repeat(3, 1fr); }
  .kpi {
    background: var(--surface);
    border: 1px solid var(--border);
    padding: 20px 22px;
    border-radius: 4px;
  }
  .kpi-val {
    font-family: Georgia, serif;
    font-size: 36px;
    line-height: 1.1;
    margin-bottom: 6px;
  }
  .kpi-val.accent { color: var(--accent); }
  .kpi-lbl {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .shot {
    width: 100%;
    max-height: 360px;
    object-fit: contain;
    border: 1px solid var(--border);
    background: #fff;
  }
  .shot-placeholder {
    height: 300px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 24px;
    border: 1px dashed var(--border);
    color: var(--muted);
    font-size: 14px;
  }
  .stat-inline { font-size: 15px; margin-bottom: 14px; color: var(--ink); }
  .comp-table {
    width: 100%;
    border-collapse: collapse;
    background: var(--surface);
    border: 1px solid var(--border);
    font-size: 16px;
  }
  .comp-table th, .comp-table td {
    text-align: left;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
  }
  .comp-table th {
    font-family: ui-monospace, Menlo, monospace;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    background: var(--muted-bg);
  }
  .team-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 16px;
  }
  .founder-head { font-size: 17px; margin-bottom: 8px; }
  @page { size: 1280px 720px; margin: 0; }
  @media print {
    html, body { background: var(--bg); }
    .toolbar { display: none !important; }
    .deck { padding: 0; gap: 0; }
    .slide { border: 0; margin: 0; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span>Use Print → Save as PDF (16:9)</span>
    <button onclick="window.print()">Save PDF</button>
  </div>
  <main class="deck">
    ${slideSections}
  </main>
</body>
</html>`;
}

function generateDeck({ inputPath = '', outPath = '', cwd = process.cwd() } = {}) {
  const state = inputPath
    ? JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'))
    : loadState(cwd);

  const slides = buildSlides(state);
  const html = renderHtml(state, slides);
  const warnings = auditDeck(slides, html);

  const target = outPath
    ? path.resolve(outPath)
    : path.join(cwd, '.apply-a16z', 'pitch-deck.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf8');

  if (!inputPath) {
    state.artifacts = state.artifacts || {};
    state.artifacts.deckHtml = target;
    saveState(state, cwd);
  }

  return { outPath: target, slideCount: slides.length, warnings };
}

function parseArgs(argv) {
  const opts = { inputPath: '', outPath: '', cwd: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--input' && argv[i + 1]) opts.inputPath = argv[++i];
    else if (argv[i] === '--out' && argv[i + 1]) opts.outPath = argv[++i];
    else if (argv[i] === '--cwd' && argv[i + 1]) opts.cwd = argv[++i];
  }
  return opts;
}

if (require.main === module) {
  const opts = parseArgs(process.argv.slice(2));
  const res = generateDeck(opts);
  console.log(`Generated ${res.slideCount}-slide pitch deck: ${res.outPath}`);
  if (res.warnings.length > 0) {
    console.log('Deck audit notes:');
    res.warnings.forEach((w) => console.log(`  - ${w}`));
  } else {
    console.log('Deck audit: clean (7-10 slides, Team slide present, zero placeholders or forbidden phrases).');
  }
  console.log('To export PDF: open the HTML file and click "Save PDF", or run Playwright/Chromium headless print-to-PDF.');
}

module.exports = { generateDeck, buildSlides, auditDeck };
