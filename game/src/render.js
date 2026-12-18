// Renders the whole table from engine state: title screen, both hands,
// both boards, life totals, lantern energy, score, log, win / loss screens.

import { SUITS } from './cards.js';
import { attackTargets, canAttack, canPlay, legalTargets, needsTarget } from './engine.js';
import { cardArt, cardBack, heroPortrait, suitGlyph } from './art.js';

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const classes = ['card', `suit-${card.suit}`];
  if (opts.small) classes.push('small');
  if (opts.selected) classes.push('selected');
  if (opts.playable) classes.push('playable');
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.exhausted) classes.push('exhausted');
  if (opts.ready) classes.push('ready');
  if (opts.targetable) classes.push('targetable');
  if (opts.justPlayed) classes.push('just-played');
  const stats = card.kind === 'creature'
    ? `<span class="stat atk" title="Attack">${card.atk}</span>
       <span class="stat hp ${card.hp < card.maxHp ? 'hurt' : ''}" title="Health">${card.hp}</span>`
    : '<span class="spell-tag">SPELL</span>';
  const shield = card.shieldUp ? '<span class="shield-badge" title="Shield: ignores first damage">Shield</span>' : '';
  const ability = card.ability
    ? `<span class="ability">${esc(card.ability[0].toUpperCase() + card.ability.slice(1))}</span>` : '';
  return `<button type="button" class="${classes.join(' ')}" ${opts.attrs || ''}
      style="--suit:${suit.color};--deep:${suit.deep}" aria-label="${esc(card.name)}, cost ${card.cost}${card.kind === 'creature' ? `, attack ${card.atk}, health ${card.hp}` : ''}. ${esc(card.text)}">
    <span class="card-head">
      <span class="cost" title="Lantern cost">${card.cost}</span>
      <span class="card-name">${esc(card.name)}</span>
      ${suitGlyph(card.suit, 17)}
    </span>
    <span class="art-wrap">${cardArt(card)}${shield}</span>
    <span class="card-text">${ability}${esc(card.ability ? card.text.replace(/^[^—]+— /, '') : card.text)}</span>
    <span class="card-foot"><span class="suit-name">${suit.label}</span>${stats}</span>
  </button>`;
}

function heroHtml(state, side) {
  const h = state[side];
  const foe = side === 'foe';
  const targetable = isTargetable(state, { side, hero: true });
  const lanterns = Array.from({ length: h.maxLanterns }, (_, i) =>
    `<span class="lantern ${i < h.lanterns ? 'lit' : 'spent'}"></span>`).join('');
  return `<div class="hero ${foe ? 'foe' : 'player'} ${targetable ? 'targetable' : ''} ${state.active === side && !state.winner ? 'active' : ''}">
    <button type="button" class="hero-btn" data-action="hero" data-side="${side}"
      aria-label="${esc(h.name)}, ${h.life} life, ${h.lanterns} of ${h.maxLanterns} lanterns, ${h.deck.length} cards in deck">
      ${heroPortrait(side)}
      <span class="hero-meta">
        <span class="hero-name">${foe ? 'Captain Vess' : 'You · Lantern Keeper'}</span>
        <span class="hero-sub">${foe ? 'the Ash Admiral' : 'defend the harbor lights'}</span>
        <span class="lanterns" title="Lantern energy">${lanterns}<b>${h.lanterns}/${h.maxLanterns}</b></span>
      </span>
      <span class="life" title="Life total">♥ ${h.life}</span>
      <span class="deck-count" title="Cards left in deck">Deck ${h.deck.length}</span>
    </button>
  </div>`;
}

function isTargetable(state, target) {
  if (state.phase !== 'play' || state.winner || state.busy) return false;
  if (state.targeting) {
    const card = state.player.hand[state.targeting.handIndex];
    if (!card) return false;
    return legalTargets(state, 'player', card).some((t) =>
      t.side === target.side && Boolean(t.hero) === Boolean(target.hero) && t.slot === target.slot);
  }
  if (state.selectedAttacker >= 0) {
    return attackTargets(state, 'player').some((t) =>
      t.side === target.side && Boolean(t.hero) === Boolean(target.hero) && t.slot === target.slot);
  }
  return false;
}

function boardHtml(state, side) {
  const h = state[side];
  const slots = h.board.map((card, slot) => {
    if (!card) {
      const placeable = side === 'player' && state.selectedHand >= 0
        && state.player.hand[state.selectedHand]?.kind === 'creature' && !state.busy;
      return `<button type="button" class="slot empty ${placeable ? 'placeable' : ''}"
        data-action="slot" data-side="${side}" data-slot="${slot}"
        aria-label="Empty ${side === 'player' ? 'friendly' : 'enemy'} slot ${slot + 1}"><span>${placeable ? 'Play here' : '·'}</span></button>`;
    }
    return cardHtml(card, {
      small: true,
      selected: side === 'player' && state.selectedAttacker === slot,
      ready: side === 'player' && canAttack(state, 'player', slot) && !state.busy,
      exhausted: card.exhausted,
      targetable: isTargetable(state, { side, slot }),
      justPlayed: card.justPlayed,
      attrs: `data-action="board" data-side="${side}" data-slot="${slot}"`,
    });
  }).join('');
  return `<div class="board ${side}" aria-label="${side === 'player' ? 'Your creatures' : 'Enemy creatures'}">${slots}</div>`;
}

function foeHandHtml(state) {
  const backs = state.foe.hand.map((c, i) =>
    `<span class="back" style="--i:${i}" title="Captain Vess holds ${state.foe.hand.length} cards">${cardBack()}</span>`).join('');
  return `<div class="foe-hand" aria-label="Opponent hand, ${state.foe.hand.length} cards face down">${backs}
    <span class="hand-count">Vess · ${state.foe.hand.length} cards</span></div>`;
}

function playerHandHtml(state) {
  const cards = state.player.hand.map((card, i) => cardHtml(card, {
    selected: state.selectedHand === i,
    playable: canPlay(state, 'player', i) && !state.busy && state.active === 'player',
    unaffordable: card.cost > state.player.lanterns,
    attrs: `data-action="hand" data-index="${i}"`,
  })).join('');
  return `<div class="hand" aria-label="Your hand">${cards || '<p class="empty-hand">No cards in hand — end the turn to draw.</p>'}</div>`;
}

function hintText(state) {
  if (state.winner) return '';
  if (state.busy) return 'Captain Vess is moving… watch her lanterns.';
  if (state.targeting) {
    const card = state.player.hand[state.targeting.handIndex];
    return `Choose a target for ${card ? card.name : 'the spell'} — glowing cards and heroes can be hit. Esc cancels.`;
  }
  if (state.selectedAttacker >= 0) {
    const c = state.player.board[state.selectedAttacker];
    return `${c ? c.name : 'Creature'} is ready — click a glowing enemy or Captain Vess to attack.`;
  }
  if (state.selectedHand >= 0) {
    const c = state.player.hand[state.selectedHand];
    if (c && c.kind === 'creature') return `Click a glowing empty slot to play ${c.name} for ${c.cost} lanterns.`;
    if (c) return `Click ${c.name} again to cast it, or pick another card.`;
  }
  const ready = state.player.board.some((c, slot) => c && canAttack(state, 'player', slot));
  if (ready) return 'Your glowing creatures can attack — click one, then its target. Or play a card first.';
  return 'Play a card you can afford (gold cost ≤ lit lanterns), then press End Turn.';
}

function titleHtml(state) {
  return `<section class="overlay title-screen" aria-label="Title screen">
    <div class="title-card">
      <p class="kicker">A LANTERN-LIT CARD DUEL</p>
      <h1>Emberfall<br>Duels</h1>
      <p class="tagline">Captain Vess is coming to snuff out the harbor lights.
      Spend lanterns, summon foxes, kraken and comet drakes, and bring her
      life to zero before she does the same to you.</p>
      <div class="suit-row">${Object.entries(SUITS).map(([key, s]) =>
        `<span class="suit-chip" style="--suit:${s.color}">${suitGlyph(key, 20)} ${s.label}</span>`).join('')}</div>
      <ul class="how">
        <li><b>Play</b> — click a card, then a glowing slot. Cost is paid in lanterns, refilled each turn.</li>
        <li><b>Attack</b> — glowing creatures strike next turn (Rush strikes now). Guard must be attacked first.</li>
        <li><b>Combine</b> — Shield, Pierce, Thorns, Surge, Mend and Kindle reward sequencing your hand.</li>
      </ul>
      <div class="difficulty" role="group" aria-label="Difficulty">
        ${[['casual', 'Casual · Vess 20 ♥'], ['standard', 'Standard · Vess 24 ♥'], ['captain', 'Captain · Vess 28 ♥']]
          .map(([key, label]) => `<button type="button" class="diff ${state.difficulty === key ? 'on' : ''}"
            data-action="difficulty" data-value="${key}">${label}</button>`).join('')}
      </div>
      <button type="button" class="big-btn" data-action="start">Light the lanterns — start duel</button>
      <p class="keys">Mouse, or keys 1–7 pick a card · E end turn · M mute · H help</p>
    </div>
    <div class="title-fan" aria-hidden="true">
      ${['comet-drake', 'abyss-kraken', 'cinder-fox'].map((id, i) => {
        const card = state.player.deck.find((c) => c.defId === id) || state.player.hand[0];
        return `<span class="fan-card fan-${i}">${card ? cardHtml(card, { small: true, attrs: 'tabindex="-1"' }) : ''}</span>`;
      }).join('')}
    </div>
  </section>`;
}

function overHtml(state) {
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  return `<section class="overlay over-screen ${won ? 'won' : 'lost'}" aria-label="${won ? 'Victory screen' : 'Defeat screen'}">
    <div class="title-card over-card">
      <p class="kicker">${won ? 'THE HARBOR STAYS LIT' : draw ? 'BOTH LANTERNS FALL' : 'THE LIGHTS GO OUT'}</p>
      <h1>${won ? 'Victory!' : draw ? 'A Draw' : 'Defeat'}</h1>
      <p class="tagline">${won
        ? 'Captain Vess retreats into the ash-fog. Every lantern on the quay burns a little brighter tonight.'
        : draw
          ? 'Two heroes, no lanterns left. Shuffle up and settle it properly.'
          : 'Captain Vess snuffs the last lantern — this time. Your deck remembers how she fights.'}</p>
      <div class="final-stats">
        <span><b>${state.score}</b>Score</span>
        <span><b>${state.turn}</b>Turns</span>
        <span><b>${state.cardsPlayed}</b>Cards played</span>
        <span><b>${state.damageDealt}</b>Damage dealt</span>
        <span><b>${state.player.life} ♥</b>Your life</span>
        <span><b>${state.foe.life} ♥</b>Vess life</span>
      </div>
      <button type="button" class="big-btn" data-action="again">Shuffle up — play again</button>
      <button type="button" class="ghost-btn" data-action="title">Back to title</button>
    </div>
  </section>`;
}

function helpHtml() {
  return `<section class="overlay help-screen" aria-label="How to play">
    <div class="title-card">
      <p class="kicker">HOW TO PLAY</p>
      <h2>Emberfall Duels</h2>
      <ul class="how">
        <li>Each turn your lanterns refill and grow by one (max 7). Draw a card, play cards, attack, end turn.</li>
        <li>Creatures wait a turn before attacking unless they have <b>Rush</b>. Attacking creatures take the defender's attack back.</li>
        <li><b>Guard</b> must be attacked first. <b>Shield</b> ignores the first damage. <b>Pierce</b> sends excess damage to the hero.</li>
        <li><b>Thorns</b> wounds attackers, <b>Surge</b> draws, <b>Mend</b> heals, <b>Kindle</b> buffs your other creatures.</li>
        <li>Spells glow their legal targets. An empty deck bites harder every draw — finish the duel first.</li>
      </ul>
      <button type="button" class="big-btn" data-action="close-help">Back to the duel</button>
    </div>
  </section>`;
}

export function render(state, ui) {
  const log = state.log.map((line) => `<li>${esc(line)}</li>`).join('');
  const endDisabled = state.busy || state.active !== 'player' || state.winner ? 'disabled' : '';
  return `
  <header class="topbar">
    <span class="brand">${suitGlyph('ember', 20)} Emberfall Duels</span>
    <span class="turn-pill">Turn ${state.turn} · ${state.winner ? 'Duel over' : state.active === 'player' ? 'Your move' : 'Vess moves'}</span>
    <span class="score-pill" title="Score">Score <b>${state.score}</b></span>
    <span class="top-actions">
      <button type="button" class="icon-btn" data-action="help" aria-label="How to play">?</button>
      <button type="button" class="icon-btn" data-action="mute" aria-label="Toggle sound">${ui.muted ? 'Muted' : 'Sound'}</button>
      <button type="button" class="icon-btn" data-action="restart" aria-label="Restart duel">Restart</button>
    </span>
  </header>
  <main class="table">
    <div class="row foe-row">${heroHtml(state, 'foe')}${foeHandHtml(state)}</div>
    ${boardHtml(state, 'foe')}
    <div class="midbar">
      <div class="log" aria-label="Duel log"><ul>${log || '<li>The duel begins.</li>'}</ul></div>
      <p class="hint">${esc(hintText(state))}</p>
      <button type="button" class="end-btn" data-action="end" ${endDisabled}>End Turn ▸</button>
    </div>
    ${boardHtml(state, 'player')}
    <div class="row player-row">${heroHtml(state, 'player')}${playerHandHtml(state)}</div>
  </main>
  ${state.phase === 'title' ? titleHtml(state) : ''}
  ${state.phase === 'over' ? overHtml(state) : ''}
  ${ui.help ? helpHtml() : ''}
  ${ui.toast ? `<div class="toast" role="status">${esc(ui.toast)}</div>` : ''}`;
}
