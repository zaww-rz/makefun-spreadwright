// generator.js — builds one twin scene from a single object list.
// The ALTERED panel is a clone of ORIGINAL with exactly N planted forgeries,
// so there is never an accidental difference the player could fairly click.

import { SCENES, FORGERY_TYPES, themeById } from './themes.js';

export const SCENE_W = 612;
export const SCENE_H = 500;

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const LABEL_WORDS = ['OPEN', 'SALE', 'NEW', 'HOT', 'FRESH', 'No.5', 'EST 9', 'PIER', 'CAFE', 'TAXI', 'MINT', 'GOLD'];
const LABEL_SWAPS = { OPEN: 'SHUT', SALE: 'SOLD', NEW: 'OLD', HOT: 'ICE', FRESH: 'STALE', 'No.5': 'No.9', 'EST 9': 'EST 3', PIER: 'PEIR', CAFE: 'CAFF', TAXI: 'TAXO', MINT: 'MONT', GOLD: 'GLOD' };

// Lay decoys on a jittered grid so panels look crowded yet every object is clickable.
function layOutObjects(rng, theme, count) {
  const cols = 7;
  const rows = Math.ceil(count / cols);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) cells.push({ c, r });
  }
  const picked = shuffle(rng, cells).slice(0, count);
  return picked.map((cell, i) => {
    const kind = theme.kinds[Math.floor(rng() * theme.kinds.length)];
    const labelled = kind === 'sign' || kind === 'book' || kind === 'ticket' || rng() < 0.22;
    return {
      id: i,
      kind,
      x: 52 + cell.c * ((SCENE_W - 104) / (cols - 1)) + (rng() - 0.5) * 26,
      y: 86 + cell.r * ((SCENE_H - 170) / Math.max(1, rows - 1)) + (rng() - 0.5) * 22,
      size: 30 + rng() * 17,
      color: theme.palette[Math.floor(rng() * theme.palette.length)],
      color2: theme.palette[Math.floor(rng() * theme.palette.length)],
      pattern: ['plain', 'stripes', 'dots'][Math.floor(rng() * 3)],
      label: labelled ? LABEL_WORDS[Math.floor(rng() * LABEL_WORDS.length)] : '',
      rot: (rng() - 0.5) * 0.16,
      flip: rng() < 0.5 ? 1 : -1,
      count: rng() < 0.3 ? 3 : 1,
      shadowDx: 7,
      removed: false,
      infected: false,
    };
  });
}

function cloneObjects(objects) {
  return objects.map((o) => ({ ...o }));
}

// Apply one forgery type to the altered clone; returns the difference record.
function plantForgery(rng, theme, original, altered, type, usedIds, extraId) {
  const free = altered.filter((o) => !usedIds.has(o.id) && o.id < 900);
  const pick = (pool) => pool[Math.floor(rng() * pool.length)];
  if (type === 'added') {
    const spot = pick(free);
    const obj = {
      id: extraId, kind: pick(theme.kinds), x: spot.x + 34, y: spot.y - 30,
      size: 34, color: theme.accent, color2: '#ffffff', pattern: 'dots',
      label: '', rot: 0.12, flip: 1, count: 1, shadowDx: 7, removed: false, infected: false,
    };
    altered.push(obj);
    return { type, objectId: obj.id, x: obj.x, y: obj.y, altX: obj.x, altY: obj.y };
  }
  let pool = free;
  if (type === 'text-changed') pool = free.filter((o) => o.label) ;
  if (pool.length === 0) pool = free;
  const target = pick(pool);
  usedIds.add(target.id);
  const before = original.find((o) => o.id === target.id);
  const diff = { type, objectId: target.id, x: before.x, y: before.y, altX: target.x, altY: target.y };
  if (type === 'missing') target.removed = true;
  if (type === 'recolor') {
    const others = theme.palette.filter((c) => c !== target.color);
    target.color = pick(others);
  }
  if (type === 'shifted') { target.x += target.x < SCENE_W / 2 ? 44 : -44; target.y += 12; diff.altX = target.x; diff.altY = target.y; }
  if (type === 'resized') target.size = Math.round(target.size * 1.55);
  if (type === 'rotated') target.rot += 0.85;
  if (type === 'pattern') target.pattern = target.pattern === 'stripes' ? 'dots' : 'stripes';
  if (type === 'count') target.count = target.count === 3 ? 1 : 3;
  if (type === 'mirrored') target.flip = -target.flip;
  if (type === 'text-changed') {
    if (!target.label) { target.label = 'OPEN'; before.label = 'OPEN'; }
    target.label = LABEL_SWAPS[before.label] || 'SHUT';
  }
  if (type === 'shadow-moved') target.shadowDx = -34;
  if (type === 'swapped-pair') {
    const partner = pick(free.filter((o) => o.id !== target.id && Math.abs(o.x - target.x) > 130));
    if (partner) {
      usedIds.add(partner.id);
      const px = partner.x; const py = partner.y;
      partner.x = target.x; partner.y = target.y;
      target.x = px; target.y = py;
      diff.altX = target.x; diff.altY = target.y;
      diff.partnerId = partner.id;
      diff.partnerX = before.x; diff.partnerY = before.y;
    } else {
      target.color = theme.accent;
      diff.type = 'recolor';
    }
  }
  return diff;
}

// Build scene `sceneIndex`: original objects, altered clone, planted differences.
export function buildScene(sceneIndex) {
  const scene = SCENES[sceneIndex];
  const theme = themeById(scene.themeId);
  const rng = makeRng(scene.seed);
  const original = layOutObjects(rng, theme, scene.decoys);
  const altered = cloneObjects(original);
  // Rotate through all 12 forgery types across scenes; 8 planted per scene.
  const types = [];
  for (let i = 0; i < scene.differences; i++) {
    types.push(FORGERY_TYPES[(sceneIndex * 5 + i * 7) % FORGERY_TYPES.length]);
  }
  const usedIds = new Set();
  const differences = types.map((type, i) => {
    const d = plantForgery(rng, theme, original, altered, type, usedIds, 900 + i);
    return {
      ...d,
      id: i,
      found: false,
      spread: 0.12 + rng() * 0.4,
      spreadRate: 1 / scene.spreadSeconds * (0.75 + rng() * 0.6),
      hasSpread: false,
      infected: false,
    };
  });
  return { scene, theme, original, altered, differences };
}

// Every forgery type actually planted across the campaign (for the title audit).
export function campaignAudit() {
  const typesUsed = new Set();
  let planted = 0;
  for (const scene of SCENES) {
    const built = buildScene(scene.index);
    planted += built.differences.length;
    for (const d of built.differences) typesUsed.add(d.type);
  }
  return { scenes: SCENES.length, planted, typesUsed: [...typesUsed].sort() };
}
