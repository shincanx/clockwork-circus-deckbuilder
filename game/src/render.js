// render.js — all canvas drawing: the big-top stage, ticket-stub cards,
// clockwork troupe sprites, intent banners, route-poster map and screens.
import { CARDS, RARITY_COLOR, cardName, cardText } from './cards.js';
import { intentOf } from './enemies.js';
import { NODE_INFO, nodePos } from './map.js';
import { enemyPos, PLAYER_POS } from './combat.js';

export const W = 1280, H = 720;
const INK = '#2a1a12', PAPER = '#f3e5c3', GOLD = '#e0a526', RED = '#b03036', TEAL = '#3fa7a0', PLUM = '#241331';

export function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function text(g, s, x, y, size, color, align = 'center', weight = 'bold') {
  g.fillStyle = color; g.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}
function wrap(g, s, x, y, maxW, lh, size, color) {
  g.font = `${size}px Georgia, serif`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (g.measureText(line + ' ' + w).width > maxW && line) { g.fillText(line, x, yy); yy += lh; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) g.fillText(line, x, yy);
  return yy;
}

// ---------- stage ----------
export function drawStage(g, t) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#170b24'); grad.addColorStop(0.55, '#33183f'); grad.addColorStop(1, '#1d1026');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // tent stripes fanning from the peak
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? 'rgba(176,48,54,0.34)' : 'rgba(243,229,195,0.13)';
    g.beginPath(); g.moveTo(W / 2, -60);
    g.lineTo((i / 16) * (W + 400) - 200, 470); g.lineTo(((i + 1) / 16) * (W + 400) - 200, 470);
    g.closePath(); g.fill();
  }
  // string lights
  for (let s = 0; s < 3; s++) {
    const y0 = 58 + s * 44;
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(-20, y0); g.quadraticCurveTo(W / 2, y0 + 95, W + 20, y0); g.stroke();
    for (let i = 0; i <= 22; i++) {
      const u = i / 22, x = -20 + u * (W + 40);
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + 95) + u * u * y0;
      const glow = 0.65 + 0.35 * Math.sin(t * 2.4 + i * 1.7 + s * 2);
      g.fillStyle = `rgba(255,205,90,${0.25 * glow})`;
      g.beginPath(); g.arc(x, y + 7, 11, 0, 7); g.fill();
      g.fillStyle = ['#ffd34d', '#ff8a5e', '#7fd4ff', '#b8e986'][i % 4];
      g.beginPath(); g.arc(x, y + 7, 4.2, 0, 7); g.fill();
    }
  }
  // sawdust ring
  g.fillStyle = '#8a5a33'; g.beginPath(); g.ellipse(W / 2, 505, 590, 118, 0, 0, 7); g.fill();
  g.fillStyle = '#a06a3a'; g.beginPath(); g.ellipse(W / 2, 498, 555, 105, 0, 0, 7); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 4; g.setLineDash([16, 10]);
  g.beginPath(); g.ellipse(W / 2, 498, 520, 95, 0, 0, 7); g.stroke(); g.setLineDash([]);
  // audience silhouettes
  g.fillStyle = 'rgba(10,5,16,0.9)';
  for (let i = 0; i < 46; i++) {
    const x = 14 + i * 28 + ((i * 37) % 13), y = 700 + ((i * 53) % 16);
    g.beginPath(); g.arc(x, y, 13, Math.PI, 0); g.fill();
    g.fillRect(x - 13, y, 26, 30);
  }
}

export function drawHud(g, run, screenLabel) {
  g.fillStyle = 'rgba(16,8,24,0.88)'; g.fillRect(0, 0, W, 46);
  g.fillStyle = GOLD; g.fillRect(0, 46, W, 2);
  text(g, 'THE CLOCKWORK CIRCUS', 18, 24, 19, GOLD, 'left');
  // HP bar
  const hpW = 210;
  g.fillStyle = '#3a1522'; rr(g, 330, 13, hpW, 20, 9); g.fill();
  g.fillStyle = run.hp > run.maxHp * 0.3 ? '#d64550' : '#ff2e4d';
  rr(g, 330, 13, Math.max(18, hpW * run.hp / run.maxHp), 20, 9); g.fill();
  text(g, `HP ${run.hp} / ${run.maxHp}`, 330 + hpW / 2, 24, 15, '#fff');
  text(g, `Gold ${run.gold}`, 600, 24, 17, '#ffd34d', 'left');
  text(g, `Deck ${run.deck.length} cards`, 712, 24, 17, PAPER, 'left');
  text(g, `Stop ${Math.min(run.floor + 1, 9)} of 9`, 880, 24, 17, PAPER, 'left');
  if (run.relics.length) {
    const names = { lantern: 'Brass Lantern', megaphone: 'Megaphone', sawdust: 'Sawdust Boots', curtaincall: 'Curtain Call' };
    text(g, 'Relic: ' + names[run.relics[0]] + (run.relics.length > 1 ? ` +${run.relics.length - 1}` : ''), 1008, 24, 14.5, TEAL, 'left');
  }
  if (screenLabel) text(g, screenLabel, W - 18, 24, 16, '#cbb7e8', 'right');
}

// ---------- card art glyphs ----------
function drawArt(g, art, cx, cy, s) {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineWidth = 3; g.lineCap = 'round';
  const ink = INK;
  if (art === 'whip') { g.strokeStyle = ink; g.beginPath(); g.moveTo(-22, 24); g.quadraticCurveTo(28, 20, 8, -8); g.quadraticCurveTo(-4, -26, 24, -24); g.stroke(); g.fillStyle = RED; g.fillRect(-28, 18, 12, 7); }
  else if (art === 'curtain') { g.fillStyle = RED; g.beginPath(); g.moveTo(-26, -26); g.quadraticCurveTo(0, -6, 26, -26); g.lineTo(26, 26); g.quadraticCurveTo(0, 10, -26, 26); g.closePath(); g.fill(); g.fillStyle = GOLD; g.fillRect(-28, -30, 56, 6); }
  else if (art === 'star' || art === 'firework') { g.fillStyle = GOLD; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 27; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); if (art === 'firework') { g.strokeStyle = RED; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); g.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); g.stroke(); } } }
  else if (art === 'knife' || art === 'saw') { for (const dx of [-16, 0, 16]) { g.fillStyle = '#d9dee6'; g.beginPath(); g.moveTo(dx, -28); g.lineTo(dx + 6, 6); g.lineTo(dx - 6, 6); g.closePath(); g.fill(); g.fillStyle = ink; g.fillRect(dx - 3, 6, 6, 18); } }
  else if (art === 'cannon') { g.fillStyle = ink; g.save(); g.rotate(-0.5); rr(g, -30, -11, 52, 22, 8); g.fill(); g.restore(); g.fillStyle = RED; g.beginPath(); g.arc(-16, 20, 12, 0, 7); g.arc(14, 20, 12, 0, 7); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(26, -22, 8, 0, 7); g.fill(); }
  else if (art === 'trapeze' || art === 'rope') { g.strokeStyle = ink; g.beginPath(); g.moveTo(-30, -28); g.lineTo(-18, 8); g.moveTo(30, -28); g.lineTo(18, 8); g.stroke(); g.fillStyle = RED; g.fillRect(-22, 6, 44, 6); g.fillStyle = TEAL; g.beginPath(); g.arc(0, 22, 9, 0, 7); g.fill(); }
  else if (art === 'pie') { g.fillStyle = '#e8e2d4'; g.beginPath(); g.ellipse(0, 4, 28, 20, 0, 0, 7); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(0, -12, 7, 0, 7); g.fill(); g.fillStyle = '#b9c4ce'; g.beginPath(); g.ellipse(0, 16, 30, 7, 0, 0, 7); g.fill(); }
  else if (art === 'stilts') { g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, -28); g.lineTo(-14, 28); g.moveTo(14, -28); g.lineTo(14, 28); g.stroke(); g.fillStyle = RED; g.fillRect(-22, -6, 16, 6); g.fillRect(6, -6, 16, 6); }
  else if (art === 'popcorn') { g.fillStyle = '#fff6e0'; for (const [x, y] of [[-14, -16], [0, -22], [14, -16], [-7, -10], [8, -10]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } g.fillStyle = RED; g.beginPath(); g.moveTo(-20, -8); g.lineTo(20, -8); g.lineTo(14, 28); g.lineTo(-14, 28); g.closePath(); g.fill(); g.fillStyle = PAPER; g.fillRect(-6, -8, 12, 34); }
  else if (art === 'lion') { g.fillStyle = '#c46a1e'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.arc(Math.cos(a) * 20, Math.sin(a) * 20, 10, 0, 7); g.fill(); } g.fillStyle = '#e8a34c'; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(-7, -3, 2.6, 0, 7); g.arc(7, -3, 2.6, 0, 7); g.fill(); g.beginPath(); g.moveTo(-4, 6); g.lineTo(4, 6); g.lineTo(0, 11); g.closePath(); g.fill(); }
  else if (art === 'note') { g.fillStyle = ink; g.beginPath(); g.ellipse(-12, 16, 10, 7, -0.4, 0, 7); g.ellipse(14, 10, 10, 7, -0.4, 0, 7); g.fill(); g.fillRect(-4, -22, 4, 38); g.fillRect(22, -28, 4, 38); g.save(); g.rotate(-0.2); g.fillRect(-4, -26, 30, 8); g.restore(); }
  else if (art === 'confetti') { const cols = [RED, GOLD, TEAL, '#7a2e8f']; for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % 4]; g.save(); g.translate(((i * 29) % 56) - 28, ((i * 41) % 56) - 28); g.rotate(i); g.fillRect(-4, -2, 8, 4); g.restore(); } }
  else if (art === 'net') { g.strokeStyle = ink; g.lineWidth = 2; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 9, -26); g.lineTo(i * 9, 26); g.stroke(); g.beginPath(); g.moveTo(-28, i * 8); g.lineTo(28, i * 8); g.stroke(); } }
  else if (art === 'mask') { g.fillStyle = PAPER; g.beginPath(); g.ellipse(0, 0, 24, 28, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.stroke(); g.fillStyle = ink; g.beginPath(); g.ellipse(-9, -6, 5, 3, 0, 0, 7); g.ellipse(9, -6, 5, 3, 0, 0, 7); g.fill(); g.strokeStyle = RED; g.beginPath(); g.arc(0, 8, 11, 0.2, Math.PI - 0.2); g.stroke(); }
  else if (art === 'spot') { g.fillStyle = 'rgba(255,211,77,0.75)'; g.beginPath(); g.moveTo(-6, -28); g.lineTo(6, -28); g.lineTo(26, 28); g.lineTo(-26, 28); g.closePath(); g.fill(); g.fillStyle = ink; g.fillRect(-12, -34, 24, 10); }
  else if (art === 'anvil') { g.fillStyle = '#4a4f5a'; g.beginPath(); g.moveTo(-30, -14); g.lineTo(18, -14); g.lineTo(30, -4); g.lineTo(8, 2); g.lineTo(8, 12); g.lineTo(20, 12); g.lineTo(20, 24); g.lineTo(-20, 24); g.lineTo(-20, 12); g.lineTo(-8, 12); g.lineTo(-8, 2); g.lineTo(-30, -4); g.closePath(); g.fill(); }
  else if (art === 'hat') { g.fillStyle = ink; g.fillRect(-16, -28, 32, 40); g.fillRect(-30, 10, 60, 7); g.fillStyle = GOLD; g.fillRect(-16, 2, 32, 8); }
  else if (art === 'wand') { g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-22, 24); g.lineTo(16, -14); g.stroke(); g.fillStyle = GOLD; g.beginPath(); g.arc(20, -18, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(20, -18, 4, 0, 7); g.fill(); }
  else if (art === 'ticket') { g.fillStyle = GOLD; rr(g, -30, -16, 60, 32, 5); g.fill(); g.strokeStyle = ink; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(12, -16); g.lineTo(12, 16); g.stroke(); g.setLineDash([]); text(g, 'ADMIT ONE', -8, 0, 11, ink); }
  else if (art === 'balloon') { g.fillStyle = TEAL; g.beginPath(); g.ellipse(0, -8, 17, 22, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(8, 22, 0, 30); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.ellipse(-6, -16, 5, 9, -0.4, 0, 7); g.fill(); }
  else if (art === 'drum') { g.fillStyle = RED; rr(g, -26, -12, 52, 34, 4); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.ellipse(0, -12, 26, 8, 0, 0, 7); g.fill(); g.strokeStyle = ink; g.lineWidth = 4; g.beginPath(); g.moveTo(-24, -30); g.lineTo(-6, -14); g.moveTo(24, -30); g.lineTo(6, -14); g.stroke(); }
  else { g.fillStyle = GOLD; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); }
  g.restore();
}

// ---------- a ticket-stub card ----------
export function drawCard(g, inst, x, y, w, opts = {}) {
  const h = w * 1.42, def = CARDS[inst.id];
  g.save(); g.translate(x, y); if (opts.rot) g.rotate(opts.rot);
  if (opts.glow) { g.shadowColor = GOLD; g.shadowBlur = 26; }
  g.fillStyle = opts.dim ? '#cfc0a0' : PAPER; rr(g, -w / 2, -h / 2, w, h, 12); g.fill();
  g.shadowBlur = 0;
  g.strokeStyle = RARITY_COLOR[def.rarity]; g.lineWidth = 4; rr(g, -w / 2, -h / 2, w, h, 12); g.stroke();
  // perforation
  g.strokeStyle = 'rgba(42,26,18,0.4)'; g.lineWidth = 2; g.setLineDash([5, 5]);
  g.beginPath(); g.moveTo(-w / 2 + 8, h / 2 - h * 0.15); g.lineTo(w / 2 - 8, h / 2 - h * 0.15); g.stroke(); g.setLineDash([]);
  // art window
  const aw = w - 20, ah = h * 0.34;
  const grad = g.createLinearGradient(0, -h / 2, 0, -h / 2 + ah + 34);
  grad.addColorStop(0, '#4a2158'); grad.addColorStop(1, '#8f2f3a');
  g.fillStyle = grad; rr(g, -aw / 2, -h / 2 + 30, aw, ah, 8); g.fill();
  drawArt(g, def.art, 0, -h / 2 + 30 + ah / 2, w / 150);
  let nameSize = w > 160 ? 19 : 15.5;
  g.font = `bold ${nameSize}px Georgia, serif`;
  while (g.measureText(cardName(inst)).width > w - 52 && nameSize > 10) { nameSize -= 1; g.font = `bold ${nameSize}px Georgia, serif`; }
  text(g, cardName(inst), 13, -h / 2 + 16, nameSize, INK);
  // cost gem (Spotlight)
  g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(-w / 2 + 17, -h / 2 + 17, 15, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  text(g, String(def.cost), -w / 2 + 17, -h / 2 + 18, 19, INK);
  // type ribbon
  g.fillStyle = def.kind === 'attack' ? RED : def.kind === 'power' ? '#7a2e8f' : TEAL;
  rr(g, -w / 2 + 12, -h / 2 + 34 + ah, w - 24, 20, 9); g.fill();
  text(g, def.kind.toUpperCase() + (def.target === 'all' ? ' · ALL' : ''), 0, -h / 2 + 44 + ah, 13, '#fff');
  wrap(g, cardText(inst), 0, h / 2 - h * 0.335, w - 22, 17, w > 160 ? 15.5 : 13.5, INK);
  text(g, '★ ADMIT ONE ★', 0, h / 2 - 13, 10.5, '#8a7a5c');
  g.restore();
  return h;
}

// ---------- sprites (drawn, clockwork troupe + ringmaster) ----------
function gear(g, x, y, r, color, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = color;
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-r * 0.16, -r * 1.18, r * 0.32, r * 0.4); g.restore(); }
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.fillStyle = PLUM; g.beginPath(); g.arc(0, 0, r * 0.38, 0, 7); g.fill();
  g.restore();
}
function windKey(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = GOLD; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(20, 0); g.stroke();
  g.save(); g.translate(28, 0); g.rotate(Math.sin(t * 2) * 0.5);
  g.beginPath(); g.ellipse(0, -13, 8, 13, 0, 0, 7); g.ellipse(0, 13, 8, 13, 0, 0, 7); g.stroke();
  g.restore(); g.restore();
}
function shadow(g, x, y, w) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y, w, w * 0.2, 0, 0, 7); g.fill(); }

export function drawPlayer(g, x, y, t, block) {
  shadow(g, x, y + 118, 62);
  const bob = Math.sin(t * 2.2) * 3;
  g.save(); g.translate(x, y + bob);
  // legs + boots
  g.fillStyle = '#2e2a4a'; g.fillRect(-24, 58, 17, 52); g.fillRect(8, 58, 17, 52);
  g.fillStyle = INK; g.fillRect(-28, 106, 24, 11); g.fillRect(5, 106, 24, 11);
  // tailcoat
  g.fillStyle = RED; g.beginPath();
  g.moveTo(-34, -38); g.lineTo(34, -38); g.lineTo(44, 78); g.lineTo(14, 78); g.lineTo(0, 6);
  g.lineTo(-14, 78); g.lineTo(-44, 78); g.closePath(); g.fill();
  g.fillStyle = '#f7ead0'; g.beginPath(); g.moveTo(-13, -38); g.lineTo(13, -38); g.lineTo(0, 26); g.closePath(); g.fill();
  g.fillStyle = GOLD; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-17, -22 + i * 22, 4, 0, 7); g.arc(17, -22 + i * 22, 4, 0, 7); g.fill(); }
  // arms: one raised with whip, one out to the crowd
  g.strokeStyle = RED; g.lineWidth = 15; g.lineCap = 'round';
  g.beginPath(); g.moveTo(30, -30); g.quadraticCurveTo(66, -58, 74, -96); g.stroke();
  g.beginPath(); g.moveTo(-30, -30); g.quadraticCurveTo(-62, -8, -70, 22); g.stroke();
  g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(75, -98, 9, 0, 7); g.arc(-71, 25, 9, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(75, -98); g.quadraticCurveTo(130, -120 + Math.sin(t * 3) * 8, 118, -66); g.stroke();
  // head, moustache, top hat
  g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -58, 21, 0, 7); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(-7, -62, 2.6, 0, 7); g.arc(7, -62, 2.6, 0, 7); g.fill();
  g.beginPath(); g.ellipse(0, -47, 13, 4.5, 0, 0, 7); g.fill();
  g.fillStyle = '#1c1c26'; g.fillRect(-19, -112, 38, 38); g.fillRect(-31, -78, 62, 8);
  g.fillStyle = GOLD; g.fillRect(-19, -86, 38, 9);
  g.restore();
  if (block > 0) {
    g.strokeStyle = 'rgba(127,212,255,0.9)'; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y + 6, 96, Math.PI * 0.75, Math.PI * 1.85); g.stroke();
    g.fillStyle = '#7fd4ff'; rr(g, x - 132, y - 52, 74, 28, 13); g.fill();
    text(g, `BLOCK ${block}`, x - 95, y - 37, 15, INK);
  }
}

export function drawEnemySprite(g, e, x, y, t) {
  const s = e.boss ? 1.55 : 1;
  shadow(g, x, y + 118 * s, 66 * s);
  const bob = Math.sin(t * 2 + x) * 3;
  g.save(); g.translate(x, y + bob); g.scale(s, s);
  if (e.flash > 0) { g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 40); }
  const brass = '#c9973f', copper = '#a8642e', iron = '#5a5f6e';
  if (e.kind === 'lion') {
    windKey(g, 52, -10, 0.9, t);
    g.fillStyle = copper; g.beginPath(); g.ellipse(6, 42, 56, 40, 0, 0, 7); g.fill();
    g.fillRect(-34, 66, 15, 46); g.fillRect(26, 66, 15, 46);
    g.strokeStyle = copper; g.lineWidth = 9; g.beginPath(); g.moveTo(58, 30); g.quadraticCurveTo(92, 6, 84, -34); g.stroke();
    g.fillStyle = '#7a2e1e'; g.beginPath(); g.arc(84, -40, 13, 0, 7); g.fill();
    g.fillStyle = '#8f4a16';
    for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; g.beginPath(); g.arc(-38 + Math.cos(a) * 40, -34 + Math.sin(a) * 40, 17, 0, 7); g.fill(); }
    g.fillStyle = brass; g.beginPath(); g.arc(-38, -34, 34, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(-50, -42, 4, 0, 7); g.arc(-27, -42, 4, 0, 7); g.fill();
    g.fillStyle = '#7a2e1e'; g.beginPath(); g.moveTo(-45, -28); g.lineTo(-31, -28); g.lineTo(-38, -19); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(-38, -16, 12, 0.3, Math.PI - 0.3); g.stroke();
    g.fillStyle = '#fff'; for (const dx of [-48, -38, -28]) { g.beginPath(); g.moveTo(dx - 4, -8); g.lineTo(dx + 4, -8); g.lineTo(dx, 3); g.closePath(); g.fill(); }
    gear(g, 12, 40, 17, GOLD, t * 0.8);
  } else if (e.kind === 'acrobat' || e.kind === 'juggler') {
    windKey(g, 26, -30, 0.8, t);
    g.strokeStyle = TEAL; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, 30); g.lineTo(-30, 96); g.moveTo(0, 30); g.lineTo(34, 88); g.stroke();
    g.fillStyle = TEAL; g.beginPath(); g.moveTo(-20, -46); g.lineTo(20, -46); g.lineTo(13, 36); g.lineTo(-13, 36); g.closePath(); g.fill();
    g.fillStyle = GOLD; g.fillRect(-20, -6, 40, 8);
    g.strokeStyle = '#f2c49b'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(-16, -40); g.quadraticCurveTo(-52, -70, -58, -104); g.stroke();
    g.beginPath(); g.moveTo(16, -40); g.quadraticCurveTo(52, -70, 58, -104); g.stroke();
    g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -66, 19, 0, 7); g.fill();
    g.fillStyle = RED; g.beginPath(); g.arc(0, -86, 10, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(-6, -68, 2.4, 0, 7); g.arc(6, -68, 2.4, 0, 7); g.fill();
    if (e.kind === 'juggler') for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.1, px = Math.cos(a) * 62, py = -128 + Math.sin(a) * 26;
      g.fillStyle = '#d9dee6'; g.beginPath(); g.moveTo(px, py - 16); g.lineTo(px + 5, py + 8); g.lineTo(px - 5, py + 8); g.closePath(); g.fill();
    }
    gear(g, 0, 12, 12, GOLD, -t);
  } else if (e.kind === 'clown') {
    windKey(g, 40, 0, 0.85, t);
    g.fillStyle = '#e8b13c'; g.beginPath(); g.ellipse(0, 34, 44, 58, 0, 0, 7); g.fill();
    g.fillStyle = RED; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, -2 + i * 30, 7, 0, 7); g.fill(); }
    g.strokeStyle = '#e8b13c'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-36, -6); g.quadraticCurveTo(-70, 18, -66, 52); g.stroke();
    g.beginPath(); g.moveTo(36, -6); g.quadraticCurveTo(72, -34, 66, -72); g.stroke();
    g.fillStyle = '#8a5a33'; g.fillRect(56, -104, 20, 36);
    g.fillStyle = '#f7f2e6'; g.beginPath(); g.arc(0, -62, 27, 0, 7); g.fill();
    g.fillStyle = RED; g.beginPath(); g.arc(0, -56, 8, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(-10, -70, 3, 0, 7); g.arc(10, -70, 3, 0, 7); g.fill();
    g.strokeStyle = RED; g.lineWidth = 4; g.beginPath(); g.arc(0, -48, 15, 0.25, Math.PI - 0.25); g.stroke();
    g.fillStyle = TEAL; g.beginPath(); g.moveTo(-20, -82); g.lineTo(20, -82); g.lineTo(4, -128); g.closePath(); g.fill();
    g.fillStyle = GOLD; g.beginPath(); g.arc(4, -130, 8, 0, 7); g.fill();
    g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4.5; g.beginPath(); g.arc(Math.cos(a) * 26, -30 + Math.sin(a) * 10, 9, 0, 7); g.fill(); }
  } else if (e.kind === 'strongman') {
    g.strokeStyle = iron; g.lineWidth = 9; g.beginPath(); g.moveTo(-96, -118); g.lineTo(96, -118); g.stroke();
    g.fillStyle = '#33363f';
    for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * 84, -118, 30, 0, 7); g.arc(sx * 62, -118, 22, 0, 7); g.fill(); }
    text(g, '500', -84, -117, 17, PAPER); text(g, '500', 84, -117, 17, PAPER);
    g.strokeStyle = '#d99a68'; g.lineWidth = 19; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-40, -52); g.quadraticCurveTo(-78, -84, -58, -114); g.stroke();
    g.beginPath(); g.moveTo(40, -52); g.quadraticCurveTo(78, -84, 58, -114); g.stroke();
    g.fillStyle = '#d99a68'; g.beginPath(); g.ellipse(0, 6, 54, 62, 0, 0, 7); g.fill();
    g.fillStyle = RED; g.beginPath(); g.moveTo(-40, -34); g.lineTo(40, -34); g.lineTo(30, 66); g.lineTo(-30, 66); g.closePath(); g.fill();
    g.fillStyle = INK; g.fillRect(-34, 52, 68, 16); g.fillStyle = GOLD; g.fillRect(-13, 54, 26, 12);
    g.fillStyle = '#2e2a4a'; g.fillRect(-32, 68, 20, 44); g.fillRect(12, 68, 20, 44);
    g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -66, 22, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.ellipse(0, -52, 17, 6, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(-8, -70, 2.8, 0, 7); g.arc(8, -70, 2.8, 0, 7); g.fill();
    gear(g, 0, 8, 15, GOLD, t * 0.6);
  } else if (e.kind === 'calliope') {
    const pipes = [70, 96, 118, 96, 70];
    pipes.forEach((ph, i) => {
      const px = -52 + i * 26;
      g.fillStyle = brass; rr(g, px - 10, -34 - ph, 20, ph, 6); g.fill();
      g.fillStyle = copper; g.fillRect(px - 10, -34 - ph, 20, 10);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      const puff = (t * 0.7 + i * 0.37) % 1;
      g.beginPath(); g.arc(px, -44 - ph - puff * 34, 7 + puff * 10, 0, 7); g.fill();
    });
    g.fillStyle = '#6e3b1e'; rr(g, -72, -40, 144, 108, 10); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 4; rr(g, -72, -40, 144, 108, 10); g.stroke();
    g.fillStyle = PAPER; g.fillRect(-58, 34, 116, 18);
    g.fillStyle = INK; for (let i = 0; i < 12; i++) if (i % 2) g.fillRect(-58 + i * 10, 34, 6, 12);
    g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(-30, -8, 9, 0, 7); g.arc(30, -8, 9, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(-30, -8, 4, 0, 7); g.arc(30, -8, 4, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(0, 8, 20, 0.3, Math.PI - 0.3); g.stroke();
    for (const sx of [-46, 46]) { g.fillStyle = iron; g.beginPath(); g.arc(sx, 82, 24, 0, 7); g.fill(); gear(g, sx, 82, 13, GOLD, t); }
  } else { // automaton, the boss
    windKey(g, 74, -30, 1.25, t);
    g.strokeStyle = copper; g.lineWidth = 20; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-58, -34); g.quadraticCurveTo(-112, 6, -104, 62); g.stroke();
    g.beginPath(); g.moveTo(58, -34); g.quadraticCurveTo(112, -66, 122, -118); g.stroke();
    g.fillStyle = brass; g.beginPath(); g.moveTo(-62, -56); g.lineTo(62, -56); g.lineTo(46, 74); g.lineTo(-46, 74); g.closePath(); g.fill();
    g.fillStyle = RED; g.beginPath(); g.moveTo(-62, -56); g.lineTo(0, 30); g.lineTo(62, -56); g.lineTo(40, -56); g.lineTo(0, 4); g.lineTo(-40, -56); g.closePath(); g.fill();
    gear(g, 0, 34, 26, GOLD, t * 0.7);
    g.fillStyle = '#2e2a4a'; g.fillRect(-40, 74, 26, 42); g.fillRect(14, 74, 26, 42);
    g.fillStyle = brass; g.beginPath(); g.arc(0, -92, 40, 0, 7); g.fill();
    gear(g, 0, -92, 44, copper, -t * 0.4);
    g.fillStyle = brass; g.beginPath(); g.arc(0, -92, 32, 0, 7); g.fill();
    g.fillStyle = '#ffdf6b'; g.beginPath(); g.arc(-13, -98, 7, 0, 7); g.arc(13, -98, 7, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(-13, -98, 3, 0, 7); g.arc(13, -98, 3, 0, 7); g.fill();
    g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.arc(0, -76, 17, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = GOLD; g.beginPath();
    g.moveTo(-26, -128); g.lineTo(-26, -152); g.lineTo(-13, -136); g.lineTo(0, -158); g.lineTo(13, -136); g.lineTo(26, -152); g.lineTo(26, -128);
    g.closePath(); g.fill();
    g.fillStyle = RED; g.beginPath(); g.arc(0, -134, 6, 0, 7); g.fill();
  }
  g.restore();
}

function intentBanner(g, e, x, y) {
  const it = intentOf(e);
  const main = it.type === 'attack' ? `ATTACK ${it.n + e.strength}${it.hits ? ' x' + it.hits : ''}`
    : it.type === 'defend' ? `DEFEND +${it.n}` : it.type === 'buff' ? `BUFF +${it.n} STR` : 'DEBUFF';
  const col = it.type === 'attack' ? '#d64550' : it.type === 'defend' ? '#4a7fb5' : it.type === 'buff' ? '#e0a526' : '#3fa7a0';
  g.font = 'bold 19px Georgia, serif';
  const w = Math.max(g.measureText(main).width, g.measureText(it.label).width * 0.78) + 56;
  g.fillStyle = 'rgba(16,8,24,0.92)'; rr(g, x - w / 2, y - 30, w, 58, 14); g.fill();
  g.strokeStyle = col; g.lineWidth = 3; rr(g, x - w / 2, y - 30, w, 58, 14); g.stroke();
  // icon
  g.save(); g.translate(x - w / 2 + 24, y);
  if (it.type === 'attack') { g.strokeStyle = col; g.lineWidth = 4; g.beginPath(); g.moveTo(-9, 11); g.lineTo(10, -12); g.stroke(); g.fillStyle = col; g.beginPath(); g.moveTo(10, -14); g.lineTo(14, -4); g.lineTo(4, -6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-12, 4); g.lineTo(-4, 12); g.stroke(); }
  else if (it.type === 'defend') { g.fillStyle = col; g.beginPath(); g.moveTo(0, -14); g.lineTo(11, -9); g.lineTo(11, 3); g.quadraticCurveTo(11, 12, 0, 16); g.quadraticCurveTo(-11, 12, -11, 3); g.lineTo(-11, -9); g.closePath(); g.fill(); }
  else { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
  g.restore();
  text(g, main, x + 16, y - 11, 19, '#fff');
  text(g, it.label, x + 16, y + 13, 13.5, '#cbb7e8');
}

function statusPips(g, e, x, y) {
  const parts = [];
  if (e.block > 0) parts.push([`BLOCK ${e.block}`, '#7fd4ff']);
  if (e.strength > 0) parts.push([`STR +${e.strength}`, '#ffd34d']);
  if (e.dazzle > 0) parts.push([`DAZZLE ${e.dazzle}`, '#ff9de2']);
  if (e.tangle > 0) parts.push([`TANGLE ${e.tangle}`, TEAL]);
  if (e.rust > 0) parts.push([`RUST ${e.rust}`, '#e08a4c']);
  let cx = x - (parts.length - 1) * 47;
  for (const [s, col] of parts) {
    g.fillStyle = 'rgba(16,8,24,0.9)'; rr(g, cx - 44, y - 12, 88, 24, 12); g.fill();
    g.strokeStyle = col; g.lineWidth = 2; rr(g, cx - 44, y - 12, 88, 24, 12); g.stroke();
    text(g, s, cx, y + 1, 13, col); cx += 94;
  }
}

// ---------- combat screen ----------
export function handLayout(count) {
  const out = [], spacing = count <= 5 ? 148 : Math.min(148, 740 / count);
  for (let i = 0; i < count; i++) {
    const off = i - (count - 1) / 2;
    out.push({ x: W / 2 + 8 + off * spacing, y: 608 + Math.abs(off) * 8, rot: off * 0.045, w: 146 });
  }
  return out;
}

export function drawCombat(g, run, c, t, hover) {
  drawStage(g, t);
  drawHud(g, run, c.enemies.some((e) => e.boss) ? 'FINALE' : `Turn ${c.turn}`);
  const shakeX = c.shake > 0 ? (Math.random() - 0.5) * c.shake : 0;
  g.save(); g.translate(shakeX, 0);
  // spotlight cone on the player
  g.fillStyle = 'rgba(255,220,130,0.13)';
  g.beginPath(); g.moveTo(PLAYER_POS.x - 26, 52); g.lineTo(PLAYER_POS.x + 26, 52);
  g.lineTo(PLAYER_POS.x + 150, 500); g.lineTo(PLAYER_POS.x - 150, 500); g.closePath(); g.fill();
  drawPlayer(g, PLAYER_POS.x, PLAYER_POS.y, t, c.block);
  text(g, 'YOU · THE RINGMASTER', PLAYER_POS.x, PLAYER_POS.y + 142, 16, PAPER);
  if (c.applause > 0) {
    g.fillStyle = GOLD; rr(g, PLAYER_POS.x - 78, PLAYER_POS.y + 152, 156, 27, 13); g.fill();
    text(g, `APPLAUSE +${c.applause} DMG`, PLAYER_POS.x, PLAYER_POS.y + 166, 15, INK);
  }
  c.enemies.forEach((e, i) => {
    const p = enemyPos(i, c.enemies.length);
    if (e.dead) { gear(g, p.x, 468, 30, '#5a5f6e', 0.4); gear(g, p.x + 44, 482, 18, '#8a5a33', 1.2); return; }
    if (i === c.selected && !c.over) {
      g.strokeStyle = GOLD; g.lineWidth = 3; g.setLineDash([9, 7]);
      g.beginPath(); g.ellipse(p.x, 472, 92, 24, 0, 0, 7); g.stroke(); g.setLineDash([]);
      text(g, '▼ TARGET', p.x, 506, 13.5, GOLD);
    }
    drawEnemySprite(g, e, p.x, p.y, t);
    intentBanner(g, e, p.x, e.boss ? 118 : 148);
    // name + HP bar
    text(g, e.name, p.x, 442, e.boss ? 20 : 17, PAPER);
    const bw = e.boss ? 300 : 196;
    g.fillStyle = '#3a1522'; rr(g, p.x - bw / 2, 454, bw, 19, 9); g.fill();
    g.fillStyle = '#d64550'; rr(g, p.x - bw / 2, 454, Math.max(16, bw * e.hp / e.maxHp), 19, 9); g.fill();
    text(g, `${e.hp} / ${e.maxHp} HP`, p.x, 464, 14, '#fff');
    statusPips(g, e, p.x, 490);
  });
  // log line
  g.fillStyle = 'rgba(16,8,24,0.85)'; rr(g, W / 2 - 330, 58, 660, 34, 17); g.fill();
  text(g, c.log, W / 2, 76, 16.5, '#f3e5c3');
  // floaters
  for (const f of c.floaters) {
    g.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(g, f.text, f.x, f.y - f.t * 56, 30, f.color);
    g.globalAlpha = 1;
  }
  g.restore();
  // ---- bottom bar: energy orb, piles, hand, end turn ----
  g.fillStyle = 'rgba(16,8,24,0.94)'; g.fillRect(0, 528, W, H - 528);
  g.fillStyle = GOLD; g.fillRect(0, 528, W, 2);
  // Spotlight energy orb
  const orb = g.createRadialGradient(84, 596, 8, 84, 612, 58);
  orb.addColorStop(0, '#fff3c4'); orb.addColorStop(0.55, '#ffd34d'); orb.addColorStop(1, '#c47f12');
  g.fillStyle = orb; g.beginPath(); g.arc(84, 612, 52, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 3; g.stroke();
  text(g, `${c.energy}/${c.maxEnergy}`, 84, 604, 34, INK);
  text(g, 'SPOTLIGHT', 84, 632, 13, INK);
  // draw + discard piles
  for (const [x, label, n] of [[176, 'DRAW', c.drawPile.length], [1048, 'DISCARD', c.discard.length]]) {
    g.fillStyle = '#4a2158'; rr(g, x - 34, 566, 68, 94, 9); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 2.5; rr(g, x - 34, 566, 68, 94, 9); g.stroke();
    drawArt(g, 'star', x, 600, 0.72);
    text(g, String(n), x, 640, 22, '#fff');
    text(g, label, x, 682, 13, PAPER);
  }
  // hand of cards
  const layout = handLayout(c.hand.length);
  layout.forEach((pos, i) => {
    const inst = c.hand[i], def = CARDS[inst.id];
    const lift = hover === i ? -34 : 0;
    drawCard(g, inst, pos.x, pos.y + lift, hover === i ? 162 : pos.w,
      { rot: pos.rot, glow: hover === i, dim: def.cost > c.energy });
    text(g, String(i + 1), pos.x - 58, 700, 14, '#cbb7e8');
  });
  // End Turn button
  const bx = 1186, by = 612;
  g.fillStyle = RED; rr(g, bx - 78, by - 40, 156, 80, 16); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 3.5; rr(g, bx - 78, by - 40, 156, 80, 16); g.stroke();
  text(g, 'END TURN', bx, by - 12, 23, '#fff');
  text(g, 'press E', bx, by + 18, 14, '#ffd9d4');
  if (c.over) {
    g.fillStyle = 'rgba(10,5,16,0.55)'; g.fillRect(0, 48, W, 480);
    text(g, c.over === 'won' ? '★ STANDING OVATION! ★' : 'THE CURTAIN FALLS…', W / 2, 268, 54, GOLD);
    text(g, c.over === 'won' ? 'The troupe bows. Click to take your encore.' : 'Click to start a new run.', W / 2, 322, 21, PAPER);
  }
}

// ---------- route-poster map ----------
function nodeIcon(g, icon, x, y, s, color) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = color; g.strokeStyle = color; g.lineWidth = 4; g.lineCap = 'round';
  if (icon === 'tent') { g.beginPath(); g.moveTo(0, -22); g.lineTo(24, 18); g.lineTo(-24, 18); g.closePath(); g.fill(); g.fillStyle = PLUM; g.beginPath(); g.moveTo(0, -2); g.lineTo(9, 18); g.lineTo(-9, 18); g.closePath(); g.fill(); g.strokeStyle = color; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, -32); g.lineTo(13, -27); g.lineTo(0, -22); g.stroke(); }
  else if (icon === 'skull') { g.beginPath(); g.arc(0, -4, 17, 0, 7); g.fill(); g.fillRect(-10, 8, 20, 12); g.fillStyle = PLUM; g.beginPath(); g.arc(-7, -6, 4.5, 0, 7); g.arc(7, -6, 4.5, 0, 7); g.fill(); g.fillRect(-2, 2, 4, 7); }
  else if (icon === 'crystal') { g.beginPath(); g.arc(0, -6, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(-6, -13, 6, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.moveTo(-14, 22); g.lineTo(14, 22); g.lineTo(8, 10); g.lineTo(-8, 10); g.closePath(); g.fill(); }
  else if (icon === 'coin') { g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.fillStyle = PLUM; text(g, 'G', 0, 1, 24, PLUM); }
  else if (icon === 'moon') { g.beginPath(); g.arc(0, 0, 19, 0, 7); g.fill(); g.fillStyle = '#2b1a3e'; g.beginPath(); g.arc(9, -6, 16, 0, 7); g.fill(); }
  else if (icon === 'crown') { g.beginPath(); g.moveTo(-24, 16); g.lineTo(-24, -12); g.lineTo(-11, 2); g.lineTo(0, -20); g.lineTo(11, 2); g.lineTo(24, -12); g.lineTo(24, 16); g.closePath(); g.fill(); }
  g.restore();
}

export function drawMap(g, run, t, reachable) {
  drawStage(g, t);
  drawHud(g, run, 'ROUTE MAP');
  g.fillStyle = 'rgba(243,229,195,0.96)'; rr(g, 44, 66, W - 88, 560, 18); g.fill();
  g.strokeStyle = RED; g.lineWidth = 5; rr(g, 44, 66, W - 88, 560, 18); g.stroke();
  text(g, '★ THE CLOCKWORK CIRCUS · TOUR ROUTE ★', W / 2, 104, 31, RED);
  text(g, 'Pick your next stop. Every road ends at the Grand Finale — and the Automaton.', W / 2, 136, 17, INK);
  const cols = run.map;
  // paths
  for (const col of cols) for (const node of col) {
    const a = nodePos(node, cols);
    for (const r of node.next) {
      const b = nodePos(cols[node.col + 1][r], cols);
      const live = reachable.some((n) => n.col === node.col + 1 && n.row === r) && (node.current || run.floor === -1 && node.col === 0);
      g.strokeStyle = live ? RED : 'rgba(42,26,18,0.35)';
      g.lineWidth = live ? 4.5 : 2.5; g.setLineDash([8, 7]);
      g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 14, b.x, b.y); g.stroke();
      g.setLineDash([]);
    }
  }
  for (const col of cols) for (const node of col) {
    const p = nodePos(node, cols), info = NODE_INFO[node.kind];
    const isReach = reachable.includes(node);
    const pulse = isReach ? 1 + Math.sin(t * 4) * 0.08 : 1;
    const R = (node.kind === 'boss' ? 46 : 33) * pulse;
    if (isReach) { g.fillStyle = 'rgba(224,165,38,0.4)'; g.beginPath(); g.arc(p.x, p.y, R + 13, 0, 7); g.fill(); }
    g.fillStyle = node.done ? '#b8a888' : '#2b1a3e';
    g.beginPath(); g.arc(p.x, p.y, R, 0, 7); g.fill();
    g.strokeStyle = node.current ? GOLD : info.color; g.lineWidth = node.current ? 6 : 3.5; g.stroke();
    nodeIcon(g, info.icon, p.x, p.y, node.kind === 'boss' ? 1.25 : 0.95, node.done ? '#6e5f45' : info.color);
    if (node.current) text(g, 'YOU ARE HERE', p.x, p.y - R - 16, 14, RED);
    if (node.kind === 'boss') text(g, 'GRAND FINALE', p.x, p.y + R + 20, 17, RED);
    else if (isReach) text(g, info.label, p.x, p.y + R + 17, 14.5, INK);
  }
  // legend
  const kinds = ['fight', 'elite', 'event', 'shop', 'rest', 'boss'];
  kinds.forEach((k, i) => {
    const x = 185 + i * 172, y = 598;
    nodeIcon(g, NODE_INFO[k].icon, x - 62, y, 0.6, NODE_INFO[k].color);
    text(g, NODE_INFO[k].label, x - 40, y, 14.5, INK, 'left');
  });
  text(g, 'Click a glowing stop to travel there · D = view deck', W / 2, 664, 17, PAPER);
}

// ---------- reward / choice screens ----------
export function drawReward(g, run, choices, t, hover, goldWon) {
  drawStage(g, t);
  drawHud(g, run, 'ENCORE');
  text(g, '★ ENCORE! CHOOSE A NEW ACT ★', W / 2, 118, 42, GOLD);
  text(g, `The crowd throws ${goldWon} gold. Add one card to your deck (${run.deck.length} cards), or take a bow and skip.`, W / 2, 160, 19, PAPER);
  choices.forEach((inst, i) => {
    const x = W / 2 + (i - 1) * 300, y = 388;
    drawCard(g, inst, x, y, hover === i ? 216 : 202, { glow: hover === i });
    text(g, CARDS[inst.id].rarity.toUpperCase(), x, y + 160, 16, RARITY_COLOR[CARDS[inst.id].rarity]);
  });
  g.fillStyle = 'rgba(16,8,24,0.9)'; rr(g, W / 2 - 130, 612, 260, 52, 14); g.fill();
  g.strokeStyle = PAPER; g.lineWidth = 2.5; rr(g, W / 2 - 130, 612, 260, 52, 14); g.stroke();
  text(g, 'SKIP — TAKE A BOW', W / 2, 639, 19, PAPER);
}

export function drawChoice(g, run, title, lines, options, t, hover) {
  drawStage(g, t);
  drawHud(g, run, '');
  g.fillStyle = 'rgba(243,229,195,0.97)'; rr(g, W / 2 - 430, 108, 860, 470, 18); g.fill();
  g.strokeStyle = RED; g.lineWidth = 5; rr(g, W / 2 - 430, 108, 860, 470, 18); g.stroke();
  text(g, title, W / 2, 162, 36, RED);
  lines.forEach((s, i) => text(g, s, W / 2, 214 + i * 30, 19, INK));
  options.forEach((opt, i) => {
    const y = 330 + i * 76;
    g.fillStyle = hover === i ? RED : '#2b1a3e'; rr(g, W / 2 - 340, y - 30, 680, 60, 14); g.fill();
    if (hover === i) { g.strokeStyle = GOLD; g.lineWidth = 3; rr(g, W / 2 - 340, y - 30, 680, 60, 14); g.stroke(); }
    text(g, opt.label, W / 2, y - 8, 21, '#fff');
    if (opt.sub) text(g, opt.sub, W / 2, y + 17, 15, '#cbb7e8');
  });
}

export function drawShop(g, run, items, t, hover) {
  drawStage(g, t);
  drawHud(g, run, 'POPCORN STAND');
  text(g, '★ THE POPCORN STAND ★', W / 2, 112, 40, GOLD);
  text(g, `“Fresh acts! Hot popcorn! No refunds!”  ·  You have ${run.gold} gold.`, W / 2, 152, 19, PAPER);
  items.forEach((item, i) => {
    const x = W / 2 + (i - 1) * 300, y = 392;
    if (item.sold) { text(g, 'SOLD OUT', x, y, 26, '#8a7a5c'); return; }
    drawCard(g, item.inst, x, y, hover === i ? 208 : 196, { glow: hover === i, dim: run.gold < item.price });
    g.fillStyle = GOLD; rr(g, x - 62, y + 148, 124, 34, 16); g.fill();
    text(g, `${item.price} GOLD`, x, y + 166, 18, INK);
  });
  const opts = ['Heal 18 HP — 40 gold', 'Remove a card — 50 gold', 'Leave the stand'];
  opts.forEach((s, i) => {
    const x = W / 2 + (i - 1) * 300;
    g.fillStyle = hover === 3 + i ? RED : 'rgba(16,8,24,0.92)'; rr(g, x - 140, 600, 280, 50, 13); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 2; rr(g, x - 140, 600, 280, 50, 13); g.stroke();
    text(g, s, x, 626, 17.5, '#fff');
  });
}

export function drawTitle(g, t) {
  drawStage(g, t);
  text(g, '★ STEP RIGHT UP ★', W / 2, 118, 26, TEAL);
  text(g, 'THE CLOCKWORK', W / 2, 190, 84, GOLD);
  text(g, 'CIRCUS', W / 2, 272, 104, '#f3e5c3');
  text(g, 'A roguelike deckbuilder — your troupe has wound itself rogue.', W / 2, 336, 22, PAPER);
  text(g, 'Draft acts, read their intents, and face the Grand Automaton at the finale.', W / 2, 368, 19, '#cbb7e8');
  drawPlayer(g, 330, 470, t, 0);
  drawEnemySprite(g, { kind: 'lion', boss: false, flash: 0 }, 950, 470, t);
  g.fillStyle = RED; rr(g, W / 2 - 190, 452, 380, 72, 18); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 4; rr(g, W / 2 - 190, 452, 380, 72, 18); g.stroke();
  text(g, '▶  RAISE THE CURTAIN', W / 2, 489, 28, '#fff');
  text(g, 'Mouse: click cards & stops · Keys 1-9 play cards · E ends turn · D views deck', W / 2, 566, 17, PAPER);
  text(g, 'Every run is seeded — the same seed, the same show. Add ?seed=42 to the address.', W / 2, 596, 15, '#cbb7e8');
}

export function drawEnd(g, run, won, t) {
  drawStage(g, t);
  drawHud(g, run, won ? 'FINALE' : 'CURTAIN');
  text(g, won ? '★ THE GRAND FINALE IS YOURS! ★' : 'THE CURTAIN FALLS', W / 2, 200, 52, GOLD);
  text(g, won ? 'The Automaton bows, gears still. The circus is yours again, Ringmaster.'
    : 'The troupe winds down without you. The sawdust keeps your footprints.', W / 2, 256, 21, PAPER);
  const stats = [
    `Stops on tour: ${run.floor + 1} of 9`, `Cards in deck: ${run.deck.length}`,
    `Gold: ${run.gold}`, `Relics: ${run.relics.length ? run.relics.join(', ') : 'none'}`,
    `Seed: ${run.seed}`,
  ];
  stats.forEach((s, i) => text(g, s, W / 2, 330 + i * 36, 21, PAPER));
  g.fillStyle = RED; rr(g, W / 2 - 200, 540, 400, 66, 16); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 4; rr(g, W / 2 - 200, 540, 400, 66, 16); g.stroke();
  text(g, '▶  ENCORE — NEW RUN', W / 2, 574, 26, '#fff');
}

export function drawDeck(g, run, t) {
  g.fillStyle = 'rgba(10,5,16,0.93)'; g.fillRect(0, 0, W, H);
  text(g, `YOUR DECK — ${run.deck.length} CARDS`, W / 2, 56, 34, GOLD);
  const sorted = [...run.deck].sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost || a.id.localeCompare(b.id));
  sorted.forEach((inst, i) => {
    const col = i % 8, row = Math.floor(i / 8);
    drawCard(g, inst, 118 + col * 150, 196 + row * 228, 132, {});
  });
  text(g, 'Click anywhere or press D / Esc to close', W / 2, H - 34, 17, PAPER);
}
