// enemies.js — the rogue clockwork troupe: stats, sprite kind and the intent
// pattern each performer cycles through (attack / defend / buff / debuff).
// Intents are shown above the enemy before it acts, so the player can plan.
export const ENEMIES = {
  acrobat: { name: 'Wind-Up Acrobat', kind: 'acrobat', hp: 34, pattern: [
    { type: 'attack', n: 7, label: 'Backflip Kick' }, { type: 'attack', n: 5, hits: 2, label: 'Double Somersault' },
    { type: 'defend', n: 8, label: 'Rewinds Springs' }, { type: 'attack', n: 10, label: 'Death Drop' } ] },
  lion: { name: 'Brass Lion', kind: 'lion', hp: 48, pattern: [
    { type: 'attack', n: 11, label: 'Gear Bite' }, { type: 'buff', n: 2, label: 'Steam Roar (+2 STR)' },
    { type: 'attack', n: 8, label: 'Paw Swipe' }, { type: 'attack', n: 14, label: 'Pounce!' } ] },
  clown: { name: 'Tin Clown', kind: 'clown', hp: 40, pattern: [
    { type: 'debuff', n: 2, label: 'Squirting Flower (Tangle)' }, { type: 'attack', n: 8, label: 'Mallet Bonk' },
    { type: 'attack', n: 6, hits: 2, label: 'Juggle Clubs' }, { type: 'defend', n: 10, label: 'Hides in Barrel' } ] },
  strongman: { name: 'Iron Strongman', kind: 'strongman', hp: 62, pattern: [
    { type: 'buff', n: 3, label: 'Flexes Pistons (+3 STR)' }, { type: 'attack', n: 13, label: 'Barbell Slam' },
    { type: 'attack', n: 9, label: 'Chain Snap' }, { type: 'attack', n: 17, label: 'Cannon Lift' } ] },
  calliope: { name: 'Calliope Golem', kind: 'calliope', hp: 56, pattern: [
    { type: 'attack', n: 6, hits: 3, label: 'Steam Chords' }, { type: 'defend', n: 12, label: 'Closes the Pipes' },
    { type: 'debuff', n: 2, label: 'Dissonance (Tangle)' }, { type: 'attack', n: 15, label: 'Final Chord' } ] },
  juggler: { name: 'Clockwork Juggler', kind: 'juggler', hp: 38, pattern: [
    { type: 'attack', n: 4, hits: 3, label: 'Knife Cascade' }, { type: 'attack', n: 9, label: 'Pin Drop' },
    { type: 'buff', n: 2, label: 'Faster Gears (+2 STR)' }, { type: 'attack', n: 5, hits: 2, label: 'Torch Toss' } ] },
  automaton: { name: 'THE GRAND AUTOMATON', kind: 'automaton', hp: 150, boss: true, pattern: [
    { type: 'attack', n: 14, label: 'Conducts the Finale' }, { type: 'buff', n: 3, label: 'Winds the Main Spring (+3 STR)' },
    { type: 'attack', n: 8, hits: 2, label: 'Marionette Strings' }, { type: 'defend', n: 18, label: 'Iron Curtain' },
    { type: 'attack', n: 22, label: 'THE FINAL ACT' }, { type: 'debuff', n: 3, label: 'Hypnotic Metronome (Tangle)' } ] },
};

export const ELITE = 'strongman';
export const BOSS = 'automaton';

// Encounter tables by depth: early rooms are gentle, late rooms pair up.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return [BOSS];
  if (kind === 'elite') return [ELITE, 'clown'];
  const pool = floor <= 2 ? [['acrobat'], ['clown'], ['juggler']]
    : floor <= 5 ? [['lion'], ['acrobat', 'juggler'], ['clown', 'acrobat'], ['calliope']]
    : [['lion', 'juggler'], ['calliope', 'clown'], ['strongman'], ['lion', 'acrobat']];
  return pool[Math.floor(rng() * pool.length)];
}

export function spawnEnemy(id, floor) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + Math.max(0, floor - 3) * 0.07;
  const hp = Math.round(def.hp * scale);
  return { id, name: def.name, kind: def.kind, boss: !!def.boss, hp, maxHp: hp,
    block: 0, strength: 0, dazzle: 0, tangle: 0, rust: 0, turn: 0, flash: 0, dead: false };
}
export function intentOf(enemy) {
  const p = ENEMIES[enemy.id].pattern;
  return p[enemy.turn % p.length];
}
