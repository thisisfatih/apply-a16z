#!/usr/bin/env node
'use strict';

/**
 * generate-video-studio.js
 * Generates a self-contained, zero-dependency local HTML founder video studio
 * (./.apply-a16z/video-studio.html) with:
 *   - 5 top-of-screen cue cards positioned right under the webcam lens
 *   - Co-founder speaker splits & pacing timer (60-90s target)
 *   - Built-in WebRTC webcam + mic level meter + MediaRecorder download
 *   - Copyable ffmpeg commands for MP4 conversion & product-demo PiP stitching
 *
 * Follows a16z speedrun's official video policy: founders speak on camera
 * in their own voice (no AI voice or AI avatar).
 *
 * Usage:
 *   node scripts/generate-video-studio.js [--input path/to/state.json] [--out ./.apply-a16z/video-studio.html] [--cwd .]
 */

const fs = require('fs');
const path = require('path');
const { loadState, saveState } = require('./state');

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildDefaultTalkingPoints(state) {
  if (Array.isArray(state.video?.talkingPoints) && state.video.talkingPoints.length > 0) {
    return state.video.talkingPoints;
  }

  const company = state.company?.startup_name || 'our company';
  const oneLiner = state.answers?.one_liner || state.ingested?.repo?.description || 'what we are building and for whom';
  const founders = Array.isArray(state.founders) ? state.founders : [];
  const f1 = founders[0]
    ? [founders[0].first_name, founders[0].last_name].filter(Boolean).join(' ')
    : 'Founder 1';
  const f2 = founders[1]
    ? [founders[1].first_name, founders[1].last_name].filter(Boolean).join(' ')
    : f1;

  const secret =
    state.earnedSecret?.statement ||
    'The one non-obvious thing we learned from customers/code that outsiders miss';

  const tractionCue =
    state.answers?.traction_notes ||
    (state.traction?.arr ? `$${Number(state.traction.arr).toLocaleString('en-US')} ARR` : '') ||
    (state.traction?.preRevenueProof?.[0]) ||
    'What we shipped since starting — exact dates, users, or pilots';

  return [
    {
      window: '0:00 – 0:15',
      seconds: 15,
      speaker: founders.length > 1 ? `${f1} & ${f2}` : f1,
      title: '1. Who we are (outlier proof)',
      cue: founders.length > 0
        ? founders.map((f) => {
            const name = [f.first_name, f.last_name].filter(Boolean).join(' ') || 'Founder';
            const snippet = (f.experience || 'Name the hardest thing you built or sold').slice(0, 140);
            return `${name}: ${snippet}`;
          }).join(' | ')
        : 'Say your names and the single most impressive thing each of you built or shipped before this.',
    },
    {
      window: '0:15 – 0:35',
      seconds: 20,
      speaker: f1,
      title: `2. What ${company} builds & for whom`,
      cue: `${oneLiner}. Keep it plain — explain it like you have 15 seconds.`,
    },
    {
      window: '0:35 – 0:55',
      seconds: 20,
      speaker: f2,
      title: '3. What we know that others miss (earned secret)',
      cue: secret,
    },
    {
      window: '0:55 – 1:15',
      seconds: 20,
      speaker: f1,
      title: '4. Momentum so far (with dates)',
      cue: tractionCue,
    },
    {
      window: '1:15 – 1:30',
      seconds: 15,
      speaker: founders.length > 1 ? `${f1} & ${f2}` : f1,
      title: '5. Why we will not stop',
      cue: 'Why this problem matters to us personally and what we will ship in the next 12 weeks in SF.',
    },
  ];
}

function renderStudioHtml(state, points) {
  const company = state.company?.startup_name || 'Startup';
  const slug = company.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'startup';
  const pointsJson = JSON.stringify(points).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(company)} — a16z Speedrun Founder Video Studio</title>
<style>
  :root {
    --bg: #FAF9F6;
    --surface: #FFFFFF;
    --ink: #141413;
    --muted: #6B6963;
    --border: #E2DED5;
    --accent: #B53D1F;
    --ok: #1A6B42;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    line-height: 1.45;
  }
  .wrap {
    max-width: 980px;
    margin: 0 auto;
    padding: 16px 20px 48px;
  }
  /* Keep the active cue card right below the laptop webcam lens */
  .lens-cue {
    position: sticky;
    top: 8px;
    z-index: 20;
    background: #141413;
    color: #FAF9F6;
    border-radius: 8px;
    padding: 18px 22px;
    margin-bottom: 16px;
    box-shadow: 0 6px 20px rgba(0,0,0,0.12);
  }
  .lens-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 12px;
    color: #C7C3B9;
    margin-bottom: 8px;
  }
  .lens-title {
    font-size: 15px;
    font-weight: 600;
    color: #F4A261;
    margin-bottom: 6px;
  }
  .lens-text {
    font-size: 21px;
    line-height: 1.38;
    font-weight: 500;
    outline: none;
  }
  .lens-nav {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    align-items: center;
  }
  .lens-nav button {
    background: #2C2B29;
    color: #FAF9F6;
    border: 1px solid #45433E;
    padding: 5px 10px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 12px;
  }
  .policy-bar {
    background: #F2EFE9;
    border: 1px solid var(--border);
    border-left: 3px solid var(--accent);
    padding: 10px 14px;
    border-radius: 4px;
    font-size: 13px;
    margin-bottom: 16px;
  }
  .grid {
    display: grid;
    grid-template-columns: 1.35fr 1fr;
    gap: 16px;
  }
  @media (max-width: 820px) { .grid { grid-template-columns: 1fr; } }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 6px;
    padding: 16px;
  }
  video {
    width: 100%;
    aspect-ratio: 16 / 9;
    background: #141413;
    border-radius: 4px;
    object-fit: cover;
  }
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
    align-items: center;
  }
  button.primary {
    background: var(--accent);
    color: #fff;
    border: 0;
    padding: 9px 16px;
    border-radius: 5px;
    font-weight: 600;
    cursor: pointer;
  }
  button.secondary {
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--border);
    padding: 8px 14px;
    border-radius: 5px;
    font-weight: 500;
    cursor: pointer;
  }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  .meter-wrap {
    margin-top: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 12px;
    color: var(--muted);
  }
  .meter {
    flex: 1;
    height: 8px;
    background: #EAE7E0;
    border-radius: 999px;
    overflow: hidden;
  }
  .meter-fill {
    height: 100%;
    width: 0%;
    background: var(--ok);
    transition: width 60ms linear;
  }
  .cue-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .cue-item {
    border: 1px solid var(--border);
    border-radius: 5px;
    padding: 10px 12px;
    cursor: pointer;
    background: var(--surface);
  }
  .cue-item.active {
    border-color: var(--accent);
    background: #FFF9F6;
  }
  .cue-meta {
    display: flex;
    justify-content: space-between;
    font-family: ui-monospace, Menlo, monospace;
    font-size: 11px;
    color: var(--muted);
    margin-bottom: 4px;
  }
  .cue-body { font-size: 13px; color: #2E2D2A; }
  pre {
    background: #141413;
    color: #EAE7E0;
    padding: 12px;
    border-radius: 5px;
    overflow-x: auto;
    font-size: 12px;
    margin: 8px 0 0;
  }
  h3 { margin: 0 0 10px; font-size: 15px; }
  .status { font-family: ui-monospace, Menlo, monospace; font-size: 13px; margin-left: auto; }
  .rec-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--accent); margin-right: 6px; animation: blink 1s infinite; }
  @keyframes blink { 50% { opacity: 0.2; } }
</style>
</head>
<body>
  <div class="wrap">
    <!-- Positioned at very top so your eyes stay near the laptop webcam -->
    <div class="lens-cue">
      <div class="lens-top">
        <span>LOOK NEAR CAMERA LENS · TALKING POINTS (NOT A SCRIPT)</span>
        <span id="timerLabel">00:00 / 01:30</span>
      </div>
      <div class="lens-title" id="activeTitle"></div>
      <div class="lens-text" id="activeCue" contenteditable="true" title="Click to edit in your own words"></div>
      <div class="lens-nav">
        <button id="prevCue">← Prev cue</button>
        <button id="nextCue">Next cue →</button>
        <span id="activeSpeaker" style="font-size:12px;color:#C7C3B9;margin-left:8px;"></span>
      </div>
    </div>

    <div class="policy-bar">
      <strong>a16z speedrun video rule:</strong> Founders speak on camera in their own voice — <strong>no AI-generated voice or avatars</strong>. Partner benchmark: spend 9.5h building/talking to customers and 30 min on this video. Natural beats polished. Nothing recorded here leaves your machine.
    </div>

    <div class="grid">
      <div class="card">
        <video id="preview" autoplay playsinline muted></video>
        <div class="meter-wrap">
          <span>MIC</span>
          <div class="meter"><div class="meter-fill" id="micFill"></div></div>
          <span id="micStatus">Not started</span>
        </div>
        <div class="controls">
          <button class="secondary" id="btnCamera">1. Enable Camera &amp; Mic</button>
          <button class="primary" id="btnRecord" disabled>2. Start Recording</button>
          <button class="secondary" id="btnStop" disabled>Stop</button>
          <button class="secondary" id="btnDownload" disabled>Download .webm</button>
          <span class="status" id="recStatus">Idle</span>
        </div>
        <div id="playbackWrap" style="display:none;margin-top:14px;">
          <h3>Review Take</h3>
          <video id="playback" controls playsinline></video>
        </div>
      </div>

      <div class="card">
        <h3>5 Talking-Point Cues (click to jump / edit above)</h3>
        <div class="cue-list" id="cueList"></div>
      </div>
    </div>

    <div class="card" style="margin-top:16px;">
      <h3>Optional Post-Processing (Local ffmpeg)</h3>
      <div style="font-size:13px;color:var(--muted);">Convert downloaded <code>${esc(slug)}-speedrun-pitch.webm</code> to universally accepted MP4, or overlay your live webcam onto a Playwright product demo capture:</div>
      <pre># 1. Convert to crisp MP4 (H.264 + AAC)
ffmpeg -i ${esc(slug)}-speedrun-pitch.webm -c:v libx264 -preset fast -crf 22 -c:a aac -b:a 128k ${esc(slug)}-speedrun-pitch.mp4

# 2. Optional: Picture-in-Picture (your real face/voice over a 20s product demo B-roll)
ffmpeg -i product-demo.mp4 -i ${esc(slug)}-speedrun-pitch.mp4 -filter_complex "[1:v]scale=320:-1[cam];[0:v][cam]overlay=W-w-24:H-h-24" -map 0:v -map 1:a -c:v libx264 -c:a aac -shortest ${esc(slug)}-speedrun-with-demo.mp4</pre>
    </div>
  </div>

<script>
const CUES = ${pointsJson};
const SLUG = ${JSON.stringify(slug)};

let activeIdx = 0;
let stream = null;
let recorder = null;
let chunks = [];
let recordedBlob = null;
let timerId = null;
let elapsedSec = 0;

const previewEl = document.getElementById('preview');
const playbackEl = document.getElementById('playback');
const playbackWrap = document.getElementById('playbackWrap');
const activeTitleEl = document.getElementById('activeTitle');
const activeCueEl = document.getElementById('activeCue');
const activeSpeakerEl = document.getElementById('activeSpeaker');
const cueListEl = document.getElementById('cueList');
const timerLabelEl = document.getElementById('timerLabel');
const recStatusEl = document.getElementById('recStatus');
const micFillEl = document.getElementById('micFill');
const micStatusEl = document.getElementById('micStatus');

const btnCamera = document.getElementById('btnCamera');
const btnRecord = document.getElementById('btnRecord');
const btnStop = document.getElementById('btnStop');
const btnDownload = document.getElementById('btnDownload');

function fmtTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return m + ':' + s;
}

const totalTarget = CUES.reduce((acc, c) => acc + (Number(c.seconds) || 18), 0);

function renderCues() {
  const c = CUES[activeIdx];
  activeTitleEl.textContent = c.title + ' (' + c.window + ')';
  activeCueEl.textContent = c.cue;
  activeSpeakerEl.textContent = c.speaker ? 'Speaker: ' + c.speaker : '';

  cueListEl.innerHTML = '';
  CUES.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'cue-item' + (idx === activeIdx ? ' active' : '');
    div.innerHTML =
      '<div class="cue-meta"><span>' + item.title + '</span><span>' + item.window + '</span></div>' +
      '<div class="cue-body">' + item.cue + '</div>';
    div.onclick = () => { activeIdx = idx; renderCues(); };
    cueListEl.appendChild(div);
  });
}

activeCueEl.addEventListener('input', () => {
  CUES[activeIdx].cue = activeCueEl.textContent;
});

document.getElementById('prevCue').onclick = () => {
  activeIdx = Math.max(0, activeIdx - 1);
  renderCues();
};
document.getElementById('nextCue').onclick = () => {
  activeIdx = Math.min(CUES.length - 1, activeIdx + 1);
  renderCues();
};
document.addEventListener('keydown', (e) => {
  if (document.activeElement === activeCueEl) return;
  if (e.key === 'ArrowRight') { activeIdx = Math.min(CUES.length - 1, activeIdx + 1); renderCues(); }
  if (e.key === 'ArrowLeft') { activeIdx = Math.max(0, activeIdx - 1); renderCues(); }
});

function startMicMeter(mediaStream) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(mediaStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      const pct = Math.min(100, Math.round(avg * 2.2));
      micFillEl.style.width = pct + '%';
      micStatusEl.textContent = pct > 6 ? 'Audio OK' : 'Speak to test mic';
      requestAnimationFrame(tick);
    };
    tick();
  } catch {
    micStatusEl.textContent = 'Meter unavailable';
  }
}

btnCamera.onclick = async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 }, audio: true });
    previewEl.srcObject = stream;
    startMicMeter(stream);
    btnRecord.disabled = false;
    btnCamera.textContent = 'Camera Ready';
    btnCamera.disabled = true;
  } catch (err) {
    alert('Could not access camera/microphone: ' + err.message);
  }
};

btnRecord.onclick = () => {
  if (!stream) return;
  chunks = [];
  recordedBlob = null;
  elapsedSec = 0;
  activeIdx = 0;
  renderCues();

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';
  recorder = new MediaRecorder(stream, { mimeType: mime });
  recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  recorder.onstop = () => {
    recordedBlob = new Blob(chunks, { type: mime });
    playbackEl.src = URL.createObjectURL(recordedBlob);
    playbackWrap.style.display = 'block';
    btnDownload.disabled = false;
    recStatusEl.textContent = 'Recorded (' + fmtTime(elapsedSec) + ')';
  };

  recorder.start(250);
  btnRecord.disabled = true;
  btnStop.disabled = false;
  btnDownload.disabled = true;
  recStatusEl.innerHTML = '<span class="rec-dot"></span>REC';

  timerId = setInterval(() => {
    elapsedSec++;
    timerLabelEl.textContent = fmtTime(elapsedSec) + ' / ' + fmtTime(totalTarget);
    // Auto-advance cue cards gently by cumulative pacing budget
    let cum = 0;
    for (let i = 0; i < CUES.length; i++) {
      cum += Number(CUES[i].seconds) || 18;
      if (elapsedSec < cum) {
        if (activeIdx !== i) { activeIdx = i; renderCues(); }
        break;
      }
    }
  }, 1000);
};

btnStop.onclick = () => {
  if (recorder && recorder.state !== 'inactive') recorder.stop();
  clearInterval(timerId);
  btnRecord.disabled = false;
  btnStop.disabled = true;
};

btnDownload.onclick = () => {
  if (!recordedBlob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(recordedBlob);
  a.download = SLUG + '-speedrun-pitch.webm';
  a.click();
};

timerLabelEl.textContent = '00:00 / ' + fmtTime(totalTarget);
renderCues();
</script>
</body>
</html>`;
}

function generateVideoStudio({ inputPath = '', outPath = '', cwd = process.cwd() } = {}) {
  const state = inputPath
    ? JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8'))
    : loadState(cwd);

  const points = buildDefaultTalkingPoints(state);
  const html = renderStudioHtml(state, points);

  const target = outPath
    ? path.resolve(outPath)
    : path.join(cwd, '.apply-a16z', 'video-studio.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf8');

  if (!inputPath) {
    state.video = state.video || {};
    state.video.talkingPoints = points;
    state.artifacts = state.artifacts || {};
    state.artifacts.videoStudioHtml = target;
    saveState(state, cwd);
  }

  return { outPath: target, cueCount: points.length };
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
  const res = generateVideoStudio(opts);
  console.log(`Generated local founder video studio (${res.cueCount} cue cards): ${res.outPath}`);
  console.log('Open it in Chrome/Safari/Edge, hit Enable Camera & Mic, and record in 1-2 natural takes.');
}

module.exports = { generateVideoStudio, buildDefaultTalkingPoints };
