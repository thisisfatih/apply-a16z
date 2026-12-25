---
name: score
description: Score a draft or completed application against a16z speedrun criteria. Use this on answers the founder already wrote, imported drafts, or to re-score after edits. Returns a weighted score table and prioritized fix list.
---

Invoke the `eval-answers` skill.

Accept input as:
- Current session draft (if /apply was run earlier in this session)
- Pasted answers (founder pastes their existing draft)
- File path to a previously exported `a16z-application-*.md`

Run the eval-answers protocol against `${CLAUDE_PLUGIN_ROOT}/docs/scoring-rubric.md`:
- Each form field scored 1-5, weighted to 0-100
- Character limits checked
- Revised draft for any field below 4
- Deck and video checklist
- `vc-critic` agent pass for the fatal flaw

Then show the export gate:
- All fields 3 or higher: offer to run `/apply` export stage
- Any field below 3: block export, list required fixes

Offer to run `/sharpen` on the lowest-scoring field.
