// state.js — the run: keeper, deck, gold, relics and the branching map of
// the aviary tower. Pure data + helpers; battle.js and render.js read it.

import { CARDS, STARTER_DECK, REWARD_POOL, RELICS } from "./data.js";
import { makeRng } from "./rng.js";

export const FLOORS = 13; // rows 0..12, boss on the last row
export const NODE_INFO = {
  battle: { glyph: "⚔", label: "Battle" },
  elite:  { glyph: "♜", label: "Elite" },
  rest:   { glyph: "♨", label: "Rest Site" },
  shop:   { glyph: "⚖", label: "Shop" },
  event:  { glyph: "?", label: "Mystery" },
  boss:   { glyph: "♛", label: "The Chrono-Owl" },
};

let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up };
}
export function cardDef(card) { return CARDS[card.id]; }
export function cardValues(card) {
  const def = CARDS[card.id];
  return card.up ? { ...def.fx, ...def.up } : def.fx;
}
export function cardName(card) {
  return CARDS[card.id].name + (card.up ? "+" : "");
}
export function cardText(card) {
  return CARDS[card.id].text(cardValues(card));
}

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: "title",
    hp: 80,
    maxHp: 80,
    gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ["pocketOrrery"],
    map: generateMap(rng),
    nodeId: null,       // node the keeper stands on (null = tower door)
    floor: 0,
    battle: null,
    reward: null,
    shop: null,
    event: null,
    log: [],
    stats: { battles: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, startedAt: Date.now() },
    message: "",
  };
  return run;
}

// A branching tower: each row holds 2-4 rooms, edges only to the row above,
// every room reachable, one boss room crowning the top. Room kinds are dealt
// with pacing rules (no elite/shop/rest too early, a rest before the boss).
export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < FLOORS; r++) {
    const count = r === FLOORS - 1 ? 1 : r === 0 ? 3 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `n${r}-${i}`,
        row: r,
        col: count === 1 ? 0.5 : i / (count - 1),
        kind: "battle",
        next: [],
        visited: false,
      });
    }
    rows.push(row);
  }
  for (let r = 0; r < FLOORS - 1; r++) {
    const cur = rows[r];
    const above = rows[r + 1];
    for (const node of cur) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const up of above) {
      if (!cur.some((n) => n.next.includes(up.id))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
    for (const node of cur) node.next = [...new Set(node.next)];
  }
  const deal = (row, kinds) => {
    const nodes = rng.shuffle(rows[row]);
    kinds.forEach((kind, i) => { if (nodes[i]) nodes[i].kind = kind; });
  };
  deal(2, ["event"]);
  deal(3, ["shop", "elite"]);
  deal(4, ["rest", "event"]);
  deal(5, ["elite", "shop"]);
  deal(6, ["event", "rest"]);
  deal(7, ["elite", "event"]);
  deal(8, ["shop", "rest"]);
  deal(9, ["elite", "event"]);
  deal(10, ["rest", "shop"]);
  rows[FLOORS - 2].forEach((n) => { n.kind = "rest"; });
  rows[FLOORS - 1][0].kind = "boss";
  const byId = {};
  for (const row of rows) for (const node of row) byId[node.id] = node;
  return { rows, byId };
}

export function availableNodes(run) {
  if (!run.nodeId) return run.map.rows[0];
  return run.map.byId[run.nodeId].next.map((id) => run.map.byId[id]);
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainRelic(run, id) {
  if (hasRelic(run, id)) { run.gold += 40; return null; }
  run.relics.push(id);
  if (id === "brassHeart") { run.maxHp += 14; run.hp = Math.min(run.maxHp, run.hp + 14); }
  return RELICS[id];
}

export function randomRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !hasRelic(run, id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function rollRewardCards(run, count = 3, rareBoost = 0) {
  const out = [];
  const pool = REWARD_POOL.slice();
  while (out.length < count && pool.length) {
    const roll = run.rng.next() + rareBoost;
    const rarity = roll > 0.93 ? "rare" : roll > 0.62 ? "uncommon" : "common";
    const tier = pool.filter((id) => CARDS[id].rarity === rarity);
    const id = run.rng.pick(tier.length ? tier : pool);
    out.push(makeCard(id));
    pool.splice(pool.indexOf(id), 1);
  }
  return out;
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function addLog(run, line) {
  run.log.unshift(line);
  if (run.log.length > 6) run.log.length = 6;
}
