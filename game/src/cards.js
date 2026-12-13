// cards.js — the act catalogue: every card the ringmaster can draft, its cost,
// rarity, art glyph and effect numbers. Effects are resolved in combat.js.
export const RARITY_COLOR = { starter: '#8a7a5c', common: '#c8b280', uncommon: '#3fa7a0', rare: '#e0a526' };

// kind: attack | skill | power.  target: enemy | all | self.
// fx keys: dmg, hits, block, draw, energy, applause (next attacks +N each),
// dazzle (enemy takes +50% damage), tangle (enemy deals 25% less),
// rust (damage at turn start, decays), heal, gold, exhaustSelf, strength.
export const CARDS = {
  whip:      { name: 'Whip Crack',      cost: 1, kind: 'attack', target: 'enemy', rarity: 'starter', art: 'whip',     text: 'Deal 6 damage.', fx: { dmg: 6 } },
  curtain:   { name: 'Curtain Guard',   cost: 1, kind: 'skill',  target: 'self',  rarity: 'starter', art: 'curtain',  text: 'Gain 5 Block.', fx: { block: 5 } },
  bow:       { name: 'Take a Bow',      cost: 0, kind: 'skill',  target: 'self',  rarity: 'starter', art: 'star',     text: 'Gain 2 Applause.', fx: { applause: 2 } },
  knives:    { name: 'Juggling Knives', cost: 1, kind: 'attack', target: 'enemy', rarity: 'common',  art: 'knife',    text: 'Deal 4 damage 3 times.', fx: { dmg: 4, hits: 3 } },
  cannon:    { name: 'Human Cannonball',cost: 2, kind: 'attack', target: 'enemy', rarity: 'common',  art: 'cannon',   text: 'Deal 16 damage.', fx: { dmg: 16 } },
  trapeze:   { name: 'Trapeze Dodge',   cost: 1, kind: 'skill',  target: 'self',  rarity: 'common',  art: 'trapeze',  text: 'Gain 7 Block. Draw 1 card.', fx: { block: 7, draw: 1 } },
  pie:       { name: 'Custard Pie',     cost: 1, kind: 'attack', target: 'enemy', rarity: 'common',  art: 'pie',      text: 'Deal 5 damage. Apply 2 Dazzle.', fx: { dmg: 5, dazzle: 2 } },
  stilts:    { name: 'Stilt Walk',      cost: 1, kind: 'skill',  target: 'self',  rarity: 'common',  art: 'stilts',   text: 'Gain 9 Block.', fx: { block: 9 } },
  popcorn:   { name: 'Popcorn Break',   cost: 0, kind: 'skill',  target: 'self',  rarity: 'common',  art: 'popcorn',  text: 'Gain 1 Spotlight. Exhaust.', fx: { energy: 1, exhaustSelf: true } },
  roar:      { name: 'Lion Tamer',      cost: 1, kind: 'attack', target: 'all',   rarity: 'uncommon',art: 'lion',     text: 'Deal 7 damage to ALL enemies.', fx: { dmg: 7 } },
  encore:    { name: 'Encore!',         cost: 1, kind: 'skill',  target: 'self',  rarity: 'uncommon',art: 'note',     text: 'Draw 2 cards. Gain 3 Applause.', fx: { draw: 2, applause: 3 } },
  tightrope: { name: 'Tightrope',       cost: 1, kind: 'skill',  target: 'self',  rarity: 'uncommon',art: 'rope',     text: 'Gain 6 Block. Gain 1 Spotlight next turn.', fx: { block: 6, energyNext: 1 } },
  confetti:  { name: 'Confetti Cannon', cost: 1, kind: 'attack', target: 'all',   rarity: 'uncommon',art: 'confetti', text: 'Deal 4 damage to ALL. Apply 1 Dazzle to ALL.', fx: { dmg: 4, dazzle: 1 } },
  net:       { name: 'Safety Net',      cost: 2, kind: 'skill',  target: 'self',  rarity: 'uncommon',art: 'net',      text: 'Gain 14 Block.', fx: { block: 14 } },
  grease:    { name: 'Greasepaint',     cost: 1, kind: 'skill',  target: 'enemy', rarity: 'uncommon',art: 'mask',     text: 'Apply 3 Rust and 2 Tangle.', fx: { rust: 3, tangle: 2 } },
  spotlight: { name: 'Follow Spot',     cost: 1, kind: 'power',  target: 'self',  rarity: 'uncommon',art: 'spot',     text: 'Power: gain 2 Applause each turn.', fx: { powerApplause: 2 } },
  anvil:     { name: 'Dropped Anvil',   cost: 3, kind: 'attack', target: 'enemy', rarity: 'rare',    art: 'anvil',    text: 'Deal 30 damage. Exhaust.', fx: { dmg: 30, exhaustSelf: true } },
  finale:    { name: 'Grand Finale',    cost: 2, kind: 'attack', target: 'all',   rarity: 'rare',    art: 'firework', text: 'Deal 13 damage to ALL enemies.', fx: { dmg: 13 } },
  ringmaster:{ name: "Ringmaster's Call",cost: 2, kind: 'power', target: 'self',  rarity: 'rare',    art: 'hat',      text: 'Power: your attacks deal +2 damage.', fx: { strength: 2 } },
  vanishing: { name: 'Vanishing Act',   cost: 0, kind: 'skill',  target: 'self',  rarity: 'rare',    art: 'wand',     text: 'Gain 10 Block. Draw 1 card. Exhaust.', fx: { block: 10, draw: 1, exhaustSelf: true } },
  ticket:    { name: 'Golden Ticket',   cost: 0, kind: 'skill',  target: 'self',  rarity: 'rare',    art: 'ticket',   text: 'Gain 2 Spotlight. Draw 2. Exhaust.', fx: { energy: 2, draw: 2, exhaustSelf: true } },
  saws:      { name: 'Sawing in Half',  cost: 2, kind: 'attack', target: 'enemy', rarity: 'rare',    art: 'saw',      text: 'Deal 9 damage twice. Apply 2 Rust.', fx: { dmg: 9, hits: 2, rust: 2 } },
  balloon:   { name: 'Balloon Animals', cost: 1, kind: 'skill',  target: 'self',  rarity: 'common',  art: 'balloon',  text: 'Heal 4 HP. Gain 4 Block.', fx: { heal: 4, block: 4 } },
  drumroll:  { name: 'Drumroll',        cost: 1, kind: 'skill',  target: 'self',  rarity: 'common',  art: 'drum',     text: 'Gain 5 Applause.', fx: { applause: 5 } },
};

export const STARTER_DECK = ['whip', 'whip', 'whip', 'whip', 'curtain', 'curtain', 'curtain', 'curtain', 'bow', 'drumroll'];
export const DRAFT_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// A drafted card instance: { id, up } — upgraded copies hit harder (see combat.js).
export function cardDef(inst) { return CARDS[inst.id]; }
export function cardName(inst) { return CARDS[inst.id].name + (inst.up ? '+' : ''); }
export function cardText(inst) {
  const c = CARDS[inst.id];
  if (!inst.up) return c.text;
  return c.text.replace(/\d+/g, (n) => String(Math.round(Number(n) * 1.5)));
}
export function scaledFx(inst) {
  const fx = { ...CARDS[inst.id].fx };
  if (inst.up) for (const k of ['dmg', 'block', 'applause', 'rust', 'heal']) if (fx[k]) fx[k] = Math.round(fx[k] * 1.5);
  return fx;
}
