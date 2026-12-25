/**
 * check-examples.js
 * The sample applications are calibration artifacts. Verify that they respect the
 * form's character limits and that their stated scores match the rubric formula.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'examples', 'sample-application');
// Minimum overall score per sample.
const SAMPLES = { 'application.md': 85, 'application-pre-revenue.md': 70 };
// Form limits by answer heading, and weights by score row. Mirrors docs/scoring-rubric.md.
const LIMITS = {
  'Founder experience': 1000,
  'Team description': 1000,
  'One-liner': 100,
  'Startup description': 800,
  'Momentum': 1000,
};
const WEIGHTS = {
  'Founder experience': 25,
  'Team description': 15,
  'Startup description': 30,
  'One-liner': 10,
  'Momentum': 20,
};

let errors = 0;
const fail = (msg) => {
  console.error(`FAIL: ${msg}`);
  errors++;
};

for (const [name, minimum] of Object.entries(SAMPLES)) {
  const text = fs.readFileSync(path.join(DIR, name), 'utf8');
  const sections = text.split(/^## /m);

  for (const [field, limit] of Object.entries(LIMITS)) {
    const matching = sections.filter((section) => section.startsWith(field));
    if (matching.length === 0) fail(`${name}: missing "${field}"`);
    for (const section of matching) {
      const answer = (section.match(/^```text limit=\d+\n([\s\S]*?)\n```$/m) || [])[1];
      if (!answer) fail(`${name}: "${field}" has no answer block`);
      else if ([...answer].length > limit) {
        fail(`${name}: "${field}" is ${[...answer].length}/${limit} characters`);
      }
    }
  }

  let total = 0;
  for (const [field, weight] of Object.entries(WEIGHTS)) {
    const row = text.match(new RegExp(`^\\| ${field} \\| (\\d+)% \\| ([\\d.]+) \\|`, 'm'));
    if (!row) {
      fail(`${name}: no score row for "${field}"`);
      continue;
    }
    const score = Number(row[2]);
    if (Number(row[1]) !== weight) fail(`${name}: "${field}" weight ${row[1]}%, expected ${weight}%`);
    if (score < 3 || score > 5) fail(`${name}: "${field}" score ${score} fails the export gate`);
    if (minimum >= 85 && score < 4) fail(`${name}: "${field}" below 4 in the strong sample`);
    total += (weight / 100) * score * 20;
  }

  const computed = Math.round(total + 1e-9);
  const stated = Number((text.match(/\*\*Overall: (\d+)\/100/) || [])[1]);
  if (computed !== stated) fail(`${name}: stated ${stated}/100, table computes ${computed}/100`);
  if (stated < minimum) fail(`${name}: score ${stated} below minimum ${minimum}`);
}

if (errors) process.exit(1);
console.log(`OK: ${Object.keys(SAMPLES).length} sample applications within limits and scored correctly`);
