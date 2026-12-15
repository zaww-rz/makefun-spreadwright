// logic.js — pure rules of SPREADWRIGHT, shared by the game and test.mjs.
// The physical rule: an unfound forgery's spread meter fills; when it bursts it
// infects a neighbouring object in the ALTERED panel, birthing a new difference.
// The second layer: bank-or-push — finds build unbanked points at a multiplier,
// a false click burns the unbanked pile, BANK locks it away safe.

export const MAX_TOTAL_PER_SCENE = 14;
export const FALSE_CLICK_TIME_PENALTY = 5;
export const FIND_BASE_POINTS = 50;

export function newScore() {
  return { banked: 0, unbanked: 0, multiplier: 1, streak: 0, falseAlarms: 0, flickerCharges: 3 };
}

// A correct find: streak and multiplier climb, points pile up unbanked at risk.
export function applyFind(score) {
  score.streak += 1;
  score.multiplier = Math.min(8, score.streak);
  const gained = FIND_BASE_POINTS * score.multiplier;
  score.unbanked += gained;
  return gained;
}

// A false click burns every unbanked point and costs five seconds.
export function applyFalseClick(score) {
  const burned = score.unbanked;
  score.unbanked = 0;
  score.streak = 0;
  score.multiplier = 1;
  score.falseAlarms += 1;
  return { burned, timePenalty: FALSE_CLICK_TIME_PENALTY };
}

// BANK moves the risky pile into the safe score.
export function applyBank(score) {
  const moved = score.unbanked;
  score.banked += moved;
  score.unbanked = 0;
  score.streak = 0;
  score.multiplier = 1;
  return moved;
}

// A quadrant hint costs half the unbanked pile, rounded up.
export function hintCost(score) {
  return Math.ceil(score.unbanked / 2);
}

export function applyHint(score) {
  const cost = hintCost(score);
  score.unbanked -= cost;
  return cost;
}

// Advance every unfound forgery's spread meter; returns newly infected diffs.
// `infect(diff)` must mutate the altered panel and return the new difference
// record (or null when no neighbour is available / the scene cap is hit).
export function advanceSpread(differences, dtSeconds, totalCap, infect) {
  const born = [];
  for (const diff of differences) {
    if (diff.found || diff.hasSpread) continue;
    diff.spread = Math.min(1, diff.spread + diff.spreadRate * dtSeconds);
    if (diff.spread >= 1 && differences.length + born.length < totalCap) {
      const child = infect(diff);
      if (child) {
        diff.hasSpread = true;
        diff.spread = 0;
        born.push(child);
      } else {
        diff.spread = 0.92; // retry shortly; neighbour may free up
      }
    }
  }
  return born;
}

// Pick the nearest still-honest altered object to infect, within reach.
export function nearestInfectableNeighbour(altered, differences, sourceDiff) {
  const busy = new Set(differences.map((d) => d.objectId));
  let best = null;
  let bestDist = 230;
  for (const obj of altered) {
    if (obj.removed || obj.infected || busy.has(obj.id)) continue;
    const dist = Math.hypot(obj.x - sourceDiff.altX, obj.y - sourceDiff.altY);
    if (dist > 46 && dist < bestDist) { best = obj; bestDist = dist; }
  }
  return best;
}

// Infect a neighbour: it turns forger-purple in ALTERED only — a brand new
// difference the counter must now include, tendril drawn back to its parent.
export function infectNeighbour(altered, differences, sourceDiff, nextId) {
  const victim = nearestInfectableNeighbour(altered, differences, sourceDiff);
  if (!victim) return null;
  victim.infected = true;
  victim.color = '#8b2fc9';
  victim.pattern = 'dots';
  return {
    id: nextId,
    type: 'infection',
    objectId: victim.id,
    x: victim.x, y: victim.y, altX: victim.x, altY: victim.y,
    parentX: sourceDiff.altX, parentY: sourceDiff.altY,
    found: false,
    spread: 0,
    spreadRate: sourceDiff.spreadRate * 0.8,
    hasSpread: false,
    infected: true,
  };
}

export function remainingCount(differences) {
  return differences.filter((d) => !d.found).length;
}

export function foundCount(differences) {
  return differences.filter((d) => d.found).length;
}

// Scene grade from banked score, time left and false alarms.
export function gradeFor(score, timeLeft, total) {
  const value = score.banked + score.unbanked + timeLeft * 4 - score.falseAlarms * 120;
  const par = total * 260;
  if (value >= par * 1.25) return 'S';
  if (value >= par) return 'A';
  if (value >= par * 0.62) return 'B';
  return 'C';
}

export function sceneOutcome(differences, timeLeft) {
  if (remainingCount(differences) === 0) return 'won';
  if (timeLeft <= 0) return 'lost';
  return 'playing';
}
