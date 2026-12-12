// battle.js — turn-based card combat: draw, energy, play, discard, enemy
// intents, statuses (Vulnerable / Weak / Strength / Rust / Thorns) and the
// win/lose checks. Rendering lives in render.js; this file only moves state.

import { ENEMIES, ENCOUNTERS } from "./data.js";
import { cardDef, cardValues, cardName, hasRelic, addLog } from "./state.js";
import { sfx } from "./sounds.js";

let floaterId = 1;

export function encounterFor(run, kind) {
  const row = run.floor;
  const tier = kind === "boss" ? "boss" : kind === "elite" ? "elite"
    : row <= 2 ? "early" : row <= 6 ? "mid" : "late";
  return run.rng.pick(ENCOUNTERS[tier]);
}

export function createBattle(run, kind) {
  const ids = encounterFor(run, kind);
  const dmgBonus = kind === "boss" ? 0 : Math.floor(run.floor / 5);
  const enemies = ids.map((id) => {
    const def = ENEMIES[id];
    const hpScale = kind === "boss" ? 1 : 1 + run.floor * 0.035;
    const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * hpScale);
    return {
      id, name: def.name, shape: def.shape, hue: def.hue,
      hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
      moves: def.moves, intent: null, lastKind: null, dmgBonus,
      elite: !!def.elite, boss: !!def.boss, dead: false,
    };
  });
  const battle = {
    kind,
    enemies,
    drawPile: run.rng.shuffle(run.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: 3,
    block: hasRelic(run, "ironFeather") ? 8 : 0,
    str: hasRelic(run, "rubyGear") ? 1 : 0,
    vuln: 0,
    weak: 0,
    thorns: hasRelic(run, "thornCage") ? 3 : 0,
    blockPerTurn: 0,
    energyPerTurn: 0,
    turn: 0,
    cardsPlayedThisCombat: 0,
    floaters: [],
    over: null,
  };
  if (hasRelic(run, "warChime")) enemies.forEach((e) => { e.vuln += 1; });
  run.battle = battle;
  for (const enemy of enemies) chooseIntent(run, enemy);
  startPlayerTurn(run, true);
  addLog(run, kind === "boss" ? "The Chrono-Owl winds its heart and turns to face you."
    : `A ${enemies.map((e) => e.name).join(" and ")} blocks the roost!`);
  return battle;
}

function addFloater(battle, target, text, cls) {
  battle.floaters.push({ id: floaterId++, target, text, cls, born: Date.now() });
  if (battle.floaters.length > 14) battle.floaters.splice(0, battle.floaters.length - 14);
}

export function chooseIntent(run, enemy) {
  if (enemy.dead) { enemy.intent = null; return; }
  let pool = enemy.moves;
  if (enemy.lastKind === "buff" || enemy.lastKind === "guard") {
    const hits = pool.filter((m) => m.kind === "hit" || m.kind === "hex");
    if (hits.length) pool = hits;
  }
  enemy.intent = run.rng.pick(pool);
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return "";
  if (m.kind === "hit") {
    const per = Math.max(0, Math.floor((m.dmg + enemy.dmgBonus + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
    return `⚔ ${per}${m.hits > 1 ? `×${m.hits}` : ""}`;
  }
  if (m.kind === "guard") return `⬢ ${m.block}`;
  if (m.kind === "buff") return `▲ +${m.str} Str`;
  if (m.kind === "hex") return `✦ ${m.weak ? `${m.weak} Weak` : ""}${m.weak && m.vuln ? " + " : ""}${m.vuln ? `${m.vuln} Vuln` : ""}`;
  return m.label;
}

function drawCards(run, count) {
  const battle = run.battle;
  for (let i = 0; i < count; i++) {
    if (battle.hand.length >= 10) return;
    if (!battle.drawPile.length) {
      if (!battle.discardPile.length) return;
      battle.drawPile = run.rng.shuffle(battle.discardPile);
      battle.discardPile = [];
      addLog(run, "Discard pile reshuffled into the deck.");
    }
    battle.hand.push(battle.drawPile.pop());
  }
  sfx.draw();
}

function startPlayerTurn(run, first = false) {
  const battle = run.battle;
  battle.turn += 1;
  if (!first) battle.block = 0;
  battle.energy = battle.maxEnergy + battle.energyPerTurn
    + (hasRelic(run, "moonDial") && battle.turn % 3 === 0 ? 1 : 0);
  if (battle.blockPerTurn) battle.block += battle.blockPerTurn;
  const draw = 5 + (first && hasRelic(run, "pocketOrrery") ? 2 : 0);
  drawCards(run, draw);
}

export function cardCost(run, card) {
  const battle = run.battle;
  if (battle && battle.cardsPlayedThisCombat === 0 && hasRelic(run, "spareSpring")) return 0;
  return cardDef(card).cost;
}

export function needsTarget(card) {
  const fx = cardValues(card);
  return (fx.dmg || fx.vuln || fx.poison) && !fx.aoe && cardDef(card).type !== "skill" || (!!fx.vuln && !fx.block && !fx.aoe);
}

function damageEnemy(run, enemy, raw, ignoreBlock = false) {
  const battle = run.battle;
  if (enemy.dead) return 0;
  let amount = raw;
  if (enemy.vuln > 0 && !ignoreBlock) amount = Math.floor(amount * 1.5);
  let dealt = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, amount);
    enemy.block -= absorbed;
    dealt = amount - absorbed;
  }
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  addFloater(battle, enemy, dealt > 0 ? `-${dealt}` : "Blocked", dealt >= 14 ? "big" : "dmg");
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.hp = 0;
    enemy.dead = true;
    enemy.intent = null;
    addFloater(battle, enemy, "✦ Down!", "kill");
    addLog(run, `${enemy.name} clatters to the floor in a heap of gears.`);
  }
  return dealt;
}

function damagePlayer(run, raw, source) {
  const battle = run.battle;
  let amount = raw;
  if (battle.vuln > 0) amount = Math.floor(amount * 1.5);
  let dealt = amount;
  if (battle.block > 0) {
    const absorbed = Math.min(battle.block, amount);
    battle.block -= absorbed;
    dealt = amount - absorbed;
  }
  run.hp -= dealt;
  addFloater(battle, "player", dealt > 0 ? `-${dealt}` : "Blocked", dealt >= 12 ? "big" : "hurt");
  if (dealt > 0) sfx.hurt(); else sfx.block();
  if (source && battle.thorns > 0 && !source.dead) {
    damageEnemy(run, source, battle.thorns, true);
  }
  if (run.hp <= 0) {
    run.hp = 0;
    battle.over = "lost";
  }
  return dealt;
}

function checkWin(run) {
  const battle = run.battle;
  if (battle.enemies.every((e) => e.dead)) battle.over = "won";
  return battle.over;
}

export function playCard(run, handIndex, targetIndex = null) {
  const battle = run.battle;
  if (!battle || battle.over) return { ok: false };
  const card = battle.hand[handIndex];
  if (!card) return { ok: false };
  const def = cardDef(card);
  const fx = cardValues(card);
  const cost = cardCost(run, card);
  if (cost > battle.energy) return { ok: false, reason: "Not enough Energy" };
  const living = battle.enemies.filter((e) => !e.dead);
  let target = targetIndex != null ? battle.enemies[targetIndex] : null;
  if (needsTarget(card) && (!target || target.dead)) {
    if (living.length === 1) target = living[0];
    else return { ok: false, reason: "Choose a target" };
  }

  battle.energy -= cost;
  battle.hand.splice(handIndex, 1);
  battle.cardsPlayedThisCombat += 1;
  run.stats.cardsPlayed += 1;
  sfx.play();
  addLog(run, `You play ${cardName(card)}.`);

  const targets = fx.aoe ? living : target ? [target] : [];
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits && !enemy.dead; h++) {
        const raw = Math.max(0, Math.floor((fx.dmg + battle.str) * (battle.weak > 0 ? 0.75 : 1)));
        damageEnemy(run, enemy, raw);
      }
      if (fx.dmg >= 13 || hits >= 4) sfx.bigHit(); else sfx.hit();
      if (fx.drawIfKill && enemy.dead) drawCards(run, fx.drawIfKill);
    }
  }
  if (fx.poison) for (const enemy of targets) { enemy.poison += fx.poison; addFloater(battle, enemy, `Rust ${fx.poison}`, "status"); }
  if (fx.vuln) for (const enemy of targets.length ? targets : living) { enemy.vuln += fx.vuln; addFloater(battle, enemy, `Vuln ${fx.vuln}`, "status"); }
  if (fx.weak) for (const enemy of living) { enemy.weak += fx.weak; addFloater(battle, enemy, `Weak ${fx.weak}`, "status"); }
  if (fx.block) { battle.block += fx.block; addFloater(battle, "player", `+${fx.block} ⬢`, "block"); sfx.block(); }
  if (fx.thorns) battle.thorns += fx.thorns;
  if (fx.str) { battle.str += fx.str; addFloater(battle, "player", `+${fx.str} Str`, "buff"); }
  if (fx.blockPerTurn) battle.blockPerTurn += fx.blockPerTurn;
  if (fx.energyPerTurn) battle.energyPerTurn += fx.energyPerTurn;
  if (fx.energy) { battle.energy += fx.energy; addFloater(battle, "player", `+${fx.energy} ⚡`, "buff"); }
  if (fx.heal) { run.hp = Math.min(run.maxHp, run.hp + fx.heal); addFloater(battle, "player", `+${fx.heal} HP`, "heal"); sfx.heal(); }
  if (fx.selfDmg) { run.hp = Math.max(1, run.hp - fx.selfDmg); addFloater(battle, "player", `-${fx.selfDmg}`, "hurt"); }
  if (fx.draw) drawCards(run, fx.draw);

  if (def.type === "power" || fx.exhaust) battle.exhaustPile.push(card);
  else battle.discardPile.push(card);
  checkWin(run);
  return { ok: true };
}

export function endPlayerTurn(run) {
  const battle = run.battle;
  if (!battle || battle.over) return battle?.over;
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  sfx.turn();

  for (const enemy of battle.enemies) {
    if (enemy.dead || battle.over) continue;
    if (enemy.poison > 0) {
      damageEnemy(run, enemy, enemy.poison, true);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.dead) continue;
    }
    enemy.block = 0;
    const move = enemy.intent;
    enemy.lastKind = move?.kind;
    if (!move) continue;
    addLog(run, `${enemy.name} uses ${move.label}.`);
    if (move.kind === "hit") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && !battle.over; h++) {
        const raw = Math.max(0, Math.floor((move.dmg + enemy.dmgBonus + enemy.str) * (enemy.weak > 0 ? 0.75 : 1)));
        damagePlayer(run, raw, enemy);
      }
    } else if (move.kind === "guard") {
      enemy.block += move.block;
      addFloater(battle, enemy, `+${move.block} ⬢`, "block");
    } else if (move.kind === "buff") {
      enemy.str += move.str;
      addFloater(battle, enemy, `+${move.str} Str`, "buff");
    } else if (move.kind === "hex") {
      if (move.weak) { battle.weak += move.weak; addFloater(battle, "player", `Weak ${move.weak}`, "status"); }
      if (move.vuln) { battle.vuln += move.vuln; addFloater(battle, "player", `Vuln ${move.vuln}`, "status"); }
    }
    chooseIntent(run, enemy);
  }

  // Statuses tick down at the end of the round.
  for (const enemy of battle.enemies) {
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    enemy.weak = Math.max(0, enemy.weak - 1);
  }
  battle.vuln = Math.max(0, battle.vuln - 1);
  battle.weak = Math.max(0, battle.weak - 1);

  if (!battle.over) {
    checkWin(run);
    if (!battle.over) startPlayerTurn(run);
  }
  return battle.over;
}

export function battleRewards(run) {
  const battle = run.battle;
  let gold = battle.kind === "boss" ? 120
    : battle.kind === "elite" ? run.rng.int(42, 58)
    : run.rng.int(16, 30) + run.floor;
  if (hasRelic(run, "gildedBeak")) gold += 12;
  return { gold };
}
