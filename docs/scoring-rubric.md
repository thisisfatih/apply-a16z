# Scoring Rubric

The single rubric. `eval-answers`, `/score`, `/sharpen`, `vc-critic` and `application-coach` all score with it.

Fields match the live form. Weights follow current speedrun guidance: reviewers spend most of their time on team and bio, and momentum counts even without numbers. See `a16z-speedrun-criteria.md`.

## Score scale

| Score | Meaning | Action |
|-------|---------|--------|
| 5 | Excellent, submit as-is | None |
| 4 | Good | Optional sharpen |
| 3 | Adequate, one core element thin | Sharpen before submit |
| 2 | Weak, core element missing | Revise. Blocks export |
| 1 | Does not answer the question | Rewrite. Blocks export |

## Cross-cutting checks (apply to every field)

- **Specificity** — numbers, names, dates, events. No number, name or date in a long field caps it at 2.
- **Earned secret** — something an informed outsider would not know.
- **Velocity** — what happened, in how long.
- **Voice** — active, direct, no forbidden phrases.
- **Truth** — every claim comes from the founder. An invented or unverifiable claim scores 1.
- **Limit** — over the character limit scores 1. The form will not accept it.

## Field rubrics

### Founder experience (1000 characters, per founder) — 25%
Score each founder. Field score is the average.
- 5: Specific things built, shipped or sold, with outcomes. Explains why this person for this problem. Unafraid to brag.
- 4: Real outputs, link to this problem implied
- 3: Mix of outputs and credentials
- 2: Employers, degrees, years of experience
- 1: Adjectives only, or empty

### Team description (1000 characters) — 15%
- 5: How they met, what they shipped together, who builds and who sells, proof of each. Solo founder: states it and shows how the gap is covered.
- 4: Split and history clear, little joint output
- 3: Roles listed, relationship unexplained
- 2: Generic praise or advisor list
- 1: No team information

### Startup description (800 characters) — 30%
- 5: Named problem owner, mechanism, earned secret, why now, and evidence, all fitting the limit
- 4: All present, one slightly vague
- 3: Clear what it does, not why it works or why now
- 2: Describes the market more than the product
- 1: Platform-speak with no concrete product

### One-liner (100 characters) — 10%
- 5: What, for whom, plus outcome or proof. No adjectives.
- 4: Clear who and what, no outcome or proof
- 3: Understandable but generic
- 2: Could describe 10 other companies
- 1: Tagline

### Momentum (traction section and traction notes; else startup description) — 20%
Score the slope. A number is one kind of evidence, not the only kind.
- 5: Fast, dated progress with outside proof. Either revenue or usage with growth and denominator, or pre-revenue: shipped product plus named users, LOIs or interviews, with a timeline.
- 4: Real progress and timeline, one of denominator, growth or outside proof missing
- 3: Numbers or activity with no time context
- 2: "Early traction", "positive feedback", nothing checkable
- 1: Nothing built, nobody contacted

### Anything else (1000 characters, optional)
Unscored. Flag it if it repeats other fields or exceeds the limit. Reapplicants: it should state what changed.

## Overall score

```
overall = 20 * (0.25*experience + 0.15*team_description + 0.30*startup_description
                + 0.10*one_liner + 0.20*momentum)
```

## Export gate

Every scored field must be 3 or higher. A 3 is flagged for sharpening.

## Verdict bands

| Overall | Verdict |
|---------|---------|
| 85-100 | Submit now |
| 70-84 | Sharpen 1-2 weak fields |
| 55-69 | Revise 3+ fields |
| <55 | Rethink framing, run /research |

## Deck and video (checked, not scored)

Report as a checklist beside the score.

- Deck: has a team slide. Shows what text cannot: traction chart, product visuals, competitive landscape, market map. 7-10 slides.
- Video (optional, recommended): founders speak on camera, own voice, no AI voice. Says who they are and what they are building.
