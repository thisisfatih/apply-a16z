---
name: export-application
description: Packages approved a16z speedrun application answers into submission-ready formats. Invoked after eval-answers confirms all fields pass threshold. Produces a Markdown review copy, a fill-ready plain-text file with field-by-field copy-paste blocks, and optionally a JSON record for version tracking.
version: 1.0.0
---

# Export Application

Produce the final export after all answers are approved and every scored field is 3 or higher.

---

## Output 1 — Review Copy (`a16z-application-draft.md`)

Structure:
```markdown
# a16z Speedrun Application — [Company Name]
Generated: [date]
Eval score: [overall]/100

---

## [Field name]
**Character limit:** [limit if known]
**Score:** [n]/5

[Answer text]

---

[repeat for each field]
```

Save to: `./a16z-application-[company-slug]-[YYYY-MM-DD].md`

---

## Output 2 — Copy-Paste Sheet (`a16z-copypaste.txt`)

Plain text, no markdown. Each field block:
```
=== [FIELD NAME] ===
[Answer text — plain text only, no special chars that could break form inputs]

[blank line between fields]
```

Save to: `./a16z-copypaste-[company-slug]-[YYYY-MM-DD].txt`

---

## Output 3 — Version Record & Canonical State (`a16z-application.json` + `./.apply-a16z/state.json`)

Write TWO JSON files:

1. **Canonical workspace state** at `./.apply-a16z/state.json` (matching `${CLAUDE_PLUGIN_ROOT}/scripts/state.js` schema) with ALL structured form fields (`company`, `founders[]` personal details + experience, `answers`, `earnedSecret`, `traction`, `funding`, `referral`, `scores`, `artifacts`, `stage: "export"`). This lets `/deck`, `/video`, and `/fill` run cleanly even in a brand-new session.
2. **Version record** at `./a16z-application-[company-slug].json` (overwrite on re-export, bump version integer):
```json
{
  "company": "[name]",
  "generated": "[ISO date]",
  "version": 1,
  "eval_overall": [0-100],
  "fields": [
    {
      "field": "[field name]",
      "answer": "[answer text]",
      "score": [score],
      "char_count": [count]
    }
  ]
}
```

---

## Post-export checklist

Display after export:

```
EXPORT COMPLETE

Files written:
  .apply-a16z/state.json                (canonical state for /deck, /video, /fill)
  a16z-application-[slug]-[date].md     (review copy)
  a16z-copypaste-[slug]-[date].txt      (paste into form)
  a16z-application-[slug].json          (version record)

BEFORE YOU SUBMIT:
  [ ] Read every answer out loud. Fix anything that sounds like marketing copy.
  [ ] Verify every number is accurate. Do not submit estimates as facts.
  [ ] Check character limits on each field against the live form.
  [ ] Check your public LinkedIn, GitHub, and X profiles — partners review them.
  [ ] Run /deck if you want a generated 7-10 slide Pitch Deck PDF.
  [ ] Run /video for your local cue-card webcam studio (founders on camera, own voice).
  [ ] Run /fill to auto-fill speedrun.a16z.com/apply (stops before Submit).

a16z reviews on a rolling basis. Submit now — do not wait for the "perfect" version.
```
