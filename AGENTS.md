# apply-a16z — Universal Agent Guide

> Works with **Claude Code, Cursor, Codex CLI, Antigravity, Gemini CLI, OpenCode, Windsurf**, or any agent that reads `AGENTS.md` and `SKILL.md` files.

`apply-a16z` gets founders from raw repo + website URL to a submission-ready **a16z speedrun** application (up to $1M) with minimal manual typing.

> Independent community project — not affiliated with or endorsed by Andreessen Horowitz (a16z) or a16z speedrun.

---

## Zero-Friction Workflow

When a founder asks to apply to a16z speedrun, run this pipeline in order and persist state to `./.apply-a16z/state.json`:

1. **Auto-Ingest (`skills/ingest-context/SKILL.md`)**
   - Run `node scripts/ingest-repo.js <repo-path> --website <url> [--csv <metrics.csv>] --json`
   - Fetch the company website (homepage, pricing, changelog/about) and read any CV, existing deck, or prior application.
   - Check the founder's public footprint (LinkedIn, GitHub, X, live demo URL).
   - Present one compact Extraction Card + Gap List.
2. **Delta-Only Intake & Drafting (`skills/apply/SKILL.md`)**
   - Skip every question already answered by the repo or site.
   - Ask only for missing deltas: revenue/users (or dated pre-revenue proof), co-founder history/split, required legal personal details (citizenship, university, SF relocation), and 1–2 sharpened earned-secret probes (`skills/earned-secrets/SKILL.md`).
   - Check RFS alignment (`docs/a16z-big-ideas.md`) and sync form fields (`agents/a16z-field-agent.md`).
   - Draft all fields within exact **character** limits (100 / 800 / 1000 chars — see `docs/field-guide.md`).
3. **Evaluate & Cold Read (`skills/eval-answers/SKILL.md` + `agents/reviewer-agent.md`)**
   - Score strictly with `docs/scoring-rubric.md`. Every scored field must be ≥3 to pass the export gate.
   - Cross-check against `docs/accepted-vs-rejected.md` (demo-first proof, digital footprint, danger revenue, zero AI-slop).
   - Run an adversarial cold read via `agents/reviewer-agent.md` before export.
4. **Export (`skills/export-application/SKILL.md`)**
   - Save canonical state to `./.apply-a16z/state.json` plus review Markdown, plain-text copy-paste sheet, and JSON version record.
5. **Pitch Deck PDF (`skills/build-deck/SKILL.md`)**
   - Run `node scripts/generate-deck.js` to produce a clean 8–10 slide 16:9 HTML deck (with optional live product screenshots, SVG traction chart, structural competition table, bottom-up market math, and mandatory Team slide) ready for headless Chromium / Print-to-PDF.
6. **Founder Video Studio (`skills/video-studio/SKILL.md`)**
   - Run `node scripts/generate-video-studio.js` to open `./.apply-a16z/video-studio.html` — a local webcam recorder with 5 cue cards positioned right under the camera lens and optional Playwright product-demo B-roll stitching.
   - **Policy rule:** a16z speedrun's FAQ explicitly asks founders to speak on camera in their own voice — never generate an AI voice or AI avatar pitch.
7. **Browser Form Fill (`agents/form-filler.md`)**
   - With Playwright MCP installed, fill `speedrun.a16z.com/apply` directly from `./.apply-a16z/state.json`, upload `./.apply-a16z/pitch-deck.pdf`, and **STOP before Submit**.

---

## CLI Shortcuts (Any Terminal)

```bash
npx apply-a16z ingest . --website https://yourstartup.com
npx apply-a16z status
npx apply-a16z check
npx apply-a16z deck
npx apply-a16z video
```

---

## Runtime References

- `docs/a16z-speedrun-criteria.md` — official selection criteria, partner quotes, cohort status
- `docs/accepted-vs-rejected.md` — accepted founder patterns, 7 rejection triggers, partner tips
- `docs/scoring-rubric.md` — single authoritative scoring rubric (do not invent other weights)
- `docs/field-guide.md` — exact character-based limits and field rules
- `docs/a16z-big-ideas.md` — active a16z themes and partner calls for startups
- `docs/portfolio-patterns.md` — SR001–SR008 cohort patterns and velocity benchmarks
