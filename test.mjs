// test.mjs — SPREADWRIGHT logic audit: title numbers, planting fairness,
// spread infection, bank/false/hint arithmetic, win/lose. Run: node test.mjs

import assert from 'node:assert/strict';
import { SCENES, THEMES, FORGERY_TYPES, TOTAL_PLANTED } from './game/src/themes.js';
import { buildScene, campaignAudit } from './game/src/generator.js';
import {
  newScore, applyFind, applyFalseClick, applyBank, applyHint, hintCost,
  advanceSpread, infectNeighbour, remainingCount, gradeFor, sceneOutcome,
  MAX_TOTAL_PER_SCENE,
} from './game/src/logic.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// Title numbers are real: 24 scenes, 192 planted, 12 themes, 12 forgery types.
check('title numbers: 24 scenes / 192 planted / 12 themes / 12 types', () => {
  assert.equal(SCENES.length, 24);
  assert.equal(TOTAL_PLANTED, 192);
  assert.equal(THEMES.length, 12);
  assert.equal(FORGERY_TYPES.length, 12);
  const audit = campaignAudit();
  assert.equal(audit.scenes, 24);
  assert.equal(audit.planted, 192);
  assert.deepEqual(audit.typesUsed, [...FORGERY_TYPES].sort());
});

check('every scene plants exactly 8 differences, all registered with positions', () => {
  for (const scene of SCENES) {
    const built = buildScene(scene.index);
    assert.equal(built.differences.length, 8, scene.name);
    for (const d of built.differences) {
      assert.ok(FORGERY_TYPES.includes(d.type), d.type);
      assert.ok(d.x > 0 && d.x < 612 && d.y > 0 && d.y < 500, `${scene.name} ${d.type} in frame`);
    }
    assert.ok(built.original.length >= 34, 'dense decoys');
  }
});

check('seed determinism: same scene builds byte-identical twins', () => {
  const a = buildScene(7);
  const b = buildScene(7);
  assert.equal(JSON.stringify(a.original), JSON.stringify(b.original));
  assert.equal(JSON.stringify(a.altered), JSON.stringify(b.altered));
  assert.equal(JSON.stringify(a.differences.map((d) => d.type)), JSON.stringify(b.differences.map((d) => d.type)));
});

check('no accidental differences: untouched objects are identical clones', () => {
  for (const scene of SCENES) {
    const built = buildScene(scene.index);
    const touched = new Set(built.differences.map((d) => d.objectId));
    for (const d of built.differences) if (d.partnerId !== undefined) touched.add(d.partnerId);
    for (const orig of built.original) {
      if (touched.has(orig.id)) continue;
      const twin = built.altered.find((o) => o.id === orig.id);
      assert.deepEqual(twin, orig, `${scene.name} object ${orig.id}`);
    }
  }
});

check('bank-or-push arithmetic: find, multiplier, bank, false burn, hint half', () => {
  const s = newScore();
  assert.equal(applyFind(s), 50);
  assert.equal(applyFind(s), 100);
  assert.equal(applyFind(s), 150);
  assert.equal(s.unbanked, 300);
  assert.equal(s.multiplier, 3);
  assert.equal(hintCost(s), 150);
  assert.equal(applyHint(s), 150);
  assert.equal(s.unbanked, 150);
  assert.equal(applyBank(s), 150);
  assert.equal(s.banked, 150);
  assert.equal(s.unbanked, 0);
  applyFind(s); applyFind(s);
  const { burned, timePenalty } = applyFalseClick(s);
  assert.equal(burned, 150);
  assert.equal(timePenalty, 5);
  assert.equal(s.unbanked, 0);
  assert.equal(s.multiplier, 1);
  assert.equal(s.falseAlarms, 1);
  assert.equal(s.banked, 150, 'banked points survive a false click');
});

check('spread: a burst forgery infects a neighbour and the counter rises', () => {
  const built = buildScene(0);
  const before = remainingCount(built.differences);
  const source = built.differences[0];
  source.spread = 0.999;
  const born = advanceSpread(built.differences, 1, MAX_TOTAL_PER_SCENE, (src) =>
    infectNeighbour(built.altered, built.differences, src, 500));
  assert.equal(born.length, 1);
  assert.equal(born[0].type, 'infection');
  assert.equal(born[0].infected, true);
  built.differences.push(born[0]);
  assert.equal(remainingCount(built.differences), before + 1, 'counter went UP');
  const victim = built.altered.find((o) => o.id === born[0].objectId);
  assert.equal(victim.infected, true);
  assert.equal(victim.color, '#8b2fc9');
  const originalVictim = built.original.find((o) => o.id === born[0].objectId);
  assert.notEqual(originalVictim.color, '#8b2fc9', 'original panel untouched');
  assert.equal(source.hasSpread, true, 'each forgery spreads at most once');
});

check('spread respects the per-scene cap and found forgeries never spread', () => {
  const built = buildScene(3);
  built.differences.forEach((d) => { d.spread = 0.999; });
  built.differences[0].found = true;
  const born = advanceSpread(built.differences, 1, built.differences.length, (src) =>
    infectNeighbour(built.altered, built.differences, src, 600));
  assert.equal(born.length, 0, 'cap blocks new infections');
});

check('win / lose / grade outcomes', () => {
  const built = buildScene(5);
  assert.equal(sceneOutcome(built.differences, 60), 'playing');
  assert.equal(sceneOutcome(built.differences, 0), 'lost');
  built.differences.forEach((d) => { d.found = true; });
  assert.equal(sceneOutcome(built.differences, 0), 'won');
  const rich = newScore(); rich.banked = 4000;
  assert.equal(gradeFor(rich, 90, 8), 'S');
  const poor = newScore(); poor.falseAlarms = 6;
  assert.equal(gradeFor(poor, 0, 8), 'C');
});

console.log(`\n${passed}/8 SPREADWRIGHT checks passed — 24 scenes, 192 planted, 12 themes, 12 forgery types verified.`);
