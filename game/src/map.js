// map.js — the circus route poster: a branching graph of rooms across
// 8 stops, ending at the Grand Finale tent where the Automaton waits.
export const NODE_INFO = {
  fight: { label: 'Show Tent', icon: 'tent', color: '#c8433c' },
  elite: { label: 'Strongman Ring', icon: 'skull', color: '#7a2e8f' },
  event: { label: 'Fortune Teller', icon: 'crystal', color: '#3fa7a0' },
  shop:  { label: 'Popcorn Stand', icon: 'coin', color: '#e0a526' },
  rest:  { label: 'Rest Wagon', icon: 'moon', color: '#4a7fb5' },
  boss:  { label: 'GRAND FINALE', icon: 'crown', color: '#e0a526' },
};

// columns 0..7 of route stops, then the boss. Each node links forward.
export function generateMap(rng) {
  const cols = [];
  const rowsPerCol = [1, 3, 3, 4, 3, 4, 3, 2];
  for (let c = 0; c < rowsPerCol.length; c++) {
    const col = [];
    for (let r = 0; r < rowsPerCol[c]; r++) {
      let kind = 'fight';
      if (c === 0) kind = 'fight';
      else if (c === 7) kind = r === 0 ? 'rest' : 'shop';
      else {
        const roll = rng();
        kind = roll < 0.52 ? 'fight' : roll < 0.66 ? 'event' : roll < 0.78 ? 'elite' : roll < 0.89 ? 'shop' : 'rest';
      }
      col.push({ col: c, row: r, kind, next: [], done: false, current: false });
    }
    cols.push(col);
  }
  const boss = { col: 8, row: 0, kind: 'boss', next: [], done: false, current: false };
  cols.push([boss]);
  for (let c = 0; c < cols.length - 1; c++) {
    const here = cols[c], there = cols[c + 1];
    for (const node of here) {
      const targets = new Set();
      const mid = Math.round((node.row / Math.max(1, here.length - 1 || 1)) * (there.length - 1));
      targets.add(Math.min(there.length - 1, Math.max(0, mid)));
      if (rng() < 0.55) targets.add(Math.min(there.length - 1, Math.max(0, mid + (rng() < 0.5 ? -1 : 1))));
      node.next = [...targets].sort();
    }
    // every node in the next column must be reachable from somewhere
    for (let r = 0; r < there.length; r++) {
      if (!here.some((n) => n.next.includes(r))) {
        const from = here[Math.floor(rng() * here.length)];
        from.next = [...new Set([...from.next, r])].sort();
      }
    }
  }
  return cols;
}

// Screen position of a node on the 1280x720 poster.
export function nodePos(node, cols) {
  const x = 120 + node.col * 128;
  const rows = cols[node.col].length;
  const spread = 322;
  const y = rows === 1 ? 368 : 368 - spread / 2 + (node.row / (rows - 1)) * spread;
  return { x, y };
}
