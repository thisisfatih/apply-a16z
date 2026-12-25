---
name: video-studio
description: Creates a zero-friction local founder video recording studio with personalized talking-point cue cards, co-founder pacing splits, webcam recorder, optional automated product-demo B-roll capture, and delivery checklist. Strictly enforces a16z speedrun's "own voice on camera, no AI voice" policy.
version: 1.0.0
---

# Video Studio — Zero-Friction Founder Pitch Video

Speedrun says the optional video upload **almost always helps**, and production polish is **not** judged.

**Hard policy rule from a16z speedrun FAQ (`docs/a16z-speedrun-criteria.md`):**
> "please speak to the camera yourselves rather than using an AI-generated voice."

Never generate an AI-voice or AI-avatar founder pitch for a16z speedrun. If a founder asks for an AI-generated video, explain this rule directly and offer the two sanctioned paths below:
1. **Local Founder Cue-Card Studio (2-minute real recording):** effortless webcam recording with top-of-screen cues right under the camera lens.
2. **Automated Product Demo B-roll (where automation actually helps):** capture a crisp 15–20s walkthrough of their live app via Playwright and overlay their real face/voice with `ffmpeg`.

---

## Step 1 — Load state & personalize 5 bullet cues

Read `./.apply-a16z/state.json`. Draft 5 tight talking-point cues (NOT a word-for-word script — read scripts sound robotic):
1. **0:00–0:15 — Who we are:** names + the outlier thing each founder built/shipped
2. **0:15–0:35 — What we build & for whom:** 15-second plain-English explanation
3. **0:35–0:55 — Earned secret:** what we learned that smart outsiders miss
4. **0:55–1:15 — Momentum with dates:** users, revenue, pilots, or shipping velocity
5. **1:15–1:30 — Why we will not stop:** personal conviction + next 12 weeks in SF

If 2+ founders exist, split cues so every founder speaks. Save cues to `state.video.talkingPoints`.

---

## Step 2 — Generate the local recording studio

Run:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/generate-video-studio.js"
```

This creates `./.apply-a16z/video-studio.html` (zero external dependencies, runs completely locally in any browser):
- Active cue card sits right under the laptop webcam lens so eye-line looks natural
- Live microphone meter catches muted mics before recording
- Auto-advancing pacing timer (target: 60–90 seconds)
- Instant playback + 1-click `.webm` download + copyable `ffmpeg` MP4 conversion command

Tell the founder how to open it (`open ./.apply-a16z/video-studio.html` on macOS, `xdg-open` on Linux).

---

## Step 3 — Optional: Automated Product Demo B-roll

If the founder has a live web app and wants to show product proof inside the video:
- Use Playwright (if available) to record a clean 15–20s live walkthrough (`recordVideo`) of the core product flow without marketing fluff.
- Give the exact local `ffmpeg` command (also embedded in `video-studio.html`) to picture-in-picture their real webcam recording over the product demo so their real voice narrates a real product.

---

## Step 4 — Optional: Post-recording self-check

If the founder provides the path to their recorded file:
1. Save it to `state.video.recordedPath`.
2. If `ffprobe` is available, verify duration (flag if >150s or <30s) and confirm an active audio stream exists.
3. Ask the founder to verify three things:
   - Did you say what you build within the first 20 seconds?
   - Did every founder speak naturally (not reading verbatim)?
   - Is your audio clear with no background buzz?

Reminder: partner rule of thumb is **9.5 hours building/talking to customers, 30 minutes max on the video**. Ship take #1 or #2 — do not over-edit.
