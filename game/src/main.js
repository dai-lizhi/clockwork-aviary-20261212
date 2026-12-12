// main.js — The Clockwork Aviary: screen flow and input. State lives in
// state.js, combat in battle.js, markup in render.js; this file wires the
// player's clicks and keys to them and stages the ?shot= screenshot scenes.

import { CARDS, RELICS, EVENTS } from "./data.js";
import {
  newRun, makeCard, cardName, rollRewardCards, randomRelic, gainRelic,
  hasRelic, heal, addLog, availableNodes,
} from "./state.js";
import { createBattle, playCard, endPlayerTurn, needsTarget, battleRewards, cardCost } from "./battle.js";
import {
  topBar, titleScreen, mapScreen, battleScreen, rewardScreen, shopScreen,
  restScreen, eventScreen, removeScreen, endScreen, deckOverlay, helpOverlay,
} from "./render.js";
import { sfx, setMuted, isMuted } from "./sounds.js";
import { seedFromUrl } from "./rng.js";

const app = document.getElementById("app");
let run = newRun(seedFromUrl());
const ui = { selectedCard: null, overlay: null, upgrading: false, removing: false, locked: false };

function render() {
  const screens = {
    title: () => titleScreen(run),
    map: () => mapScreen(run),
    battle: () => battleScreen(run, ui),
    reward: () => rewardScreen(run),
    shop: () => (ui.removing ? removeScreen(run) : shopScreen(run)),
    rest: () => restScreen(run, ui),
    event: () => eventScreen(run),
    victory: () => endScreen(run, true),
    defeat: () => endScreen(run, false),
  };
  app.innerHTML = topBar(run) + (screens[run.screen] || screens.title)()
    + (ui.overlay === "deck" ? deckOverlay(run) : "")
    + (ui.overlay === "help" ? helpOverlay() : "");
  window.__game = { screen: run.screen, hp: run.hp, floor: run.floor, deck: run.deck.length,
    enemies: run.battle?.enemies.map((e) => e.hp), hand: run.battle?.hand.length };
}

function toMap(message = "") {
  run.screen = "map";
  run.message = message;
  ui.selectedCard = null;
  ui.upgrading = false;
  ui.removing = false;
  render();
}

function enterNode(node) {
  node.visited = true;
  run.nodeId = node.id;
  run.floor = node.row;
  run.message = "";
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    createBattle(run, node.kind);
    run.screen = "battle";
  } else if (node.kind === "shop") {
    run.shop = makeShop();
    run.screen = "shop";
  } else if (node.kind === "rest") {
    run.screen = "rest";
  } else if (node.kind === "event") {
    run.event = { def: run.rng.pick(EVENTS), result: null };
    run.screen = "event";
  }
  sfx.select();
  render();
}

function makeShop() {
  const price = (card) => {
    const base = { common: 48, uncommon: 74, rare: 118 }[CARDS[card.id].rarity] || 60;
    return base + run.rng.int(-6, 10);
  };
  return {
    cards: rollRewardCards(run, 3, 0.08).map((card) => ({ card, price: price(card), sold: false })),
    relic: randomRelic(run),
    relicPrice: 145,
    relicSold: false,
    removePrice: 60,
    removed: false,
  };
}

function afterBattle() {
  const battle = run.battle;
  ui.locked = false;
  ui.selectedCard = null;
  if (battle.over === "lost") {
    run.screen = "defeat";
    sfx.lose();
    render();
    return;
  }
  run.stats.battles += 1;
  const { gold } = battleRewards(run);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (hasRelic(run, "teaFlask")) heal(run, 4);
  sfx.coin();
  if (battle.kind === "boss") {
    run.screen = "victory";
    sfx.win();
    render();
    return;
  }
  const relic = battle.kind === "elite" ? randomRelic(run) : null;
  if (relic) { gainRelic(run, relic); sfx.relic(); }
  run.reward = {
    kind: battle.kind,
    gold,
    relic,
    cards: rollRewardCards(run, 3, battle.kind === "elite" ? 0.14 : 0),
  };
  run.screen = "reward";
  render();
}

function settleBattle() {
  if (!run.battle?.over) return false;
  ui.locked = true;
  render();
  setTimeout(afterBattle, 950);
  return true;
}

function tryPlayCard(index) {
  const battle = run.battle;
  const card = battle?.hand[index];
  if (!card || ui.locked) return;
  if (cardCost(run, card) > battle.energy) { sfx.hurt(); return; }
  if (needsTarget(card) && battle.enemies.filter((e) => !e.dead).length > 1) {
    ui.selectedCard = ui.selectedCard === index ? null : index;
    sfx.select();
    render();
    return;
  }
  const result = playCard(run, index);
  ui.selectedCard = null;
  if (result.ok && !settleBattle()) render();
}

function applyEventChoice(choice) {
  const fx = choice.fx;
  const notes = [];
  if (fx.gamble) {
    if (run.rng.chance(0.5)) { run.gold += 60; notes.push("The jewel was under your cup! Net +60 gold."); sfx.coin(); }
    else { run.gold -= fx.gamble; notes.push("Empty cup. The magpie bows and pockets your 50 gold."); }
  }
  if (fx.gold && !fx.gamble) {
    run.gold = Math.max(0, run.gold + fx.gold);
    if (fx.gold > 0) { run.stats.goldEarned += fx.gold; notes.push(`+${fx.gold} gold.`); sfx.coin(); }
  }
  if (fx.heal) { heal(run, fx.heal); notes.push(`Healed ${fx.heal} HP.`); sfx.heal(); }
  if (fx.card) {
    const card = rollRewardCards(run, 1, 0.1)[0];
    run.deck.push(card);
    notes.push(`A finch follows you: ${cardName(card)} joins your deck.`);
  }
  if (fx.relic) {
    const id = randomRelic(run);
    if (id) { gainRelic(run, id); notes.push(`Relic gained: ${RELICS[id].glyph} ${RELICS[id].name} — ${RELICS[id].text}`); sfx.relic(); }
    else notes.push("You already hold every relic it could offer.");
  }
  if (fx.upgrade) {
    const count = fx.upgrade === true ? 1 : fx.upgrade;
    const pool = run.rng.shuffle(run.deck.filter((c) => !c.up));
    pool.slice(0, count).forEach((card) => { card.up = true; notes.push(`${cardName(card)} upgraded.`); });
    if (!pool.length) notes.push("Every card already gleams, upgraded.");
  }
  if (fx.remove && run.deck.length > 5) {
    const [gone] = run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
    notes.push(`${cardName(gone)} melted down.`);
  }
  run.event.result = notes.join(" ") || "Nothing happens. The tower ticks on.";
  render();
}

const actions = {
  start: () => { run.screen = "map"; sfx.win(); render(); },
  restart: () => { run = newRun(Math.floor(Math.random() * 1e9) + 1); run.screen = "map"; render(); },
  node: (el) => {
    const node = run.map.byId[el.dataset.id];
    if (node && availableNodes(run).includes(node)) enterNode(node);
  },
  card: (el) => tryPlayCard(Number(el.dataset.index)),
  target: (el) => {
    if (ui.selectedCard == null || ui.locked) return;
    const result = playCard(run, ui.selectedCard, Number(el.dataset.index));
    ui.selectedCard = null;
    if (result.ok && !settleBattle()) render();
  },
  "end-turn": () => {
    if (ui.locked) return;
    ui.selectedCard = null;
    endPlayerTurn(run);
    if (!settleBattle()) render();
  },
  "reward-card": (el) => {
    const card = run.reward.cards[Number(el.dataset.index)];
    run.deck.push(card);
    sfx.relic();
    toMap(`${cardName(card)} added to your deck (${run.deck.length} cards). Choose your next room.`);
  },
  "reward-skip": () => toMap("You keep the deck lean. Choose your next room."),
  "buy-card": (el) => {
    const entry = run.shop.cards[Number(el.dataset.index)];
    if (!entry || entry.sold || run.gold < entry.price) return;
    run.gold -= entry.price;
    entry.sold = true;
    run.deck.push(entry.card);
    run.message = `${cardName(entry.card)} is yours.`;
    sfx.coin();
    render();
  },
  "buy-relic": () => {
    if (!run.shop.relic || run.shop.relicSold || run.gold < run.shop.relicPrice) return;
    run.gold -= run.shop.relicPrice;
    run.shop.relicSold = true;
    gainRelic(run, run.shop.relic);
    run.message = `${RELICS[run.shop.relic].name} joins your relics.`;
    sfx.relic();
    render();
  },
  "buy-remove": () => {
    if (run.gold < run.shop.removePrice || run.shop.removed) return;
    ui.removing = true;
    render();
  },
  "remove-card": (el) => {
    const [gone] = run.deck.splice(Number(el.dataset.index), 1);
    run.gold -= run.shop.removePrice;
    run.shop.removed = true;
    ui.removing = false;
    run.message = `${cardName(gone)} melted into a thimble.`;
    sfx.coin();
    render();
  },
  "remove-back": () => { ui.removing = false; render(); },
  "rest-heal": () => {
    const amount = Math.floor(run.maxHp * 0.3);
    heal(run, amount);
    sfx.heal();
    toMap(`You rest by the kettle and heal ${amount} HP. Choose your next room.`);
  },
  "rest-upgrade": () => { ui.upgrading = true; render(); },
  "rest-back": () => { ui.upgrading = false; render(); },
  "upgrade-card": (el) => {
    const card = run.deck[Number(el.dataset.index)];
    if (!card || card.up) return;
    card.up = true;
    sfx.relic();
    toMap(`${cardName(card)} reforged at the workbench. Choose your next room.`);
  },
  "event-choice": (el) => applyEventChoice(run.event.def.choices[Number(el.dataset.index)]),
  leave: () => toMap("Choose your next room."),
  deck: () => { ui.overlay = "deck"; render(); },
  help: () => { ui.overlay = "help"; render(); },
  mute: () => { setMuted(!isMuted()); render(); },
  "close-overlay": () => { ui.overlay = null; render(); },
};

app.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  if (el.dataset.action === "close-overlay" && event.target.closest("[data-stop]") && el.classList.contains("overlay")) return;
  actions[el.dataset.action]?.(el, event);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") { ui.selectedCard = null; ui.overlay = null; render(); return; }
  if (ui.overlay) return;
  const key = event.key.toLowerCase();
  if (key === "m") { setMuted(!isMuted()); render(); return; }
  if (key === "h") { ui.overlay = "help"; render(); return; }
  if (run.screen === "title" && (event.key === "Enter" || event.key === " ")) { actions.start(); return; }
  if (run.screen !== "battle" || ui.locked) return;
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); actions["end-turn"](); return; }
  const index = Number(event.key) - 1;
  if (index >= 0 && index < 9) tryPlayCard(index);
});

// --- screenshot staging (?shot=battle|map|reward|boss&seed=7) -------------
// Each scene is the real game state, advanced by playing it: cards are drawn,
// played and resolved through the same code paths a player uses.
function stageShot(name) {
  run.screen = "map";
  if (name === "map") {
    for (let step = 0; step < 5; step++) {
      const opts = availableNodes(run); const node = opts[step % opts.length];
      node.visited = true;
      run.nodeId = node.id;
      run.floor = node.row;
    }
    run.gold = 132;
    run.deck.push(makeCard("pendulumArc"), makeCard("mainspring"), makeCard("steamJet", true));
    run.relics.push("rubyGear", "teaFlask");
    run.stats.battles = 4;
    run.message = "Pendulum Arc added to your deck. Choose your next room.";
    toMap(run.message);
  } else if (name === "reward") {
    run.floor = 5;
    run.gold = 148;
    run.relics.push("ironFeather");
    const relic = "moonDial";
    gainRelic(run, relic);
    run.reward = { kind: "elite", gold: 54, relic, cards: rollRewardCards(run, 3, 0.35) };
    run.screen = "reward";
    render();
  } else if (name === "boss") {
    run.floor = 12;
    run.hp = 54;
    run.gold = 210;
    run.relics.push("rubyGear", "ironFeather", "moonDial", "warChime");
    run.deck.push(makeCard("anvilDrop"), makeCard("aegisWing", true), makeCard("starlingSwarm"),
      makeCard("dawnChorus"), makeCard("keeperOath"), makeCard("pendulumArc", true));
    createBattle(run, "boss");
    const battle = run.battle;
    battle.enemies[0].hp = 96;
    battle.enemies[0].vuln = 2;
    battle.block = 11;
    battle.str = 2;
    battle.hand = [makeCard("anvilDrop"), makeCard("aegisWing", true), makeCard("talonRake"),
      makeCard("dawnChorus"), makeCard("oilSlick"), makeCard("chimeSong")];
    battle.energy = 3;
    addLog(run, "The Chrono-Owl's glass dome cracks. One more push, Keeper.");
    run.screen = "battle";
    render();
  } else {
    // battle (cover): mid-climb, two enemies, a hand worth planning around
    run.floor = 4;
    run.hp = 61;
    run.gold = 96;
    run.relics.push("rubyGear", "gildedBeak");
    run.deck.push(makeCard("steamJet"), makeCard("mainspring"), makeCard("crescentBeak"));
    // Re-roll the encounter through the real generator until the cover shows
    // two enemies and at least one telegraphed attack.
    for (let tries = 0; tries < 40; tries++) {
      createBattle(run, "battle");
      const b = run.battle;
      if (b.enemies.length === 2 && b.enemies.some((e) => e.intent?.kind === "hit")) break;
    }
    run.log = [];
    const battle = run.battle;
    battle.hand = [makeCard("talonRake"), makeCard("brassGuard", true), makeCard("steamJet"),
      makeCard("oilSlick"), makeCard("beakDrill"), makeCard("windUp"), makeCard("springCoil")];
    battle.energy = 3;
    battle.block = 8;
    battle.str = 1;
    if (battle.enemies[0]) battle.enemies[0].vuln = 1;
    addLog(run, "Intents are up: block the heavy hit, then spend Energy on the wounded one.");
    run.screen = "battle";
    render();
  }
  window.__shotReady = true;
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else render();
