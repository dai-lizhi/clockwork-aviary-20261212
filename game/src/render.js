// render.js — every screen as HTML: title, branching map, battle (hand,
// energy, deck piles, enemy intents), rewards, shop, rest, events, endings.
// main.js owns state changes; this file only describes what is on screen.

import { CARDS, RELICS } from "./data.js";
import { cardDef, cardName, cardText, availableNodes, NODE_INFO, FLOORS } from "./state.js";
import { cardCost, intentText, needsTarget } from "./battle.js";
import { keeperSvg, enemySvg, towerSvg } from "./art.js";
import { isMuted } from "./sounds.js";

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function hpBar(hp, maxHp, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${hp} / ${maxHp}</span></div>`;
}

export function topBar(run) {
  const relics = run.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join("");
  return `<header class="topbar">
    <div class="brand">⚙ The Clockwork Aviary</div>
    <div class="stat hp-stat"><span class="stat-label">♥ Keeper</span>${hpBar(run.hp, run.maxHp, "small")}</div>
    <div class="stat" title="Gold">◉ <b>${run.gold}</b> gold</div>
    <div class="stat" title="Floor">Floor <b>${Math.min(run.floor + 1, FLOORS)} / ${FLOORS}</b></div>
    <button class="stat btn" data-action="deck" title="View your deck">🂠 Deck <b>${run.deck.length}</b></button>
    <div class="relics" title="Relics">${relics}</div>
    <button class="stat btn" data-action="help" title="How to play (H)">? Help</button>
    <button class="stat btn" data-action="mute" title="Mute (M)">${isMuted() ? "🔇" : "🔊"}</button>
  </header>`;
}

export function cardHtml(card, opts = {}) {
  const def = cardDef(card);
  const cost = opts.cost != null ? opts.cost : def.cost;
  const classes = ["card", `rarity-${def.rarity}`, `type-${def.type}`,
    opts.selected ? "selected" : "", opts.disabled ? "disabled" : "", opts.small ? "small" : ""].join(" ");
  const style = `--hue:${def.hue};${opts.style || ""}`;
  const attrs = opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : "";
  const tag = opts.action ? "button" : "div";
  return `<${tag} class="${classes}" style="${style}" ${attrs} ${opts.disabled ? "disabled" : ""}>
    <span class="card-cost" title="Energy cost">${cost}</span>
    <span class="card-name">${esc(cardName(card))}</span>
    <span class="card-art"><span class="card-glyph">${def.glyph}</span></span>
    <span class="card-type">${def.type} · ${def.rarity}</span>
    <span class="card-text">${esc(cardText(card))}</span>
    ${opts.price != null ? `<span class="card-price">◉ ${opts.price} gold</span>` : ""}
    ${opts.keyHint ? `<span class="card-key">${opts.keyHint}</span>` : ""}
  </${tag}>`;
}

function statusChips(list) {
  const chips = list.filter(([, v]) => v > 0)
    .map(([label, v, cls]) => `<span class="chip ${cls}">${label} ${v}</span>`).join("");
  return chips ? `<div class="chips">${chips}</div>` : "";
}

function floatersHtml(battle, target) {
  const now = Date.now();
  return battle.floaters
    .filter((f) => f.target === target && now - f.born < 1300)
    .map((f, i) => `<span class="floater ${f.cls}" style="animation-delay:-${now - f.born}ms;left:${38 + i * 14}%">${esc(f.text)}</span>`)
    .join("");
}

export function titleScreen(run) {
  return `<section class="screen title-screen">
    <div class="title-copy">
      <div class="eyebrow">A ROGUELIKE DECKBUILDER</div>
      <h1>The Clockwork<br>Aviary</h1>
      <p class="lede">You are the Keeper of a brass tower of mechanical birds. Climb
      ${FLOORS} floors of branching roosts, build your deck card by card, read every
      enemy's intent — and silence <b>The Chrono-Owl</b> at the top before it winds
      your heart down.</p>
      <div class="title-actions">
        <button class="big-btn" data-action="start">▶ Start the climb</button>
        <button class="ghost-btn" data-action="help">How to play</button>
      </div>
      <ul class="feature-list">
        <li>⚔ Turn-based card combat — 3 Energy, draw 5, plan around intents</li>
        <li>♜ Branching map: battles, elites, shops, rest sites, mysteries, boss</li>
        <li>✦ 24 cards, 10 relics, upgrades — no two climbs build the same deck</li>
      </ul>
      <div class="seed-line">Run seed ${run.seed} · Keyboard: 1–9 play cards · Enter ends turn · M mute</div>
    </div>
    <div class="title-art">${towerSvg()}<div class="title-keeper">${keeperSvg(150)}</div></div>
  </section>`;
}

export function mapScreen(run) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  const W = 760, H = 600;
  const pos = (node) => ({ x: 90 + node.col * (W - 180), y: H - 44 - node.row * ((H - 96) / (FLOORS - 1)) });
  let edges = "";
  for (const row of run.map.rows) for (const node of row) {
    for (const nextId of node.next) {
      const a = pos(node), b = pos(run.map.byId[nextId]);
      const lit = run.nodeId === node.id && available.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge ${lit ? "lit" : ""} ${node.visited ? "walked" : ""}"/>`;
    }
  }
  let nodes = "";
  for (const row of run.map.rows) for (const node of row) {
    const p = pos(node);
    const info = NODE_INFO[node.kind];
    const isAvail = available.has(node.id);
    const isHere = run.nodeId === node.id;
    nodes += `<button class="map-node kind-${node.kind} ${isAvail ? "available" : ""} ${node.visited ? "visited" : ""} ${isHere ? "here" : ""}"
      style="left:${p.x}px;top:${p.y}px" ${isAvail ? `data-action="node" data-id="${node.id}"` : "disabled"}
      title="Floor ${node.row + 1}: ${info.label}">
      <span class="node-glyph">${node.visited && !isHere ? "✓" : info.glyph}</span>
      ${isAvail || node.kind === "boss" ? `<span class="node-label">${info.label}</span>` : ""}
    </button>`;
  }
  const legend = Object.entries(NODE_INFO)
    .map(([kind, info]) => `<div class="legend-row"><span class="legend-glyph kind-${kind}">${info.glyph}</span>${info.label}</div>`).join("");
  return `<section class="screen map-screen">
    <div class="map-side">
      <h2>Choose your next room</h2>
      <p>Every path climbs to the Chrono-Owl on floor ${FLOORS}. Elites guard relics,
      rest sites mend or upgrade, shops sell cards — pick the road your deck can survive.</p>
      <div class="legend">${legend}</div>
      <div class="map-stats">
        <div>Deck <b>${run.deck.length} cards</b></div>
        <div>Relics <b>${run.relics.length}</b></div>
        <div>Battles won <b>${run.stats.battles}</b></div>
      </div>
      ${run.message ? `<div class="toast">${esc(run.message)}</div>` : ""}
    </div>
    <div class="map-board" style="width:${W}px;height:${H}px">
      <svg class="map-edges" width="${W}" height="${H}">${edges}</svg>
      ${nodes}
      <div class="map-door">▲ tower door</div>
    </div>
  </section>`;
}

export function battleScreen(run, ui) {
  const battle = run.battle;
  const selected = ui.selectedCard != null ? battle.hand[ui.selectedCard] : null;
  const targeting = selected && needsTarget(selected);
  const enemies = battle.enemies.map((enemy, i) => {
    if (enemy.dead) {
      return `<div class="enemy dead"><div class="enemy-art">${enemySvg(enemy, 128)}</div>
        <div class="enemy-name">${esc(enemy.name)} — down</div></div>`;
    }
    const intent = enemy.intent;
    return `<div class="enemy ${targeting ? "targetable" : ""} ${enemy.boss ? "boss" : ""}"
        ${targeting ? `data-action="target" data-index="${i}" role="button"` : ""}>
      <div class="intent" title="Intent: ${esc(intent?.label || "")}">
        <span class="intent-main">${esc(intentText(enemy))}</span>
        <span class="intent-label">${esc(intent?.label || "")}</span>
      </div>
      <div class="enemy-art">${enemySvg(enemy, enemy.boss ? 216 : 186)}${floatersHtml(battle, enemy)}</div>
      <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? " ♜" : ""}</div>
      ${hpBar(enemy.hp, enemy.maxHp)}
      <div class="enemy-meta">
        ${enemy.block ? `<span class="chip block">⬢ Block ${enemy.block}</span>` : ""}
        ${statusChips([["Str", enemy.str, "buff"], ["Vuln", enemy.vuln, "status"], ["Weak", enemy.weak, "status"], ["Rust", enemy.poison, "poison"]])}
      </div>
    </div>`;
  }).join("");

  const hand = battle.hand.map((card, i) => {
    const cost = cardCost(run, card);
    const n = battle.hand.length;
    const rot = (i - (n - 1) / 2) * 4.5;
    const lift = Math.abs(i - (n - 1) / 2) * 7;
    return cardHtml(card, {
      action: "card", index: i, cost,
      selected: ui.selectedCard === i,
      disabled: cost > battle.energy,
      keyHint: i + 1,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${ui.selectedCard === i ? 30 : i + 1}`,
    });
  }).join("");

  const banner = battle.kind === "boss" ? "♛ The Chrono-Owl — final floor"
    : battle.kind === "elite" ? "♜ Elite battle — a relic awaits"
    : `Floor ${run.floor + 1} battle`;
  return `<section class="screen battle-screen">
    <div class="battle-banner">${banner} · Turn ${battle.turn}
      ${targeting ? `<span class="target-hint">— choose a target for ${esc(cardName(selected))} (Esc to cancel)</span>` : ""}
    </div>
    <div class="stage">
      <div class="player-panel">
        <div class="player-art">${keeperSvg(168)}${floatersHtml(battle, "player")}</div>
        <div class="enemy-name">The Keeper</div>
        ${hpBar(run.hp, run.maxHp)}
        <div class="enemy-meta">
          ${battle.block ? `<span class="chip block">⬢ Block ${battle.block}</span>` : ""}
          ${statusChips([["Str", battle.str, "buff"], ["Thorns", battle.thorns, "poison"],
            ["Vuln", battle.vuln, "status"], ["Weak", battle.weak, "status"]])}
        </div>
        <div class="energy-orb" title="Energy: spend it to play cards">
          <span class="energy-num">${battle.energy}<small>/${battle.maxEnergy + battle.energyPerTurn}</small></span>
          <span class="energy-label">⚡ ENERGY</span>
        </div>
        <div class="piles">
          <div class="pile" title="Draw pile"><b>${battle.drawPile.length}</b><span>Draw pile</span></div>
          <div class="pile" title="Discard pile"><b>${battle.discardPile.length}</b><span>Discard</span></div>
          <div class="pile" title="Exhausted cards"><b>${battle.exhaustPile.length}</b><span>Exhaust</span></div>
        </div>
      </div>
      <div class="enemies">${enemies}</div>
      <aside class="battle-log">
        <h3>Battle log</h3>
        ${run.log.map((line) => `<div>${esc(line)}</div>`).join("")}
      </aside>
    </div>
    <div class="hand-row">
      <div class="hand">${hand || `<div class="empty-hand">No cards in hand — end your turn.</div>`}</div>
      <button class="end-turn" data-action="end-turn">End Turn ⏎<small>enemies act on their intents</small></button>
    </div>
  </section>`;
}

export function rewardScreen(run) {
  const reward = run.reward;
  const cards = reward.cards.map((card, i) =>
    cardHtml(card, { action: "reward-card", index: i })).join("");
  return `<section class="screen center-screen">
    <div class="eyebrow">${reward.kind === "elite" ? "ELITE FELLED" : "VICTORY"}</div>
    <h2>The roost is quiet again</h2>
    <p class="lede">You gather <b class="gold">◉ ${reward.gold} gold</b>${reward.relic
      ? ` and pry loose a relic: <b>${RELICS[reward.relic].glyph} ${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}` : ""}.
      Add one card to your deck, or skip to keep it lean.</p>
    <div class="choice-row">${cards}</div>
    <button class="ghost-btn" data-action="reward-skip">Skip — take no card</button>
  </section>`;
}

export function shopScreen(run) {
  const shop = run.shop;
  const cards = shop.cards.map((entry, i) => entry.sold
    ? `<div class="sold-slot">SOLD</div>`
    : cardHtml(entry.card, { action: "buy-card", index: i, price: entry.price, disabled: run.gold < entry.price })).join("");
  const relic = shop.relic && !shop.relicSold
    ? `<button class="shop-relic" data-action="buy-relic" ${run.gold < shop.relicPrice ? "disabled" : ""}>
        <span class="shop-relic-glyph">${RELICS[shop.relic].glyph}</span>
        <b>${esc(RELICS[shop.relic].name)}</b><span>${esc(RELICS[shop.relic].text)}</span>
        <span class="card-price">◉ ${shop.relicPrice} gold</span></button>`
    : `<div class="sold-slot">SOLD</div>`;
  return `<section class="screen center-screen">
    <div class="eyebrow">⚖ THE PERCH EXCHANGE</div>
    <h2>A magpie merchant bows</h2>
    <p class="lede">"Fine cards, keeper. Shiny relics. No refunds, no questions."
    You hold <b class="gold">◉ ${run.gold} gold</b>.</p>
    <div class="choice-row">${cards}${relic}</div>
    <div class="row-actions">
      <button class="ghost-btn" data-action="buy-remove" ${run.gold < shop.removePrice || shop.removed ? "disabled" : ""}>
        ${shop.removed ? "Card removed ✓" : `Remove a card from your deck — ◉ ${shop.removePrice}`}</button>
      <button class="big-btn" data-action="leave">Leave the shop ▲</button>
    </div>
    ${run.message ? `<div class="toast">${esc(run.message)}</div>` : ""}
  </section>`;
}

export function restScreen(run, ui) {
  if (ui.upgrading) {
    const cards = run.deck.map((card, i) => card.up
      ? cardHtml(card, { small: true, disabled: true })
      : cardHtml(card, { action: "upgrade-card", index: i, small: true })).join("");
    return `<section class="screen center-screen">
      <div class="eyebrow">♨ REST SITE</div>
      <h2>Choose a card to upgrade</h2>
      <p class="lede">Upgraded cards hit harder, guard deeper and sing louder — forever.</p>
      <div class="deck-grid">${cards}</div>
      <button class="ghost-btn" data-action="rest-back">← Back</button>
    </section>`;
  }
  const healAmt = Math.floor(run.maxHp * 0.3);
  return `<section class="screen center-screen">
    <div class="eyebrow">♨ REST SITE</div>
    <h2>A warm roost, a kettle, a workbench</h2>
    <p class="lede">Brass finches doze in the rafters. You may rest <b>or</b> tinker — not both.
    HP ${run.hp} / ${run.maxHp}.</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal">
        <span class="choice-glyph">♥</span><b>Rest</b>
        <span>Heal ${healAmt} HP (30% of max)</span></button>
      <button class="choice-card" data-action="rest-upgrade">
        <span class="choice-glyph">⚒</span><b>Tinker</b>
        <span>Upgrade a card in your deck</span></button>
    </div>
  </section>`;
}

export function eventScreen(run) {
  const event = run.event;
  const choices = event.def.choices.map((choice, i) => {
    const locked = choice.needGold && run.gold < choice.needGold;
    return `<button class="choice-card wide" data-action="event-choice" data-index="${i}" ${locked ? "disabled" : ""}>
      <b>${esc(choice.label)}</b>${locked ? `<span>Needs ${choice.needGold} gold — you hold ${run.gold}</span>` : ""}</button>`;
  }).join("");
  return `<section class="screen center-screen">
    <div class="eyebrow">? MYSTERY ROOM</div>
    <div class="event-glyph">${event.def.glyph}</div>
    <h2>${esc(event.def.title)}</h2>
    <p class="lede narrow">${esc(event.def.body)}</p>
    ${event.result
      ? `<div class="toast big">${esc(event.result)}</div>
         <button class="big-btn" data-action="leave">Climb on ▲</button>`
      : `<div class="choice-col">${choices}</div>`}
  </section>`;
}

export function removeScreen(run) {
  const cards = run.deck.map((card, i) =>
    cardHtml(card, { action: "remove-card", index: i, small: true })).join("");
  return `<section class="screen center-screen">
    <div class="eyebrow">⚖ THE PERCH EXCHANGE</div>
    <h2>Choose a card to remove</h2>
    <p class="lede">The magpie melts it into a thimble. A leaner deck draws its best cards more often.</p>
    <div class="deck-grid">${cards}</div>
    <button class="ghost-btn" data-action="remove-back">← Back to shop</button>
  </section>`;
}

export function endScreen(run, won) {
  const mins = Math.max(1, Math.round((Date.now() - run.stats.startedAt) / 60000));
  return `<section class="screen center-screen end-screen">
    <div class="eyebrow">${won ? "♛ THE TOWER IS YOURS" : "✦ THE CLIMB ENDS"}</div>
    <h2>${won ? "The Chrono-Owl falls silent" : "Your gears run down…"}</h2>
    <p class="lede narrow">${won
      ? "Dawn breaks over the aviary. A thousand brass birds wind themselves up and sing the hour — on time, for the first time in a century."
      : `On floor ${run.floor + 1} the tower keeps its keeper. Somewhere above, the Chrono-Owl ticks on, unbothered.`}</p>
    <div class="stats-grid">
      <div><b>${run.floor + 1} / ${FLOORS}</b><span>floor reached</span></div>
      <div><b>${run.stats.battles}</b><span>battles won</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>relics held</span></div>
      <div><b>${run.stats.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${run.stats.damageDealt}</b><span>damage dealt</span></div>
      <div><b>◉ ${run.stats.goldEarned}</b><span>gold earned</span></div>
      <div><b>${mins} min</b><span>climb time</span></div>
    </div>
    <button class="big-btn" data-action="restart">↻ Climb again — new run</button>
  </section>`;
}

export function deckOverlay(run) {
  const sorted = run.deck.slice().sort((a, b) =>
    CARDS[a.id].cost - CARDS[b.id].cost || cardName(a).localeCompare(cardName(b)));
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel" data-stop="1">
      <h2>Your deck — ${run.deck.length} cards</h2>
      <div class="deck-grid">${sorted.map((card) => cardHtml(card, { small: true })).join("")}</div>
      <button class="big-btn" data-action="close-overlay">Close</button>
    </div>
  </div>`;
}

export function helpOverlay() {
  return `<div class="overlay" data-action="close-overlay">
    <div class="overlay-panel help-panel" data-stop="1">
      <h2>How to play</h2>
      <div class="help-cols">
        <div><h3>⚔ Combat</h3>
          <p>Each turn you draw <b>5 cards</b> and gain <b>3 Energy</b>. Click a card to play it;
          attacks ask you to click a target. Unplayed cards are discarded. <b>End Turn</b> (Enter)
          and every enemy acts on the <b>intent</b> shown above its head — ⚔ damage, ⬢ block,
          ▲ buff, ✦ hex. Plan your Block before the hit lands.</p>
          <p><b>Block</b> absorbs damage and fades at your next turn. <b>Vulnerable</b> = +50% damage
          taken, <b>Weak</b> = −25% damage dealt, <b>Rust</b> ticks down as poison, <b>Thorns</b>
          punish attackers. Statuses tick down each round.</p></div>
        <div><h3>♜ The climb</h3>
          <p>Pick a glowing room on the map. Battles pay gold and a choice of <b>1 of 3 cards</b> —
          your deck is your build, so skip cards that don't fit. <b>Elites</b> guard relics,
          <b>shops</b> sell cards and card removal, <b>rest sites</b> heal or upgrade,
          <b>mysteries</b> gamble. Floor ${FLOORS} holds the Chrono-Owl.</p>
          <p>Keys: <b>1–9</b> play a card, <b>Enter</b> end turn, <b>Esc</b> cancel,
          <b>M</b> mute, <b>H</b> help. Death ends the run — climb again with a new seed.</p></div>
      </div>
      <button class="big-btn" data-action="close-overlay">Back to the tower</button>
    </div>
  </div>`;
}
