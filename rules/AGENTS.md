# apply-a16z — Antigravity Plugin Rules

Activate this workflow whenever the user asks to apply to **a16z speedrun**, draft/score/sharpen an a16z application, build a speedrun pitch deck PDF, or prepare a speedrun founder video.

## Path resolution

Skills and docs reference `${CLAUDE_PLUGIN_ROOT}` for Claude Code compatibility. Inside Antigravity (`agy`), resolve `${CLAUDE_PLUGIN_ROOT}` to this plugin's directory (the parent folder of `rules/AGENTS.md`, containing `skills/`, `docs/`, `agents/`, and `scripts/`).

## Zero-friction pipeline (persist state to `./.apply-a16z/state.json`)

1. **Auto-Ingest (`ingest-context` skill):** Run `node <plugin-root>/scripts/ingest-repo.js <repo-path> --website <url> [--csv <metrics.csv>] --json`, inspect website & any CV/deck/prior app, check LinkedIn/GitHub/X footprint, and show one Extraction Card + Gap List.
2. **Delta-Only Intake & Drafting (`apply` skill):** Skip everything already extracted. Ask only missing revenue/users, co-founder split, required legal personal fields, and 1–2 sharpened `earned-secrets` probes. Draft all fields within exact character limits (100 / 800 / 1000 chars).
3. **Evaluate & Cold Read (`eval-answers` skill + `agents/reviewer-agent.md`):** Score strictly with `docs/scoring-rubric.md` (no invented weights; every field ≥3 to export), check `docs/accepted-vs-rejected.md`, and run an adversarial cold read.
4. **Export (`export-application` skill):** Save canonical state to `./.apply-a16z/state.json` + Markdown review, plain-text copy-paste, and JSON version record.
5. **Pitch Deck PDF (`build-deck` skill):** Run `node <plugin-root>/scripts/generate-deck.js` for a clean 8–10 slide 16:9 HTML/PDF deck (mandatory Team slide, bottom-up market, structural competition, SVG traction chart).
6. **Founder Video Studio (`video-studio` skill):** Run `node <plugin-root>/scripts/generate-video-studio.js` for `./.apply-a16z/video-studio.html` (lens-level cue cards + local WebRTC recorder). **Policy:** a16z FAQ requires founders to speak on camera in their own voice — never generate an AI voice or avatar pitch.
7. **Browser Fill (`agents/form-filler.md`):** Fill `speedrun.a16z.com/apply` from `./.apply-a16z/state.json`, upload `./.apply-a16z/pitch-deck.pdf`, and **STOP before Submit**.
