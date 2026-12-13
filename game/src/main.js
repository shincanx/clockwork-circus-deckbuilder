// main.js — game flow: title, route map, combat, reward, shop, rest, event,
// finale. Mouse + keyboard. ?seed=N makes a run reproducible; ?shot=<scene>
// stages a deterministic scene for screenshots (same render code as play).
import { CARDS, DRAFT_POOL, STARTER_DECK } from './cards.js';
import { encounterFor } from './enemies.js';
import { generateMap, nodePos } from './map.js';
import { startCombat, playCard, endTurn, enemyPos } from './combat.js';
import { sfx } from './audio.js';
import * as R from './render.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = R.W; canvas.height = R.H;
const params = new URLSearchParams(location.search);

function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const RELICS = {
  lantern: 'Brass Lantern (+1 Spotlight)', megaphone: 'Megaphone (start: 3 Applause)',
  sawdust: 'Sawdust Boots (-1 damage taken)', curtaincall: 'Curtain Call (keep 6 Block)',
};

let screen = 'title'; // title | map | combat | reward | shop | choice | end
let run = null, combat = null, hover = -1, mouse = { x: 0, y: 0 };
let rewardChoices = [], rewardGold = 0, shopItems = [], choice = null, showDeck = false;

function newRun(seed) {
  const rng = mulberry(seed);
  run = { seed, rng, hp: 72, maxHp: 72, gold: 60, floor: -1, node: null,
    deck: STARTER_DECK.map((id) => ({ id, up: false })), relics: [], map: generateMap(rng) };
  screen = 'map';
}
function reachable() {
  if (!run.node) return run.map[0];
  return run.node.next.map((r) => run.map[run.node.col + 1][r]);
}
function draftChoices(n) {
  const out = [], seen = new Set();
  while (out.length < n) {
    const roll = run.rng();
    const rarity = roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare';
    const pool = DRAFT_POOL.filter((id) => CARDS[id].rarity === rarity && !seen.has(id));
    const id = pool[Math.floor(run.rng() * pool.length)];
    seen.add(id); out.push({ id, up: false });
  }
  return out;
}

function enterNode(node) {
  if (run.node) run.node.current = false;
  node.current = true; node.done = true;
  run.node = node; run.floor = node.col;
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
    combat = startCombat(run, encounterFor(run.rng, node.col, node.kind));
    screen = 'combat';
  } else if (node.kind === 'shop') {
    shopItems = draftChoices(3).map((inst) => ({
      inst, sold: false,
      price: CARDS[inst.id].rarity === 'rare' ? 150 : CARDS[inst.id].rarity === 'uncommon' ? 95 : 60,
    }));
    screen = 'shop';
  } else if (node.kind === 'rest') {
    choice = { title: 'THE REST WAGON', lines: ['Lamplight, tea, and a sewing kit for torn costumes.', `HP ${run.hp} / ${run.maxHp} · Deck ${run.deck.length} cards`],
      options: [
        { label: 'Rest — heal 24 HP', sub: 'Sleep while the calliope cools', act: () => { run.hp = Math.min(run.maxHp, run.hp + 24); toMap(); } },
        { label: 'Rehearse — upgrade a random card', sub: 'Its numbers grow by half', act: () => {
          const plain = run.deck.filter((c) => !c.up);
          if (plain.length) plain[Math.floor(run.rng() * plain.length)].up = true;
          toMap(); } },
      ] };
    screen = 'choice';
  } else { // fortune teller event
    choice = { title: 'THE FORTUNE TELLER', lines: ['Madame Brass peers into her crystal gear.', '“I see gold… and teeth. Choose, Ringmaster.”'],
      options: [
        { label: 'Cross her palm — pay 30 gold, gain a relic', sub: 'A charm from the old country', act: () => {
          if (run.gold >= 30) { run.gold -= 30; gainRelic(); } toMap(); } },
        { label: 'Read the dark cards — gain a rare card, lose 6 HP', sub: 'The teeth were literal', act: () => {
          run.hp = Math.max(1, run.hp - 6);
          run.deck.push(draftChoices(3).find((c) => CARDS[c.id].rarity === 'rare') || { id: 'finale', up: false });
          toMap(); } },
        { label: 'Bow and leave', sub: 'Some futures keep', act: toMap },
      ] };
    screen = 'choice';
  }
}
function gainRelic() {
  const left = Object.keys(RELICS).filter((r) => !run.relics.includes(r));
  if (left.length) run.relics.push(left[Math.floor(run.rng() * left.length)]);
}

function toMap() { screen = 'map'; }
function afterCombat() {
  if (combat.over === 'lost') { screen = 'end'; sfx.lose(); return; }
  if (run.node.kind === 'boss') { screen = 'end'; sfx.win(); return; }
  rewardGold = run.node.kind === 'elite' ? 55 + Math.floor(run.rng() * 25) : 22 + Math.floor(run.rng() * 18);
  run.gold += rewardGold;
  if (run.node.kind === 'elite') gainRelic();
  rewardChoices = draftChoices(3);
  screen = 'reward'; sfx.coin();
}

// ---------- input ----------
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * R.W / r.width, y: (ev.clientY - r.top) * R.H / r.height };
}
function hit(x, y, cx, cy, w, h) { return Math.abs(x - cx) <= w / 2 && Math.abs(y - cy) <= h / 2; }

function computeHover() {
  hover = -1;
  if (showDeck) return;
  if (screen === 'combat' && combat && !combat.over) {
    R.handLayout(combat.hand.length).forEach((p, i) => { if (hit(mouse.x, mouse.y, p.x, p.y, 146, 208)) hover = i; });
  } else if (screen === 'reward') {
    rewardChoices.forEach((_, i) => { if (hit(mouse.x, mouse.y, R.W / 2 + (i - 1) * 300, 400, 210, 300)) hover = i; });
  } else if (screen === 'shop') {
    shopItems.forEach((_, i) => { if (hit(mouse.x, mouse.y, R.W / 2 + (i - 1) * 300, 392, 205, 295)) hover = i; });
    for (let i = 0; i < 3; i++) if (hit(mouse.x, mouse.y, R.W / 2 + (i - 1) * 300, 625, 280, 50)) hover = 3 + i;
  } else if (screen === 'choice' && choice) {
    choice.options.forEach((_, i) => { if (hit(mouse.x, mouse.y, R.W / 2, 330 + i * 76, 680, 60)) hover = i; });
  }
}

canvas.addEventListener('mousemove', (ev) => { mouse = toGame(ev); computeHover(); });
canvas.addEventListener('click', (ev) => {
  mouse = toGame(ev); computeHover();
  if (showDeck) { showDeck = false; return; }
  if (screen === 'title') { newRun(Number(params.get('seed')) || Math.floor(Math.random() * 1e9)); return; }
  if (screen === 'end') { screen = 'title'; return; }
  if (screen === 'map') {
    for (const node of reachable()) {
      const p = nodePos(node, run.map);
      if (Math.hypot(mouse.x - p.x, mouse.y - p.y) < 52) { sfx.play(); enterNode(node); return; }
    }
    return;
  }
  if (screen === 'combat' && combat) {
    if (combat.over) { afterCombat(); return; }
    // click an enemy to target it
    combat.enemies.forEach((e, i) => {
      const p = enemyPos(i, combat.enemies.length);
      if (!e.dead && hit(mouse.x, mouse.y, p.x, p.y, 190, 300)) combat.selected = i;
    });
    if (hit(mouse.x, mouse.y, 1186, 612, 156, 80)) { endTurn(run, combat); sfx.block(); return; }
    if (hover >= 0) {
      const before = combat.enemies.reduce((s, e) => s + e.hp, 0);
      if (playCard(run, combat, hover, combat.selected)) {
        sfx.play();
        if (combat.enemies.reduce((s, e) => s + e.hp, 0) < before) sfx.hit();
        const alive = combat.enemies.findIndex((e) => !e.dead);
        if (combat.enemies[combat.selected]?.dead && alive >= 0) combat.selected = alive;
      }
    }
    return;
  }
  if (screen === 'reward') {
    if (hover >= 0) { run.deck.push(rewardChoices[hover]); sfx.coin(); toMap(); }
    else if (hit(mouse.x, mouse.y, R.W / 2, 638, 260, 52)) toMap();
    return;
  }
  if (screen === 'shop') {
    if (hover >= 0 && hover < 3) {
      const item = shopItems[hover];
      if (!item.sold && run.gold >= item.price) { run.gold -= item.price; item.sold = true; run.deck.push(item.inst); sfx.coin(); }
    } else if (hover === 3 && run.gold >= 40) { run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 18); sfx.coin(); }
    else if (hover === 4 && run.gold >= 50 && run.deck.length > 5) {
      run.gold -= 50;
      const idx = run.deck.findIndex((c) => CARDS[c.id].rarity === 'starter');
      run.deck.splice(idx >= 0 ? idx : 0, 1); sfx.coin();
    } else if (hover === 5) toMap();
    return;
  }
  if (screen === 'choice' && choice && hover >= 0) { sfx.play(); choice.options[hover].act(); }
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'd' && run) { showDeck = !showDeck; return; }
  if (k === 'escape') { showDeck = false; return; }
  if (screen === 'title' && (k === 'enter' || k === ' ')) { newRun(Number(params.get('seed')) || 7); return; }
  if (screen === 'combat' && combat && !combat.over) {
    if (k === 'e' || k === ' ') { endTurn(run, combat); sfx.block(); }
    const n = Number(k);
    if (n >= 1 && n <= combat.hand.length && playCard(run, combat, n - 1, combat.selected)) sfx.play();
    if (k === 'tab') { ev.preventDefault(); const alive = combat.enemies.map((e, i) => i).filter((i) => !combat.enemies[i].dead);
      combat.selected = alive[(alive.indexOf(combat.selected) + 1) % alive.length]; }
  }
});

// ---------- screenshot staging (?shot=...) ----------
function stageShot(name) {
  newRun(20261213);
  run.hp = 58; run.gold = 137;
  run.deck.push({ id: 'knives', up: true }, { id: 'cannon', up: false }, { id: 'encore', up: false }, { id: 'roar', up: false });
  run.relics = ['lantern'];
  if (name === 'map') {
    run.floor = 2;
    const path = [run.map[0][0], run.map[1][1], run.map[2][1]];
    path.forEach((n) => { n.done = true; });
    run.node = path[2]; run.node.current = true;
    screen = 'map';
  } else if (name === 'reward') {
    run.floor = 3; rewardGold = 34;
    rewardChoices = [{ id: 'finale', up: false }, { id: 'spotlight', up: false }, { id: 'saws', up: false }];
    screen = 'reward'; hover = 0;
  } else if (name === 'boss') {
    run.floor = 8; run.hp = 41;
    combat = startCombat(run, ['automaton']);
    combat.hand = [{ id: 'anvil', up: false }, { id: 'net', up: true }, { id: 'encore', up: false }, { id: 'knives', up: true }, { id: 'ticket', up: false }];
    combat.enemies[0].hp = 96; combat.enemies[0].dazzle = 2; combat.enemies[0].rust = 3; combat.enemies[0].strength = 3; combat.enemies[0].turn = 4;
    combat.applause = 5; combat.block = 9; combat.turn = 6;
    combat.log = 'The Automaton raises its baton — the Final Act is coming!';
    screen = 'combat';
  } else { // combat cover
    run.floor = 4;
    combat = startCombat(run, ['lion', 'acrobat']);
    combat.hand = [{ id: 'knives', up: true }, { id: 'cannon', up: false }, { id: 'trapeze', up: false }, { id: 'encore', up: false }, { id: 'pie', up: false }];
    combat.enemies[0].hp = 33; combat.enemies[0].dazzle = 2;
    combat.enemies[1].hp = 21; combat.enemies[1].block = 8;
    combat.applause = 4; combat.block = 7; combat.turn = 3; combat.selected = 0;
    combat.log = 'Applause swells — your next act hits harder!';
    screen = 'combat'; hover = 1;
  }
}
if (params.get('shot')) stageShot(params.get('shot'));

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  if (combat) {
    combat.shake = Math.max(0, combat.shake - dt * 26);
    for (const f of combat.floaters) f.t += dt;
    combat.floaters = combat.floaters.filter((f) => f.t < 1.4);
    for (const e of combat.enemies) e.flash = Math.max(0, e.flash - dt * 3);
  }
  if (screen === 'title') R.drawTitle(g, t);
  else if (screen === 'map') R.drawMap(g, run, t, reachable());
  else if (screen === 'combat') R.drawCombat(g, run, combat, t, hover);
  else if (screen === 'reward') R.drawReward(g, run, rewardChoices, t, hover, rewardGold);
  else if (screen === 'shop') R.drawShop(g, run, shopItems, t, hover);
  else if (screen === 'choice') R.drawChoice(g, run, choice.title, choice.lines, choice.options, t, hover);
  else if (screen === 'end') R.drawEnd(g, run, run.hp > 0, t);
  if (showDeck && run) R.drawDeck(g, run, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
