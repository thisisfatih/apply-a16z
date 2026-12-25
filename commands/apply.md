---
name: apply
description: Start or resume your a16z speedrun application. Paste a repo and/or website URL to auto-ingest 75-85% of your application, answer only missing deltas, draft, score, cold-read, export, and generate deck/video/form-fill assets.
---

Invoke the `apply` skill to run the full a16z speedrun application pipeline.

If the user provides arguments with the command (e.g., `/apply https://github.com/org/repo https://startup.ai`, `/apply ./my-repo`, or `/apply we're building X with $20K MRR`), pass them straight into Stage 0.5 (`ingest-context`) so redundant intake questions are skipped automatically.

Pipeline stages:
1. Stage 0 — Orientation: brief overview (skip if resuming `./.apply-a16z/state.json`)
2. Stage 0.5 — Auto-Ingest: invoke `ingest-context` to read repo, website, CV/deck/prior app, and optional metrics CSV/connectors; write `./.apply-a16z/state.json`
3. Stage 1 — Delta-Only Founder Intake: confirm extracted summary, ask ONLY missing gaps (revenue/traction, required legal personal details, team split)
4. Stage 1.5 — RFS Alignment Check against `docs/a16z-big-ideas.md`
5. Stage 2 — Field Sync: load fields via `a16z-field-agent`
6. Stage 3 — Earned Secrets: invoke `earned-secrets` (tailored to what ingestion already surfaced)
7. Stage 4 — Answer Generation: draft all fields within exact character limits; persist to `./.apply-a16z/state.json`
8. Stage 5 — Eval + Cold Read + Export: invoke `eval-answers`, run `reviewer-agent` adversarial cold read, then `export-application`
9. Stage 6 — Finish Kit (optional): offer `/deck` (Pitch Deck PDF), `/video` (local founder recording studio), and `/fill` (browser auto-fill)

If `./.apply-a16z/state.json` exists, load it and resume from the current stage without repeating completed questions.
