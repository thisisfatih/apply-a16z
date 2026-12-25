# Test: Score Application

Cases for `eval-answers` and `/score`. Use them after changing rubric weights or anchors.

---

## Case 1: Strong application (expected: 85+)

**Input:** `examples/sample-application/application.md`

**Expected:** overall 85-95, "Submit now", no field below 4.

**Failure:** any field below 4, or overall below 85.

---

## Case 2: Weak application (expected: 40 or less)

**Input:**
```
Founder experience: Our world-class founders have 30+ years of combined experience across Fortune 500 companies.
Team description: We are a passionate team.
One-liner: We are building a platform for enterprise digital transformation.
Startup description: Companies struggle with inefficient workflows. Our AI-powered platform leverages machine learning to streamline operations.
Traction notes: Strong early interest, in conversations with potential customers.
```

**Expected:** overall 20-40, "Rethink framing", every field 2 or lower, export blocked.

**Failure:** overall above 40, or any field above 2.

---

## Case 3: Mixed application (expected: 50-65)

**Input:**
```
Founder experience (A): 3 years managing DOT compliance at a regional carrier.
Founder experience (B): 4 years dispatch operations.
Team description: Two ex-operators. No engineers; contracted the first version.
One-liner: Driver compliance tracking for trucking companies. 40 paying customers.
Startup description: DOT violations cost carriers $11K per incident. We monitor driver logs in real time and alert before violations. Integrates with ELDs.
Traction notes: 40 customers, $120K ARR. Not tracking churn or growth yet.
```

**Expected:** overall 50-65. Founder experience 2-3. Team description 2-3 (contracted build). Export blocked if any field is 2. Momentum 3 (no timeline). Startup description 3 (no earned secret).

**Failure:** team description above 3, or one-liner below 4.

---

## Case 4: Great team, two weeks in, no revenue (expected: 75-95)

**Input:**
```
Founder experience (A): Ran returns for a 3PL 5 years, processed 200K returns, built the triage tool 3 warehouses still use.
Founder experience (B): Wrote an OSS barcode library (4K GitHub stars). Shipped warehouse scanning to 600 devices.
Team description: Worked together 3 years at the same 3PL. She ran ops, he built the tooling she used.
One-liner: Returns triage for 3PL warehouses: photo in, resell-or-scrap decision out
Startup description: 3PLs re-shelve returns by gut; we saw resellable stock scrapped daily because grading takes longer than the item is worth. Phone photo in, decision out. Vision models got cheap enough this year to grade a $15 item.
Traction notes: Started 2 weeks ago. Prototype used daily at one named warehouse since day 9. 11 warehouse managers interviewed, 3 asked for a pilot.
```

**Expected:** overall 75-95. Founder experience 5. Momentum 4 or higher. No penalty for missing revenue.

**Failure:** momentum below 4, or vc-critic calls missing revenue the fatal flaw.

---

## Case 5: Over the character limit (expected: export blocked)

**Input:** Case 1 with a 130-character one-liner.

**Expected:** one-liner scores 1, export blocked, a version of 100 characters or fewer offered.
