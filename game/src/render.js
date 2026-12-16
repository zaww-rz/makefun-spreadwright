// render.js — all painting: layered twin panels, rich vector objects per theme,
// the big detective and forger characters, markers, spread tendrils and juice.
// Both panels share one deterministic backdrop so only planted forgeries differ.

import { SCENE_W, SCENE_H, makeRng } from './generator.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

function ink(ctx, width) {
  ctx.strokeStyle = 'rgba(24,18,38,0.85)';
  ctx.lineWidth = width || 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// Deterministic layered backdrop: sky gradient, skyline, mid band, plank floor,
// bunting, theme sign and foreground sparkle — identical in both panels.
export function drawPanelBackdrop(ctx, theme, seed) {
  const rng = makeRng(seed * 31 + 7);
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.62, theme.sky[1]);
  grad.addColorStop(0.63, theme.floor);
  grad.addColorStop(1, theme.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  // sun / moon disc with halo
  const dark = theme.id === 'nightmarket' || theme.id === 'observatory';
  circle(ctx, SCENE_W - 74, 62, 40, dark ? 'rgba(255,240,180,0.25)' : 'rgba(255,220,120,0.45)');
  circle(ctx, SCENE_W - 74, 62, 26, dark ? '#f6ead2' : '#ffd94d');
  if (dark) circle(ctx, SCENE_W - 62, 54, 22, theme.sky[0]);
  // clouds or stars
  for (let i = 0; i < 26; i++) {
    const x = rng() * SCENE_W; const y = 14 + rng() * 130;
    if (dark) {
      ctx.fillStyle = `rgba(255,255,255,${0.45 + rng() * 0.55})`;
      ctx.fillRect(x, y, 2.6, 2.6);
    } else if (i < 7) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(x, y, 30 + rng() * 22, 10 + rng() * 5, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 24, y + 4, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // distant skyline silhouettes (roofs, masts, domes by theme flavour)
  ctx.fillStyle = 'rgba(30,26,54,0.28)';
  let x = -10;
  while (x < SCENE_W + 20) {
    const w = 44 + rng() * 58;
    const h = 56 + rng() * 92;
    ctx.fillRect(x, 316 - h, w, h);
    poly(ctx, [[x - 4, 316 - h], [x + w / 2, 316 - h - 26 - rng() * 18], [x + w + 4, 316 - h]], 'rgba(30,26,54,0.28)');
    ctx.fillStyle = dark ? 'rgba(255,214,110,0.9)' : 'rgba(255,255,255,0.5)';
    for (let wy = 316 - h + 14; wy < 300; wy += 22) {
      for (let wx = x + 8; wx < x + w - 10; wx += 18) {
        if (rng() < 0.55) ctx.fillRect(wx, wy, 8, 11);
      }
    }
    ctx.fillStyle = 'rgba(30,26,54,0.28)';
    x += w + 6 + rng() * 16;
  }
  // mid band + floor planks
  ctx.fillStyle = theme.floor;
  ctx.fillRect(0, 316, SCENE_W, SCENE_H - 316);
  ctx.strokeStyle = 'rgba(40,26,18,0.30)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(0, 332 + i * 20); ctx.lineTo(SCENE_W, 332 + i * 20); ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    ctx.beginPath(); ctx.moveTo(i * 48 + (i % 2) * 20, 316); ctx.lineTo(i * 48 - 14, SCENE_H); ctx.stroke();
  }
  // bunting string across the top
  ctx.strokeStyle = 'rgba(24,18,38,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(SCENE_W / 2, 74, SCENE_W, 22); ctx.stroke();
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13;
    const bx = t * SCENE_W;
    const by = 26 + (74 - 26) * 2 * t * (1 - t) + (22 - 26) * t * t + 8;
    poly(ctx, [[bx - 11, by], [bx + 11, by], [bx, by + 24]], theme.palette[i % theme.palette.length]);
  }
  // big theme sign, top-left
  ctx.save();
  ctx.translate(16, 44);
  ctx.rotate(-0.03);
  roundRect(ctx, 0, 0, 196, 44, 9);
  ctx.fillStyle = '#fff8e7'; ctx.fill(); ink(ctx, 3);
  ctx.fillStyle = theme.accent;
  ctx.fillRect(0, 0, 196, 9);
  ctx.fillStyle = '#241a38';
  ctx.font = `900 ${theme.sign.length >= 10 ? 18 : 24}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(theme.sign, 98, 27);
  ctx.restore();
  // foreground tufts / sparkles along the bottom edge
  for (let i = 0; i < 34; i++) {
    const fx = rng() * SCENE_W;
    const fy = SCENE_H - 6 - rng() * 26;
    ctx.strokeStyle = dark ? 'rgba(190,160,255,0.7)' : 'rgba(30,90,50,0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(fx, SCENE_H);
    ctx.quadraticCurveTo(fx + 3, fy + 8, fx + (rng() - 0.5) * 12, fy);
    ctx.stroke();
  }
}

function patternOverlay(ctx, obj, s) {
  if (obj.pattern === 'plain') return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.5;
  if (obj.pattern === 'stripes') {
    ctx.fillStyle = '#ffffff';
    for (let i = -3; i < 4; i++) ctx.fillRect(i * s * 0.28 - 3, -s * 0.6, 6, s * 1.2);
  } else {
    ctx.fillStyle = '#241a38';
    for (let r = -2; r < 3; r++) {
      for (let c = -2; c < 3; c++) circle(ctx, c * s * 0.3 + (r % 2) * 6, r * s * 0.3, 3.4, '#241a38');
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

// One rich vector object. `s` is its size; kind picks the silhouette, colour and
// pattern come from the object so recolor/pattern forgeries read clearly.
export function drawObjectShape(ctx, obj) {
  const s = obj.size;
  const c = obj.color;
  const c2 = obj.color2;
  ctx.lineCap = 'round';
  switch (obj.kind) {
    case 'boat': case 'train': case 'rocket':
      poly(ctx, [[-s * .62, s * .28], [s * .62, s * .28], [s * .42, s * .58], [-s * .42, s * .58]], c); ink(ctx);
      ctx.fillStyle = c2; ctx.fillRect(-s * .34, -s * .34, s * .68, s * .62); ink(ctx);
      poly(ctx, [[0, -s * .34], [0, -s * .78], [s * .44, -s * .34]], '#ffffff'); ink(ctx);
      circle(ctx, -s * .16, -s * .05, s * .1, '#8ecae6'); circle(ctx, s * .16, -s * .05, s * .1, '#8ecae6');
      break;
    case 'lighthouse': case 'telescope': case 'lamp':
      poly(ctx, [[-s * .3, s * .6], [-s * .16, -s * .55], [s * .16, -s * .55], [s * .3, s * .6]], c); ink(ctx);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(-s * .24, -s * .18, s * .48, s * .2); ctx.fillRect(-s * .28, s * .26, s * .56, s * .2);
      circle(ctx, 0, -s * .68, s * .2, '#ffd94d'); ink(ctx);
      break;
    case 'crate': case 'toolbox': case 'suitcase': case 'basket': case 'bucket':
      roundRect(ctx, -s * .52, -s * .4, s * 1.04, s * .92, 6); ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.strokeStyle = 'rgba(24,18,38,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-s * .52, -s * .05); ctx.lineTo(s * .52, -s * .05);
      ctx.moveTo(-s * .52, -s * .4); ctx.lineTo(s * .52, s * .52); ctx.moveTo(s * .52, -s * .4); ctx.lineTo(-s * .52, s * .52); ctx.stroke();
      roundRect(ctx, -s * .2, -s * .58, s * .4, s * .2, 5); ctx.fillStyle = c2; ctx.fill(); ink(ctx, 2);
      break;
    case 'barrel': case 'jar': case 'bottle': case 'milk':
      roundRect(ctx, -s * .36, -s * .55, s * .72, s * 1.12, s * .22); ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(-s * .24, -s * .45, s * .14, s * .9);
      ctx.fillStyle = c2; ctx.fillRect(-s * .38, -s * .12, s * .76, s * .24); ink(ctx, 2);
      break;
    case 'anchor': case 'key': case 'wrench': case 'hammer':
      ctx.strokeStyle = c; ctx.lineWidth = s * .2;
      ctx.beginPath(); ctx.moveTo(0, -s * .55); ctx.lineTo(0, s * .45); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, s * .18, s * .48, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      circle(ctx, 0, -s * .62, s * .17, c2); ink(ctx, 2);
      poly(ctx, [[-s * .52, s * .34], [-s * .3, s * .62], [-s * .14, s * .3]], c);
      poly(ctx, [[s * .52, s * .34], [s * .3, s * .62], [s * .14, s * .3]], c);
      break;
    case 'buoy': case 'balloon': case 'planet': case 'globe':
      circle(ctx, 0, -s * .08, s * .52, c); ink(ctx);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = s * .14;
      ctx.beginPath(); ctx.arc(0, -s * .08, s * .34, 0.3, 2.4); ctx.stroke();
      circle(ctx, -s * .18, -s * .3, s * .12, 'rgba(255,255,255,0.8)');
      poly(ctx, [[-s * .14, s * .42], [s * .14, s * .42], [0, s * .68]], c2); ink(ctx, 2);
      break;
    case 'shell': case 'snail': case 'pretzel':
      ctx.beginPath(); ctx.arc(0, s * .1, s * .52, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.strokeStyle = 'rgba(24,18,38,0.55)'; ctx.lineWidth = 2.6;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * .2, s * .12); ctx.lineTo(i * s * .3, -s * .38); ctx.stroke(); }
      circle(ctx, s * .34, s * .34, s * .16, c2); ink(ctx, 2);
      break;
    case 'gull': case 'bird': case 'bee': case 'butterfly': case 'owl':
      ctx.beginPath(); ctx.ellipse(0, 0, s * .34, s * .44, 0, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.beginPath(); ctx.ellipse(-s * .48, -s * .14, s * .34, s * .16, -0.6, 0, Math.PI * 2); ctx.fillStyle = c2; ctx.fill(); ink(ctx, 2);
      ctx.beginPath(); ctx.ellipse(s * .48, -s * .14, s * .34, s * .16, 0.6, 0, Math.PI * 2); ctx.fill(); ink(ctx, 2);
      circle(ctx, -s * .13, -s * .2, s * .09, '#ffffff'); circle(ctx, s * .13, -s * .2, s * .09, '#ffffff');
      circle(ctx, -s * .13, -s * .2, s * .045, '#181226'); circle(ctx, s * .13, -s * .2, s * .045, '#181226');
      poly(ctx, [[-s * .09, -s * .04], [s * .09, -s * .04], [0, s * .1]], '#ffb703');
      break;
    case 'lantern': case 'candle': case 'tent':
      poly(ctx, [[-s * .52, s * .55], [0, -s * .62], [s * .52, s * .55]], c); ink(ctx);
      poly(ctx, [[-s * .2, s * .55], [0, -s * .05], [s * .2, s * .55]], '#fff3b0'); ink(ctx, 2);
      circle(ctx, 0, -s * .68, s * .1, c2);
      break;
    case 'rope': case 'wheel': case 'gear': case 'scale':
      circle(ctx, 0, 0, s * .52, c); ink(ctx);
      circle(ctx, 0, 0, s * .3, '#fff8e7'); ink(ctx, 2);
      ctx.strokeStyle = c2; ctx.lineWidth = s * .12;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * .3, Math.sin(a) * s * .3);
        ctx.lineTo(Math.cos(a) * s * .52, Math.sin(a) * s * .52); ctx.stroke();
      }
      circle(ctx, 0, 0, s * .13, c2); ink(ctx, 2);
      break;
    case 'bread': case 'cake': case 'kettle': case 'pot':
      ctx.beginPath(); ctx.ellipse(0, s * .08, s * .58, s * .42, 0, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * .28 - 6, -s * .22); ctx.lineTo(i * s * .28 + 6, -s * .02); ctx.stroke(); }
      circle(ctx, 0, -s * .42, s * .14, c2); ink(ctx, 2);
      break;
    case 'cup': case 'oven': case 'chair': case 'bench':
      roundRect(ctx, -s * .46, -s * .3, s * .92, s * .72, 7); ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.beginPath(); ctx.arc(s * .58, s * .02, s * .22, -1.2, 1.2); ctx.strokeStyle = c; ctx.lineWidth = s * .13; ctx.stroke();
      ctx.fillStyle = '#fff8e7'; ctx.fillRect(-s * .36, -s * .2, s * .72, s * .16);
      ctx.strokeStyle = 'rgba(24,18,38,0.6)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-s * .3, s * .42); ctx.lineTo(-s * .3, s * .62); ctx.moveTo(s * .3, s * .42); ctx.lineTo(s * .3, s * .62); ctx.stroke();
      break;
    case 'wheat': case 'flower': case 'plant': case 'tree': case 'mushroom':
      ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = s * .13;
      ctx.beginPath(); ctx.moveTo(0, s * .6); ctx.quadraticCurveTo(s * .08, 0, 0, -s * .3); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * s * .3, -s * .34 + Math.sin(a) * s * .3, s * .24, s * .15, a, 0, Math.PI * 2);
        ctx.fillStyle = c; ctx.fill(); ink(ctx, 1.8);
      }
      circle(ctx, 0, -s * .34, s * .19, c2); ink(ctx, 2);
      ctx.beginPath(); ctx.ellipse(-s * .3, s * .3, s * .26, s * .12, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = '#40916c'; ctx.fill(); ink(ctx, 1.8);
      break;
    case 'pot': case 'watercan':
      poly(ctx, [[-s * .42, -s * .1], [s * .42, -s * .1], [s * .3, s * .58], [-s * .3, s * .58]], c); ink(ctx);
      ctx.fillStyle = c2; ctx.fillRect(-s * .48, -s * .26, s * .96, s * .18); ink(ctx, 2);
      circle(ctx, 0, -s * .48, s * .17, '#06d6a0'); ink(ctx, 2);
      break;
    case 'sign': case 'ticket': case 'scroll': case 'book':
      roundRect(ctx, -s * .58, -s * .42, s * 1.16, s * .8, 6); ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.fillStyle = '#fff8e7'; ctx.fillRect(-s * .48, -s * .32, s * .96, s * .6);
      ctx.fillStyle = c2; ctx.fillRect(-s * .58, -s * .42, s * .16, s * .8);
      ctx.fillStyle = '#241a38'; ctx.font = `900 ${Math.round(s * 0.34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(obj.label || 'OPEN', s * .06, 0);
      ctx.fillStyle = '#8d6e63'; ctx.fillRect(-4, s * .38, 8, s * .3);
      break;
    case 'clock': case 'hourglass': case 'pendulum': case 'glasses':
      circle(ctx, 0, -s * .08, s * .52, '#fff8e7'); ink(ctx, 3.4);
      ctx.strokeStyle = c; ctx.lineWidth = s * .11;
      ctx.beginPath(); ctx.arc(0, -s * .08, s * .52, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#241a38'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -s * .08); ctx.lineTo(0, -s * .42);
      ctx.moveTo(0, -s * .08); ctx.lineTo(s * .3, s * .06); ctx.stroke();
      circle(ctx, 0, s * .58, s * .14, c2); ink(ctx, 2);
      break;
    case 'bell': case 'hat': case 'umbrella': case 'mask':
      ctx.beginPath(); ctx.arc(0, s * .18, s * .55, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3.4;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * .22, s * .16); ctx.quadraticCurveTo(i * s * .26, -s * .2, 0, -s * .36); ctx.stroke(); }
      ctx.fillStyle = c2; ctx.fillRect(-s * .62, s * .16, s * 1.24, s * .13); ink(ctx, 2);
      break;
    case 'star': case 'comet': case 'kite':
      poly(ctx, [[0, -s * .66], [s * .17, -s * .2], [s * .62, -s * .18], [s * .27, s * .1], [s * .4, s * .56], [0, s * .28], [-s * .4, s * .56], [-s * .27, s * .1], [-s * .62, -s * .18], [-s * .17, -s * .2]], c); ink(ctx);
      circle(ctx, -s * .1, -s * .12, s * .07, '#241a38'); circle(ctx, s * .14, -s * .12, s * .07, '#241a38');
      ctx.strokeStyle = '#241a38'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(s * .02, s * .02, s * .14, 0.2, Math.PI - 0.2); ctx.stroke();
      break;
    case 'moon': case 'drum':
      ctx.beginPath();
      ctx.arc(0, 0, s * .52, Math.PI * 0.32, Math.PI * 1.68);
      ctx.arc(s * .3, -s * .1, s * .42, Math.PI * 1.62, Math.PI * 0.38, true);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      circle(ctx, -s * .34, -s * .3, s * .09, c2);
      circle(ctx, -s * .2, s * .22, s * .07, c2);
      break;
    case 'fish': case 'crab':
      ctx.beginPath(); ctx.ellipse(-s * .08, 0, s * .52, s * .34, 0, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ink(ctx);
      poly(ctx, [[s * .36, 0], [s * .68, -s * .34], [s * .68, s * .34]], c2); ink(ctx, 2);
      circle(ctx, -s * .34, -s * .1, s * .09, '#ffffff'); circle(ctx, -s * .34, -s * .1, s * .045, '#181226');
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(-s * .05, 0, s * .3, -1.1, 1.1); ctx.stroke();
      break;
    case 'robot': case 'bolt':
      roundRect(ctx, -s * .44, -s * .34, s * .88, s * .8, 9); ctx.fillStyle = c; ctx.fill(); ink(ctx);
      circle(ctx, -s * .19, -s * .08, s * .11, '#8ecae6'); circle(ctx, s * .19, -s * .08, s * .11, '#8ecae6');
      ctx.fillStyle = '#241a38'; ctx.fillRect(-s * .22, s * .18, s * .44, s * .1);
      ctx.strokeStyle = c2; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -s * .34); ctx.lineTo(0, -s * .6); ctx.stroke();
      circle(ctx, 0, -s * .66, s * .1, c2); ink(ctx, 2);
      break;
    case 'fence':
      ctx.fillStyle = c;
      for (let i = -2; i <= 2; i++) { ctx.fillRect(i * s * .26 - 6, -s * .5, 12, s * 1.05); }
      ctx.fillRect(-s * .62, -s * .22, s * 1.24, 9); ctx.fillRect(-s * .62, s * .24, s * 1.24, 9);
      ink(ctx, 1.6);
      break;
    default:
      circle(ctx, 0, 0, s * .5, c); ink(ctx);
      circle(ctx, -s * .16, -s * .16, s * .16, 'rgba(255,255,255,0.75)');
  }
  patternOverlay(ctx, obj, s);
  if (obj.infected) {
    ctx.strokeStyle = '#8b2fc9'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, s * .68, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      circle(ctx, Math.cos(a) * s * .68, Math.sin(a) * s * .68, 4.5, '#c77dff');
    }
  }
}

// Draw one object with contact shadow, count copies and label plate.
export function drawObject(ctx, obj) {
  if (obj.removed) return;
  ctx.save();
  ctx.translate(obj.x, obj.y);
  ctx.fillStyle = 'rgba(20,14,34,0.30)';
  ctx.beginPath();
  ctx.ellipse(obj.shadowDx, obj.size * 0.62, obj.size * 0.55, obj.size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(obj.rot);
  ctx.scale(obj.flip, 1);
  drawObjectShape(ctx, obj);
  if (obj.count === 3) {
    ctx.save(); ctx.translate(obj.size * 0.72, obj.size * 0.42); ctx.scale(0.52, 0.52);
    drawObjectShape(ctx, obj); ctx.restore();
    ctx.save(); ctx.translate(-obj.size * 0.72, obj.size * 0.46); ctx.scale(0.46, 0.46);
    drawObjectShape(ctx, obj); ctx.restore();
  }
  ctx.restore();
  if (obj.label && obj.kind !== 'sign' && obj.kind !== 'book' && obj.kind !== 'ticket' && obj.kind !== 'scroll') {
    ctx.save();
    ctx.translate(obj.x, obj.y + obj.size * 0.78);
    roundRect(ctx, -30, -10, 60, 20, 5);
    ctx.fillStyle = '#fff8e7'; ctx.fill(); ink(ctx, 1.8);
    ctx.fillStyle = '#241a38';
    ctx.font = '900 12px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(obj.label, 0, 1);
    ctx.restore();
  }
}

// Purple tendril from a spreading forgery to the neighbour it infected.
export function drawTendril(ctx, x1, y1, x2, y2, pulse) {
  ctx.save();
  // glow underlay so the infection path reads at thumbnail size
  ctx.strokeStyle = 'rgba(199,125,255,0.45)';
  ctx.lineWidth = 13 + Math.sin(pulse * 6) * 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 46, x2, y2);
  ctx.stroke();
  ctx.strokeStyle = '#8b2fc9';
  ctx.lineWidth = 6.5 + Math.sin(pulse * 6) * 1.4;
  ctx.setLineDash([10, 7]);
  ctx.lineDashOffset = -pulse * 40;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 46, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.min(y1, y2) - 46) + t * t * y2;
    circle(ctx, bx, by, 5 + Math.sin(pulse * 7 + i) * 1.6, '#c77dff');
  }
  ctx.restore();
}

// Found marker: bold ring + check, drawn in both panels.
export function drawFoundMarker(ctx, x, y, pulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#06d6a0';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(pulse * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke();
  circle(ctx, 27, -27, 15, '#06d6a0'); ink(ctx, 2.4);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(19, -27); ctx.lineTo(25, -20); ctx.lineTo(36, -34); ctx.stroke();
  ctx.restore();
}

// Spread meter arc over an unfound forgery that is close to bursting.
export function drawSpreadMeter(ctx, x, y, frac, pulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(139,47,201,0.35)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = frac > 0.8 ? '#ff2e88' : '#8b2fc9';
  ctx.beginPath(); ctx.arc(0, 0, 40, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); ctx.stroke();
  if (frac > 0.55) {
    const wob = Math.sin(pulse * 8) * 2;
    roundRect(ctx, -60, -82 + wob, 120, 30, 8);
    ctx.fillStyle = '#8b2fc9'; ctx.fill(); ink(ctx, 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SPREADING!', 0, -66 + wob);
  }
  ctx.restore();
}

// Big foreground characters: the detective (left) and the forger (right).
export function drawDetective(ctx, x, y, h, mood) {
  ctx.save(); ctx.translate(x, y); ctx.scale(h / 120, h / 120);
  poly(ctx, [[-26, 60], [-18, -6], [18, -6], [26, 60]], '#2a6f77'); ink(ctx, 3); // coat
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-5, -6, 10, 66); // shirt stripe
  circle(ctx, 0, -26, 21, '#f2c29b'); ink(ctx, 3); // head
  ctx.fillStyle = '#264653';
  ctx.beginPath(); ctx.ellipse(0, -40, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ink(ctx, 2.4); // hat brim
  roundRect(ctx, -19, -66, 38, 30, 7); ctx.fillStyle = '#2a6f77'; ctx.fill(); ink(ctx, 2.6);
  ctx.fillStyle = '#e4572e'; ctx.fillRect(-19, -46, 38, 8);
  circle(ctx, -8, -27, 3.4, '#181226'); circle(ctx, 9, -27, 3.4, '#181226');
  ctx.strokeStyle = '#181226'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') ctx.arc(0, -17, 8, 0.2, Math.PI - 0.2);
  else if (mood === 'worried') ctx.arc(0, -10, 7, Math.PI + 0.4, -0.4);
  else { ctx.moveTo(-6, -15); ctx.lineTo(7, -15); }
  ctx.stroke();
  // magnifier arm
  ctx.strokeStyle = '#2a6f77'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(20, 8); ctx.lineTo(44, -14); ctx.stroke();
  circle(ctx, 54, -26, 19, 'rgba(190,240,255,0.55)');
  ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(54, -26, 19, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(66, -12); ctx.lineTo(80, 4); ctx.stroke();
  ctx.restore();
}

export function drawForger(ctx, x, y, h, pulse) {
  ctx.save(); ctx.translate(x, y); ctx.scale(h / 120, h / 120);
  const bob = Math.sin(pulse * 3) * 2;
  poly(ctx, [[-28, 62], [-16, -10 + bob], [18, -10 + bob], [30, 62]], '#5a189a'); ink(ctx, 3); // cloak
  poly(ctx, [[-16, -10 + bob], [0, 30], [18, -10 + bob]], '#8b2fc9');
  circle(ctx, 1, -28 + bob, 20, '#e8c39e'); ink(ctx, 3);
  poly(ctx, [[-24, -38 + bob], [4, -78 + bob], [26, -34 + bob]], '#3c096c'); ink(ctx, 2.6); // hood
  // mask
  roundRect(ctx, -17, -38 + bob, 36, 17, 8); ctx.fillStyle = '#181226'; ctx.fill();
  circle(ctx, -8, -29 + bob, 3.6, '#ffea00'); circle(ctx, 10, -29 + bob, 3.6, '#ffea00');
  ctx.strokeStyle = '#181226'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(1, -14 + bob, 8, 0.3, Math.PI - 0.6); ctx.stroke(); // smirk
  // paint brush dripping purple
  ctx.strokeStyle = '#5a189a'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-20, 10); ctx.lineTo(-44, -8 + bob); ctx.stroke();
  ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-44, -8 + bob); ctx.lineTo(-58, -26 + bob); ctx.stroke();
  poly(ctx, [[-66, -38 + bob], [-50, -32 + bob], [-58, -18 + bob]], '#c77dff'); ink(ctx, 2);
  circle(ctx, -58, -8 + bob + (pulse * 22 % 16), 4, '#8b2fc9');
  ctx.restore();
}
