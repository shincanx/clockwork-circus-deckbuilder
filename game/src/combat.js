// combat.js — turn-based card combat: draw, Spotlight energy, Applause,
// Dazzle/Tangle/Rust statuses, enemy intents resolving after End Turn.
import { CARDS, scaledFx } from './cards.js';
import { intentOf, spawnEnemy } from './enemies.js';

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function startCombat(run, enemyIds) {
  const c = {
    enemies: enemyIds.map((id) => spawnEnemy(id, run.floor)),
    drawPile: shuffle(run.rng, run.deck.map((inst) => ({ ...inst }))),
    hand: [], discard: [], exhaust: [],
    energy: 3 + (run.relics.includes('lantern') ? 1 : 0), maxEnergy: 3 + (run.relics.includes('lantern') ? 1 : 0),
    block: 0, applause: run.relics.includes('megaphone') ? 3 : 0, strength: 0,
    powerApplause: 0, energyNext: 0, turn: 1, selected: 0, over: null,
    log: 'The crowd hushes. The rogue troupe takes the ring!',
    floaters: [], shake: 0,
  };
  drawCards(run, c, 5);
  return c;
}

export function drawCards(run, c, n) {
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = shuffle(run.rng, c.discard); c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function floater(c, x, y, text, color) { c.floaters.push({ x, y, text, color, t: 0 }); }

export function enemyPos(i, count) {
  if (count === 1) return { x: 880, y: 330 };
  return { x: 770 + i * 235, y: 330 };
}
export const PLAYER_POS = { x: 265, y: 345 };

function hurtEnemy(run, c, e, raw, idx) {
  let dmg = raw + c.strength + c.applause;
  if (e.dazzle > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked; dmg -= blocked;
  e.hp -= dmg; e.flash = 1; c.shake = Math.max(c.shake, dmg >= 12 ? 7 : 3);
  const p = enemyPos(idx, c.enemies.length);
  floater(c, p.x, p.y - 130, blocked > 0 && dmg === 0 ? 'BLOCKED' : `-${dmg}`, dmg >= 14 ? '#ffd34d' : '#ff6b5e');
  if (e.hp <= 0 && !e.dead) { e.dead = true; e.hp = 0; c.log = `${e.name} collapses in a shower of gears!`; }
  return dmg;
}

// Play hand[handIdx] at enemy targetIdx. Returns true if it resolved.
export function playCard(run, c, handIdx, targetIdx) {
  const inst = c.hand[handIdx];
  if (!inst || c.over) return false;
  const def = CARDS[inst.id];
  if (def.cost > c.energy) { c.log = 'Not enough Spotlight for that act!'; return false; }
  const fx = scaledFx(inst);
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  const alive = c.enemies.map((e, i) => [e, i]).filter(([e]) => !e.dead);
  const target = c.enemies[targetIdx] && !c.enemies[targetIdx].dead ? [c.enemies[targetIdx], targetIdx] : alive[0];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (def.target === 'all') {
        for (const [e, i] of alive) if (!e.dead) hurtEnemy(run, c, e, fx.dmg, i);
      } else if (target && !target[0].dead) {
        hurtEnemy(run, c, target[0], fx.dmg, target[1]);
      }
    }
    c.applause = 0; // Applause is spent on the attack that uses it
  }
  const applyTo = def.target === 'all' ? alive.map(([e]) => e) : target ? [target[0]] : [];
  for (const e of applyTo) {
    if (fx.dazzle) e.dazzle += fx.dazzle;
    if (fx.tangle) e.tangle += fx.tangle;
    if (fx.rust) e.rust += fx.rust;
  }
  if (fx.block) { c.block += fx.block; floater(c, PLAYER_POS.x, PLAYER_POS.y - 140, `+${fx.block} BLOCK`, '#7fd4ff'); }
  if (fx.applause) { c.applause += fx.applause; floater(c, PLAYER_POS.x, PLAYER_POS.y - 165, `+${fx.applause} APPLAUSE`, '#ffd34d'); }
  if (fx.draw) drawCards(run, c, fx.draw);
  if (fx.energy) c.energy += fx.energy;
  if (fx.energyNext) c.energyNext += fx.energyNext;
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); floater(c, PLAYER_POS.x, PLAYER_POS.y - 140, `+${fx.heal} HP`, '#8fe388'); }
  if (fx.strength) c.strength += fx.strength;
  if (fx.powerApplause) c.powerApplause += fx.powerApplause;
  c.log = `You perform ${def.name}!`;
  (fx.exhaustSelf ? c.exhaust : c.discard).push(inst);
  if (c.enemies.every((e) => e.dead)) c.over = 'won';
  return true;
}

// Enemies act on their shown intents, then a fresh player turn begins.
export function endTurn(run, c) {
  if (c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  for (const e of c.enemies) {
    if (e.dead) continue;
    if (e.rust > 0) { e.hp -= e.rust; e.flash = 1; const i = c.enemies.indexOf(e); const p = enemyPos(i, c.enemies.length);
      floater(c, p.x, p.y - 130, `RUST -${e.rust}`, '#e08a4c'); e.rust = Math.max(0, e.rust - 1);
      if (e.hp <= 0) { e.dead = true; e.hp = 0; continue; } }
    const intent = intentOf(e);
    if (intent.type === 'attack') {
      const hits = intent.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = intent.n + e.strength;
        if (e.tangle > 0) dmg = Math.floor(dmg * 0.75);
        if (run.relics.includes('sawdust') && dmg > 1) dmg -= 1;
        const blocked = Math.min(c.block, dmg);
        c.block -= blocked; dmg -= blocked; run.hp -= dmg; c.shake = Math.max(c.shake, 5);
        floater(c, PLAYER_POS.x, PLAYER_POS.y - 140, dmg > 0 ? `-${dmg}` : 'BLOCKED', '#ff6b5e');
      }
      c.log = `${e.name}: ${intent.label}!`;
    } else if (intent.type === 'defend') { e.block += intent.n; c.log = `${e.name}: ${intent.label} (+${intent.n} Block).`; }
    else if (intent.type === 'buff') { e.strength += intent.n; c.log = `${e.name}: ${intent.label}.`; }
    else if (intent.type === 'debuff') { c.applause = Math.max(0, c.applause - intent.n); c.log = `${e.name}: ${intent.label} — Applause fades.`; }
    if (e.dazzle > 0) e.dazzle--;
    if (e.tangle > 0) e.tangle--;
    e.turn++;
    if (run.hp <= 0) { run.hp = 0; c.over = 'lost'; return; }
  }
  if (c.enemies.every((e) => e.dead)) { c.over = 'won'; return; }
  c.turn++;
  c.block = run.relics.includes('curtaincall') ? Math.min(c.block, 6) : 0;
  c.energy = c.maxEnergy + c.energyNext; c.energyNext = 0;
  if (c.powerApplause) c.applause += c.powerApplause;
  drawCards(run, c, 5);
}
