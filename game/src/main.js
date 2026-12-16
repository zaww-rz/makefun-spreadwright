// main.js — SPREADWRIGHT game loop, state machine, input and HUD.
// Unfound forgeries infect their neighbours in the ALTERED panel, so the order
// you hunt in is a decision: chase the one about to spread, or bank your streak?

import { SCENES, THEMES, themeById } from './themes.js';
import { buildScene, SCENE_W, SCENE_H } from './generator.js';
import {
  newScore, applyFind, applyFalseClick, applyBank, applyHint, hintCost,
  advanceSpread, infectNeighbour, remainingCount, foundCount, gradeFor,
  sceneOutcome, MAX_TOTAL_PER_SCENE,
} from './logic.js';
import {
  roundRect, drawPanelBackdrop, drawObject, drawTendril, drawFoundMarker,
  drawSpreadMeter, drawDetective, drawForger,
} from './render.js';
import * as sfx from './audio.js';

const W = 1280;
const H = 720;
const PANEL_Y = 116;
const LEFT_X = 24;
const RIGHT_X = 644;
const params = new URLSearchParams(location.search);
const QA = params.get('qa') === '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'menu',
  sceneIndex: 0,
  built: null,
  score: newScore(),
  timeLeft: 0,
  grades: Array(24).fill(null),
  unlocked: 1,
  hintQuad: null,
  flickerUntil: 0,
  particles: [],
  floaters: [],
  flashUntil: 0,
  message: '',
  messageUntil: 0,
  pulse: 0,
  muted: false,
  infections: 0,
  nextDiffId: 100,
};
let buttons = [];

function now() { return performance.now() / 1000; }

function startScene(index) {
  game.sceneIndex = index;
  game.built = buildScene(index);
  game.score = newScore();
  game.timeLeft = game.built.scene.timeLimit;
  game.hintQuad = null;
  game.flickerUntil = 0;
  game.particles = [];
  game.floaters = [];
  game.infections = 0;
  game.nextDiffId = 100;
  game.state = 'playing';
  say(`Scene ${index + 1}: ${game.built.scene.name} — find ${game.built.differences.length} forgeries!`, 3.2);
}

function say(text, seconds) {
  game.message = text;
  game.messageUntil = now() + (seconds || 2.4);
}

function burst(panelX, x, y, color, n) {
  for (let i = 0; i < (n || 22); i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    game.particles.push({
      x: panelX + x, y: PANEL_Y + y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.85, color, r: 2.5 + Math.random() * 3.5,
    });
  }
}

function floater(panelX, x, y, text, color) {
  game.floaters.push({ x: panelX + x, y: PANEL_Y + y - 34, text, color, life: 1.5 });
}

function completeScene() {
  const auto = applyBank(game.score);
  const grade = gradeFor(game.score, Math.ceil(game.timeLeft), game.built.differences.length);
  game.grades[game.sceneIndex] = grade;
  game.unlocked = Math.max(game.unlocked, Math.min(24, game.sceneIndex + 2));
  game.state = game.sceneIndex === 23 ? 'campaign-complete' : 'scene-complete';
  if (auto > 0) say(`Final BANK +${auto} — grade ${grade}!`, 4);
  sfx.playWin();
}

function loseScene() {
  game.state = 'game-over';
  sfx.playLose();
}

function clickPanel(panelX, sx, sy, isAltered) {
  if (game.state !== 'playing') return;
  const diffs = game.built.differences;
  let best = null;
  let bestDist = 56;
  for (const d of diffs) {
    if (d.found) continue;
    const spots = isAltered
      ? [[d.altX, d.altY]]
      : [[d.x, d.y], ...(d.partnerX !== undefined ? [[d.partnerX, d.partnerY]] : [])];
    for (const [px, py] of spots) {
      const dist = Math.hypot(px - sx, py - sy);
      if (dist < bestDist) { best = d; bestDist = dist; }
    }
  }
  if (best) {
    best.found = true;
    const gained = applyFind(game.score);
    burst(LEFT_X, best.x, best.y, '#06d6a0');
    burst(RIGHT_X, best.altX, best.altY, '#ffd166');
    floater(panelX, sx, sy, `+${gained} unbanked ×${game.score.multiplier}`, '#06d6a0');
    sfx.playFind(game.score.multiplier);
    if (sceneOutcome(diffs, game.timeLeft) === 'won') completeScene();
    else if (remainingCount(diffs) === 1) say('One forgery left — do not let it spread!', 2.6);
  } else {
    const { burned } = applyFalseClick(game.score);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.flashUntil = now() + 0.55;
    floater(panelX, sx, sy, burned > 0 ? `FALSE CLICK — ${burned} burned!` : 'FALSE CLICK −5s', '#ff2e55');
    say('False click! Unbanked pile burned, −5 seconds.', 2.2);
    sfx.playFalse();
    if (game.timeLeft <= 0) loseScene();
  }
}

function doBank() {
  if (game.state !== 'playing' || game.score.unbanked <= 0) return;
  const moved = applyBank(game.score);
  floater(LEFT_X + 300, 0, 60, `BANKED +${moved}`, '#ffd166');
  burst(LEFT_X + 300, 0, 40, '#ffd166', 30);
  say(`Banked ${moved} safe points. Push again?`, 2.2);
  sfx.playBank();
}

function doHint() {
  if (game.state !== 'playing') return;
  const unfound = game.built.differences.filter((d) => !d.found);
  if (!unfound.length) return;
  const cost = applyHint(game.score);
  const target = unfound[Math.floor(Math.random() * unfound.length)];
  game.hintQuad = {
    x: target.x < SCENE_W / 2 ? 0 : SCENE_W / 2,
    y: target.y < SCENE_H / 2 ? 0 : SCENE_H / 2,
    until: now() + 3.4,
    cost,
  };
  say(cost > 0 ? `Hint quadrant shown — paid ${cost} unbanked.` : 'Hint quadrant shown (no unbanked to pay).', 2.6);
  sfx.playHint();
}

function doFlicker() {
  if (game.state !== 'playing' || game.score.flickerCharges <= 0) return;
  game.score.flickerCharges -= 1;
  game.flickerUntil = now() + 1.15;
  say(`Flicker comparator! ${game.score.flickerCharges} charges left.`, 2);
  sfx.playHint();
}

function update(dt) {
  game.pulse += dt;
  for (const p of game.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floaters) { f.y -= 34 * dt; f.life -= dt; }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  if (game.state !== 'playing') return;
  game.timeLeft -= dt;
  const born = advanceSpread(game.built.differences, dt, MAX_TOTAL_PER_SCENE, (source) =>
    infectNeighbour(game.built.altered, game.built.differences, source, game.nextDiffId++));
  for (const child of born) {
    game.built.differences.push(child);
    game.infections += 1;
    burst(RIGHT_X, child.altX, child.altY, '#c77dff', 34);
    floater(RIGHT_X, child.altX, child.altY, 'INFECTED! +1 LEFT', '#c77dff');
    say('A forgery spread! Its neighbour is infected — counter went UP.', 3);
    sfx.playSpread();
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    if (sceneOutcome(game.built.differences, 0) === 'lost') loseScene();
  }
}

// ---------- drawing helpers ----------
function text(str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 800} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(id, x, y, w, h, label, fill, labelColor, size) {
  roundRect(ctx, x, y, w, h, 11);
  ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = 'rgba(16,10,30,0.9)'; ctx.lineWidth = 2.6; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, size || 19, labelColor || '#ffffff', 'center', 900);
  buttons.push({ id, x, y, w, h });
}

function drawHeader() {
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, '#241243');
  grad.addColorStop(0.55, '#3c096c');
  grad.addColorStop(1, '#5a189a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 56);
  text('SPREADWRIGHT', 22, 29, 32, '#ffea00', 'left', 900);
  text('Unfound forgeries infect neighbours — hunt before it spreads!', 308, 29, 20, '#ffffff', 'left', 800);
  text('24 SCENES • 192 FORGERIES', 1258, 19, 17, '#e0aaff', 'right', 900);
  text('12 THEMES • 12 FORGERY TYPES', 1258, 41, 17, '#e0aaff', 'right', 900);
}

function drawHud() {
  ctx.fillStyle = '#181226';
  ctx.fillRect(0, 56, W, 60);
  const diffs = game.built.differences;
  const remaining = remainingCount(diffs);
  const found = foundCount(diffs);
  roundRect(ctx, 16, 62, 196, 48, 12);
  ctx.fillStyle = remaining <= 2 ? '#ff2e55' : '#06d6a0'; ctx.fill();
  text(`${remaining} LEFT`, 114, 87, 36, '#ffffff', 'center', 900);
  // pips: filled = found, hollow = still hiding (infections add pips live)
  diffs.forEach((d, i) => {
    const px = 226 + i * 21;
    ctx.beginPath(); ctx.arc(px, 78, 9, 0, Math.PI * 2);
    if (d.found) { ctx.fillStyle = '#06d6a0'; ctx.fill(); }
    ctx.strokeStyle = d.infected ? '#c77dff' : '#ffffff'; ctx.lineWidth = 2.6; ctx.stroke();
  });
  text(`${found}/${diffs.length} found`, 216, 100, 16, '#cfc4e8', 'left', 800);
  const secs = Math.max(0, Math.ceil(game.timeLeft));
  text(`⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 492, 80, 30, secs <= 20 ? '#ff2e55' : '#ffffff', 'center', 900);
  roundRect(ctx, 442, 98, 100, 8, 4); ctx.fillStyle = '#3a2d5c'; ctx.fill();
  roundRect(ctx, 442, 98, 100 * Math.max(0, game.timeLeft / game.built.scene.timeLimit), 8, 4);
  ctx.fillStyle = secs <= 20 ? '#ff2e55' : '#ffd166'; ctx.fill();
  text(`SCORE ${game.score.banked}`, 640, 87, 24, '#ffd166', 'center', 900);
  roundRect(ctx, 712, 62, 236, 48, 12);
  ctx.fillStyle = game.score.unbanked > 0 ? '#7b2d8b' : '#2c2145'; ctx.fill();
  ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2.4; ctx.stroke();
  text(`UNBANKED ${game.score.unbanked} ×${game.score.multiplier}`, 830, 87, 22, '#ffffff', 'center', 900);
  button('bank', 956, 62, 104, 48, 'BANK ⬢', game.score.unbanked > 0 ? '#ffb703' : '#574b7a', '#241243', 22);
  button('hint', 1068, 62, 96, 48, 'HINT −½', '#118ab2', '#ffffff', 17);
  button('flicker', 1172, 62, 94, 48, `FLICK ${game.score.flickerCharges}`, '#06d6a0', '#07332a', 16);
}

function drawPanel(panelX, objects, label, isAltered) {
  ctx.save();
  roundRect(ctx, panelX, PANEL_Y, SCENE_W, SCENE_H, 14);
  ctx.clip();
  ctx.translate(panelX, PANEL_Y);
  drawPanelBackdrop(ctx, game.built.theme, game.built.scene.seed);
  const sorted = objects.slice().sort((a, b) => a.y - b.y);
  for (const obj of sorted) drawObject(ctx, obj);
  // infection tendrils live in the ALTERED panel
  if (isAltered) {
    for (const d of game.built.differences) {
      if (d.infected && !d.found) {
        drawTendril(ctx, d.parentX, d.parentY, d.altX, d.altY, game.pulse);
        roundRect(ctx, Math.min(SCENE_W - 146, Math.max(6, d.altX - 69)), Math.max(6, d.altY - 90), 138, 30, 8);
        ctx.fillStyle = '#ff2e88'; ctx.fill();
        text('INFECTED! +1', Math.min(SCENE_W - 77, Math.max(75, d.altX)), Math.max(21, d.altY - 74), 17, '#ffffff', 'center', 900);
      }
    }
  }
  // hint quadrant
  if (game.hintQuad && now() < game.hintQuad.until) {
    ctx.fillStyle = `rgba(255,234,0,${0.16 + Math.sin(game.pulse * 7) * 0.07})`;
    ctx.fillRect(game.hintQuad.x, game.hintQuad.y, SCENE_W / 2, SCENE_H / 2);
    ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 5;
    ctx.strokeRect(game.hintQuad.x + 3, game.hintQuad.y + 3, SCENE_W / 2 - 6, SCENE_H / 2 - 6);
    roundRect(ctx, game.hintQuad.x + 14, game.hintQuad.y + 12, 250, 32, 9);
    ctx.fillStyle = '#241243'; ctx.fill();
    text(`HINT QUADRANT −${game.hintQuad.cost ?? hintCost(game.score)} paid`, game.hintQuad.x + 139, game.hintQuad.y + 29, 17, '#ffea00', 'center', 900);
  }
  // found markers in BOTH panels; spread meters warn on the altered side
  for (const d of game.built.differences) {
    if (d.found) drawFoundMarker(ctx, isAltered ? d.altX : d.x, isAltered ? d.altY : d.y, game.pulse);
    else if (isAltered && d.spread > 0.55 && !d.hasSpread) drawSpreadMeter(ctx, d.altX, d.altY, d.spread, game.pulse);
  }
  // onboarding ghost ring around the general area of the first forgery
  if (foundCount(game.built.differences) === 0 && game.state === 'playing') {
    const first = game.built.differences[0];
    const gx = isAltered ? first.altX : first.x;
    const gy = isAltered ? first.altY : first.y;
    ctx.strokeStyle = `rgba(255,255,255,${0.65 + Math.sin(game.pulse * 5) * 0.3})`;
    ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.arc(gx, gy, 76 + Math.sin(game.pulse * 5) * 7, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (isAltered && now() < game.flickerUntil) {
    ctx.fillStyle = 'rgba(6,214,160,0.14)';
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
    roundRect(ctx, SCENE_W / 2 - 150, 14, 300, 38, 10);
    ctx.fillStyle = '#07332a'; ctx.fill();
    text('FLICKER: showing ORIGINAL', SCENE_W / 2, 34, 20, '#06d6a0', 'center', 900);
  }
  ctx.restore();
  roundRect(ctx, panelX, PANEL_Y, SCENE_W, SCENE_H, 14);
  ctx.strokeStyle = isAltered ? '#8b2fc9' : '#06d6a0';
  ctx.lineWidth = 4; ctx.stroke();
  roundRect(ctx, panelX + 14, PANEL_Y + SCENE_H - 46, 170, 34, 9);
  ctx.fillStyle = isAltered ? '#5a189a' : '#07332a'; ctx.fill();
  text(label, panelX + 99, PANEL_Y + SCENE_H - 28, 21, '#ffffff', 'center', 900);
}

function drawBottom() {
  ctx.fillStyle = '#241243';
  ctx.fillRect(0, 622, W, 98);
  drawDetective(ctx, 66, 666, 92, game.score.unbanked > 300 ? 'worried' : 'happy');
  drawForger(ctx, 1214, 666, 92, game.pulse);
  const scene = game.built.scene;
  text(`Scene ${game.sceneIndex + 1}/24 — ${scene.name}`, 640, 640, 20, '#c77dff', 'center', 900);
  const instruction = foundCount(game.built.differences) === 0
    ? 'Click what differs between the twins — either panel counts. Bank before a false click burns your pile!'
    : 'Chase the SPREADING forgery first, or bank your streak before it burns?';
  text(now() < game.messageUntil ? game.message : instruction, 640, 670, 20, '#ffffff', 'center', 800);
  text('Click panels • B bank • H hint −½ unbanked • F flicker • P pause • R retry • M mute', 640, 700, 16, '#a99bc9', 'center', 700);
  button('map', 150, 648, 92, 42, 'MAP', '#3c096c', '#ffffff', 18);
  button('pause', 1038, 648, 92, 42, game.state === 'paused' ? 'RESUME' : 'PAUSE', '#3c096c', '#ffffff', 17);
}

function drawMenu() {
  const theme = themeById('harbour');
  ctx.save();
  ctx.scale(W / SCENE_W, H / SCENE_H);
  drawPanelBackdrop(ctx, theme, 4242);
  ctx.restore();
  ctx.fillStyle = 'rgba(20,10,40,0.62)';
  ctx.fillRect(0, 0, W, H);
  drawHeader();
  drawDetective(ctx, 92, 238, 176, 'happy');
  drawForger(ctx, 1188, 238, 176, game.pulse);
  text('The forger is still working.', 640, 104, 40, '#ffffff', 'center', 900);
  text('Every unfound forgery infects a neighbour — the counter can go UP!', 640, 140, 21, '#e6dcff', 'center', 800);
  text('Find them, bank your streak, never let a false click burn the pile.', 640, 166, 20, '#e6dcff', 'center', 800);
  // 24-scene campaign map with grades
  SCENES.forEach((scene, i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = 196 + col * 114;
    const y = 196 + row * 104;
    const locked = i >= game.unlocked;
    const t = themeById(scene.themeId);
    roundRect(ctx, x, y, 104, 92, 12);
    ctx.fillStyle = locked ? 'rgba(40,32,64,0.92)' : t.sky[0];
    ctx.fill();
    ctx.strokeStyle = game.grades[i] ? '#ffd166' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = game.grades[i] ? 4 : 2; ctx.stroke();
    const cardInk = locked ? '#8d84ad' : (scene.themeId === 'nightmarket' || scene.themeId === 'observatory' ? '#ffffff' : '#241243');
    text(`${i + 1}`, x + 52, y + 22, 24, cardInk, 'center', 900);
    text(scene.name, x + 52, y + 48, scene.name.length > 13 ? 11.5 : 14, cardInk, 'center', 900);
    text(locked ? '🔒 locked' : (game.grades[i] ? `GRADE ${game.grades[i]}` : '8 forgeries'), x + 52, y + 72, 15,
      game.grades[i] ? '#b8860b' : (locked ? '#8d84ad' : '#5a189a'), 'center', 900);
    if (!locked) buttons.push({ id: `scene-${i}`, x, y, w: 104, h: 92 });
  });
  button('start', 490, 530, 300, 58, game.unlocked > 1 ? '▶ CONTINUE HUNT' : '▶ START HUNTING', '#06d6a0', '#07332a', 25);
  text('How: click differences in either twin • SPREADING = about to infect a neighbour • BANK locks points • false click burns unbanked + −5s', 640, 622, 18, '#ffffff', 'center', 800);
  text('HINT shows a quadrant for half your unbanked • FLICKER blinks the original over the copy (3 charges) • Keys B H F P R M', 640, 650, 18, '#cfc4e8', 'center', 700);
  const done = game.grades.filter(Boolean).length;
  text(`Campaign: ${done}/24 scenes solved`, 640, 688, 19, '#ffd166', 'center', 900);
}

function drawOverlay() {
  ctx.fillStyle = 'rgba(16,8,34,0.72)';
  ctx.fillRect(0, 56, W, H - 56);
  roundRect(ctx, 390, 196, 500, 330, 20);
  ctx.fillStyle = '#fff8e7'; ctx.fill();
  ctx.strokeStyle = '#5a189a'; ctx.lineWidth = 5; ctx.stroke();
  if (game.state === 'paused') {
    text('PAUSED', 640, 258, 46, '#241243', 'center', 900);
    text('The forgeries wait… this time.', 640, 302, 20, '#5a4a7a', 'center', 800);
    button('resume', 520, 340, 240, 54, '▶ RESUME', '#06d6a0', '#07332a', 23);
    button('retry', 520, 408, 240, 54, '↻ RESTART SCENE', '#ffb703', '#241243', 21);
  } else if (game.state === 'scene-complete' || game.state === 'campaign-complete') {
    const grade = game.grades[game.sceneIndex];
    text(game.state === 'campaign-complete' ? 'CAMPAIGN COMPLETE!' : 'SCENE SOLVED!', 640, 250, 40, '#241243', 'center', 900);
    circleBadge(640, 330, grade);
    text(`Score banked ${game.score.banked} • false clicks ${game.score.falseAlarms} • infections stopped ${game.infections}`, 640, 404, 19, '#5a4a7a', 'center', 800);
    if (game.state === 'scene-complete') button('next', 500, 436, 280, 54, '▶ NEXT SCENE', '#06d6a0', '#07332a', 23);
    else button('map2', 500, 436, 280, 54, '🗺 CAMPAIGN MAP', '#06d6a0', '#07332a', 23);
  } else if (game.state === 'game-over') {
    text('THE COPY WON', 640, 256, 44, '#b3001b', 'center', 900);
    text(`${remainingCount(game.built.differences)} forgeries still hiding. The spread beat the clock.`, 640, 304, 20, '#5a4a7a', 'center', 800);
    text(`Banked ${game.score.banked} • found ${foundCount(game.built.differences)}/${game.built.differences.length}`, 640, 336, 20, '#5a4a7a', 'center', 800);
    button('retry', 500, 380, 280, 56, '↻ RETRY SAME SCENE', '#ffb703', '#241243', 22);
    button('map2', 500, 448, 280, 52, '🗺 CAMPAIGN MAP', '#3c096c', '#ffffff', 21);
  }
}

function circleBadge(x, y, grade) {
  ctx.beginPath(); ctx.arc(x, y, 44, 0, Math.PI * 2);
  ctx.fillStyle = grade === 'S' ? '#ffd166' : '#06d6a0'; ctx.fill();
  ctx.strokeStyle = '#241243'; ctx.lineWidth = 4; ctx.stroke();
  text(grade || 'C', x, y + 2, 52, '#241243', 'center', 900);
}

function draw() {
  buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (game.state === 'menu') {
    drawMenu();
    return;
  }
  drawHeader();
  drawHud();
  const flickering = now() < game.flickerUntil;
  drawPanel(LEFT_X, game.built.original, 'ORIGINAL', false);
  drawPanel(RIGHT_X, flickering ? game.built.original : game.built.altered, 'ALTERED ✎', true);
  drawBottom();
  if (now() < game.flashUntil) {
    ctx.strokeStyle = 'rgba(255,46,85,0.9)'; ctx.lineWidth = 12;
    ctx.strokeRect(6, 62, W - 12, H - 68);
    text('FALSE CLICK!', 640, 150, 44, '#ff2e55', 'center', 900);
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.font = '900 24px system-ui, sans-serif';
    const w = ctx.measureText(f.text).width + 34;
    roundRect(ctx, f.x - w / 2, f.y - 20, w, 40, 12);
    ctx.fillStyle = 'rgba(24,12,46,0.92)'; ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 2.6; ctx.stroke();
    text(f.text, f.x, f.y + 1, 24, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
  if (game.state !== 'playing') drawOverlay();
}

// ---------- input ----------
function handleButton(id) {
  sfx.playClick();
  if (id === 'bank') doBank();
  else if (id === 'hint') doHint();
  else if (id === 'flicker') doFlicker();
  else if (id === 'start') startScene(Math.min(game.unlocked - 1, 23));
  else if (id.startsWith('scene-')) startScene(Number(id.slice(6)));
  else if (id === 'map' || id === 'map2') game.state = 'menu';
  else if (id === 'pause') game.state = game.state === 'paused' ? 'playing' : 'paused';
  else if (id === 'resume') game.state = 'playing';
  else if (id === 'retry') startScene(game.sceneIndex);
  else if (id === 'next') startScene(Math.min(23, game.sceneIndex + 1));
}

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (W / rect.width);
  const y = (event.clientY - rect.top) * (H / rect.height);
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
  if (game.state !== 'playing') return;
  if (y >= PANEL_Y && y <= PANEL_Y + SCENE_H) {
    if (x >= LEFT_X && x <= LEFT_X + SCENE_W) clickPanel(LEFT_X, x - LEFT_X, y - PANEL_Y, false);
    else if (x >= RIGHT_X && x <= RIGHT_X + SCENE_W) clickPanel(RIGHT_X, x - RIGHT_X, y - PANEL_Y, true);
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'b') doBank();
  else if (key === 'h') doHint();
  else if (key === 'f') doFlicker();
  else if (key === 'p' && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'paused' ? 'playing' : 'paused';
  } else if (key === 'r' && game.built) startScene(game.sceneIndex);
  else if (key === 'm') { game.muted = !game.muted; sfx.setMuted(game.muted); say(game.muted ? 'Muted.' : 'Sound on.', 1.4); }
  else if (key === 'enter' && game.state === 'menu') startScene(Math.min(game.unlocked - 1, 23));
});

// ---------- QA presets: deterministic covers, only with ?qa=1 ----------
function qaPreset(name) {
  if (name === 'map') {
    game.grades = ['S', 'A', 'B', 'A', 'S', 'C', 'A', 'B', 'S', 'A', null, null, null, null, null, null, null, null, null, null, null, null, null, null];
    game.unlocked = 14;
    game.state = 'menu';
    return;
  }
  const sceneFor = { cover: 0, hint: 8, bank: 10 };
  startScene(sceneFor[name] ?? 0);
  const diffs = game.built.differences;
  const markFound = (n) => diffs.slice(0, n).forEach((d) => { d.found = true; });
  if (name === 'cover') {
    // One forgery already burst and infected its neighbour: tendril + counter up.
    const source = diffs[6];
    const child = infectNeighbour(game.built.altered, diffs, source, game.nextDiffId++);
    if (child) { diffs.push(child); game.infections = 1; source.hasSpread = true; }
    markFound(5);
    diffs[5].spread = 0.88; // SPREADING! warning visible
    game.score.banked = 700;
    game.score.unbanked = 450;
    game.score.streak = 4;
    game.score.multiplier = 4;
    game.timeLeft = 97;
    game.floaters.push({ x: 640, y: 150, text: 'COUNTER WENT UP!', color: '#ffea00', life: 999 });
    if (child) {
      // frozen infection burst: juice proof around the newborn forgery
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = 46 + (i % 3) * 14;
        game.particles.push({
          x: RIGHT_X + child.altX + Math.cos(a) * r,
          y: PANEL_Y + child.altY + Math.sin(a) * r * 0.8,
          vx: 0, vy: 0, life: 999, color: i % 2 ? '#c77dff' : '#ff2e88', r: 4.5,
        });
      }
    }
    say('It spread! A neighbour is infected — 4 still hiding.', 999);
  } else if (name === 'hint') {
    markFound(3);
    game.score.banked = 350;
    game.score.unbanked = 225;
    game.score.streak = 3;
    game.score.multiplier = 3;
    game.timeLeft = 121;
    const target = diffs[4];
    game.hintQuad = {
      x: target.x < SCENE_W / 2 ? 0 : SCENE_W / 2,
      y: target.y < SCENE_H / 2 ? 0 : SCENE_H / 2,
      until: now() + 999,
      cost: 225,
    };
    say('Hint quadrant bought for half the unbanked pile.', 999);
  } else if (name === 'bank') {
    markFound(4);
    game.score.banked = 1150;
    game.score.unbanked = 0;
    game.timeLeft = 104;
    game.floaters.push({ x: 640, y: 196, text: 'BANKED +450 SAFE!', color: '#ffd166', life: 999 });
    for (let i = 0; i < 14; i++) burst(430 + (i % 7) * 68, 150 + Math.floor(i / 7) * 90, 60, i % 2 ? '#ffd166' : '#06d6a0', 3);
    game.particles.forEach((p) => { p.life = 999; p.vy = 0; p.vx = 0; });
    say('Banked! The pile is safe — push the next streak?', 999);
  }
}

if (QA && params.get('preset')) qaPreset(params.get('preset'));
else if (QA && params.get('scene')) startScene(Number(params.get('scene')));

// Read-only state hook for automated play tests.
window.__gameState = function gameState() {
  const diffs = game.built ? game.built.differences : [];
  return {
    state: game.state,
    sceneIndex: game.sceneIndex,
    found: foundCount(diffs),
    total: diffs.length,
    remaining: remainingCount(diffs),
    banked: game.score.banked,
    unbanked: game.score.unbanked,
    multiplier: game.score.multiplier,
    timeLeft: Math.round(game.timeLeft * 10) / 10,
    falseAlarms: game.score.falseAlarms,
    spreading: diffs.filter((d) => !d.found && d.spread > 0.55).length,
    infections: game.infections,
    flickerCharges: game.score.flickerCharges,
  };
};

// QA-only: difference positions so Playwright can click like a player.
if (QA) {
  window.__qaDifferences = function qaDifferences() {
    return game.built.differences.map((d) => ({
      id: d.id, type: d.type, found: d.found, x: d.x, y: d.y, altX: d.altX, altY: d.altY,
      panelY: PANEL_Y, leftX: LEFT_X, rightX: RIGHT_X,
    }));
  };
  window.__qaForceSpread = function qaForceSpread() {
    const d = game.built.differences.find((x) => !x.found && !x.hasSpread);
    if (d) d.spread = 0.999;
    return Boolean(d);
  };
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
