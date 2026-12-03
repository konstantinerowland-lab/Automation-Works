// Tests the stage template's plan contract: the sequence catalog matches the sequences drawn in
// video/src/stage, the sample plan passes the checks, and the checks catch what they should.
// Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STAGE_SEQUENCES, VISUAL_PLAN_SCHEMA, checkVisualPlan } from '../lib/marketing/visual-plan.js';

const read = (p) => readFileSync(new URL(`../video/src/stage/${p}`, import.meta.url), 'utf8');
const list = (src, name) => [...src.match(new RegExp(`const ${name} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

// the catalog and the drawn sequence agree
const seqSrc = read('sequences/quoteGoesCold.tsx');
const seq = STAGE_SEQUENCES['quote-goes-cold'];
assert.deepEqual([...seqSrc.matchAll(/^ {2}(\w+): aim\(/gm)].map((m) => m[1]), seq.anchors, 'anchors match the sequence');
assert.deepEqual(list(seqSrc, 'CUES'), seq.cues, 'cues match the sequence');
assert.deepEqual(list(seqSrc, 'CAST'), seq.cast, 'cast keys match the sequence');
assert.ok(read('sequences/index.ts').includes("'quote-goes-cold': quoteGoesCold"), 'the sequence is registered');

// the sample plan is valid
const plan = JSON.parse(read('samples/plumber.json'));
assert.deepEqual(checkVisualPlan(plan), [], 'sample plan passes');
assert.equal(VISUAL_PLAN_SCHEMA.properties.sequence.enum[0], 'quote-goes-cold');

// the checks catch problems
const broken = structuredClone(plan);
broken.beats[0].camera.to = 'moon';
broken.beats[1].tag = 'Cosy kitchen table in the evening';
broken.cues.check = 'c:hello';
delete broken.cast.checkIn;
broken.alternatives = [];
const problems = checkVisualPlan(broken).join(' | ');
assert.match(problems, /camera to "moon"/);
assert.match(problems, /tag "Cosy kitchen table/);
assert.match(problems, /"hello" isn't spoken/);
assert.match(problems, /Cast "checkIn"/);
assert.match(problems, /Three treatments/);
assert.deepEqual(checkVisualPlan({ sequence: 'nope' }), ['Unknown sequence "nope".']);

// no production labels in the finished video: every tag in the sample is a day or time
for (const b of plan.beats) if (b.tag) assert.ok(b.tag.split(' ').length <= 4, b.tag);

console.log('Stage plan tests passed.');
