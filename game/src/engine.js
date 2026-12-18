// Pure duel rules for Emberfall Duels. No DOM here: main.js renders the
// state this module mutates, and ai.js asks it what moves are legal.

import { buildDeck, makeCard } from './cards.js';

export const BOARD_SLOTS = 4;
export const HAND_LIMIT = 7;
export const MAX_LANTERNS = 7;

export function newDuel(rng, difficulty = 'standard') {
  const foeLife = difficulty === 'casual' ? 20 : difficulty === 'captain' ? 28 : 24;
  const state = {
    rng, difficulty, phase: 'title', turn: 1, active: 'player',
    player: hero('You, the Lantern Keeper', 24, rng),
    foe: hero('Captain Vess, the Ash Admiral', foeLife, rng),
    log: [], fx: [], score: 0, cardsPlayed: 0, damageDealt: 0, winner: null,
    selectedHand: -1, selectedAttacker: -1, targeting: null, busy: false,
  };
  state.player.turnsTaken = 1; // the player is already taking turn one
  drawCards(state, 'player', 4);
  drawCards(state, 'foe', difficulty === 'captain' ? 5 : 4);
  return state;
}

function hero(name, life, rng) {
  return {
    name, life, maxLife: life, lanterns: 1, maxLanterns: 1,
    deck: buildDeck(rng), hand: [], board: Array(BOARD_SLOTS).fill(null),
    fatigue: 0, graveyard: 0, turnsTaken: 0,
  };
}

export function other(side) { return side === 'player' ? 'foe' : 'player'; }

export function logLine(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 5);
}

export function drawCards(state, side, count) {
  const h = state[side];
  for (let i = 0; i < count; i += 1) {
    if (h.deck.length === 0) {
      h.fatigue += 1;
      damageHero(state, side, h.fatigue, 'The empty deck bites');
      continue;
    }
    const card = h.deck.pop();
    if (h.hand.length >= HAND_LIMIT) {
      h.graveyard += 1;
      if (side === 'player') logLine(state, `Hand full — ${card.name} burns away.`);
    } else {
      h.hand.push(card);
    }
  }
}

export function startTurn(state, side) {
  const h = state[side];
  state.active = side;
  if (h.turnsTaken > 0) h.maxLanterns = Math.min(MAX_LANTERNS, h.maxLanterns + 1);
  h.turnsTaken += 1;
  h.lanterns = h.maxLanterns;
  for (const c of h.board) if (c) { c.exhausted = false; c.justPlayed = false; }
  drawCards(state, side, 1);
}

export function legalTargets(state, side, card) {
  // Returns target descriptors: {side, slot} for creatures, {side, hero:true}.
  const foeSide = other(side);
  if (card.spell === 'lance') {
    const t = [{ side: foeSide, hero: true }, { side, hero: true }];
    state.player.board.forEach((c, slot) => { if (c) t.push({ side: 'player', slot }); });
    state.foe.board.forEach((c, slot) => { if (c) t.push({ side: 'foe', slot }); });
    return t;
  }
  if (card.spell === 'aegis') {
    const t = [];
    state[side].board.forEach((c, slot) => { if (c) t.push({ side, slot }); });
    return t;
  }
  return [];
}

export function needsTarget(card) {
  return card.kind === 'spell' && (card.spell === 'lance' || card.spell === 'aegis');
}

export function canPlay(state, side, handIndex) {
  const h = state[side];
  const card = h.hand[handIndex];
  if (!card || state.winner || state.active !== side) return false;
  if (card.cost > h.lanterns) return false;
  if (card.kind === 'creature' && !h.board.some((c) => c === null)) return false;
  if (card.spell === 'aegis' && !h.board.some(Boolean)) return false;
  return true;
}

// Plays a hand card. Creatures need a free slot (first free if slot < 0);
// targeted spells need a target from legalTargets(). Returns a result
// describing what happened so the UI can animate and announce it.
export function playCard(state, side, handIndex, slot = -1, target = null) {
  const h = state[side];
  const card = h.hand[handIndex];
  if (!canPlay(state, side, handIndex)) return null;
  if (needsTarget(card) && !target) return null;
  h.hand.splice(handIndex, 1);
  h.lanterns -= card.cost;
  if (side === 'player') { state.cardsPlayed += 1; state.score += 10 + card.cost * 5; }
  const events = [];

  if (card.kind === 'creature') {
    const at = slot >= 0 && h.board[slot] === null ? slot : h.board.indexOf(null);
    card.exhausted = card.ability !== 'rush';
    card.justPlayed = true;
    h.board[at] = card;
    events.push({ type: 'summon', side, slot: at, name: card.name });
    logLine(state, `${side === 'player' ? 'You play' : 'Vess plays'} ${card.name} (${card.atk}/${card.hp}).`);
    if (card.ability === 'surge') { drawCards(state, side, 1); events.push({ type: 'draw', side }); }
    if (card.ability === 'mend') healHero(state, side, 3);
    if (card.ability === 'kindle') {
      h.board.forEach((c) => { if (c && c !== card) c.atk += 1; });
      logLine(state, 'Kindle: your other creatures gain +1 attack.');
    }
  } else {
    h.graveyard += 1;
    events.push({ type: 'spell', side, name: card.name, suit: card.suit });
    logLine(state, `${side === 'player' ? 'You cast' : 'Vess casts'} ${card.name}.`);
    castSpell(state, side, card, target, events);
  }
  checkWinner(state);
  return { card, events };
}

function castSpell(state, side, card, target, events) {
  const foeSide = other(side);
  if (card.spell === 'lance') {
    if (target.hero) damageHero(state, target.side, 3, 'Ember Lance', side);
    else damageCreature(state, target.side, target.slot, 3, side);
    events.push({ type: 'blast', target });
  } else if (card.spell === 'renewal') {
    healHero(state, side, 5);
    drawCards(state, side, 1);
  } else if (card.spell === 'aegis') {
    const c = state[target.side].board[target.slot];
    if (c) { c.hp += 3; c.maxHp += 3; c.shieldUp = true; logLine(state, `${c.name} gains +0/+3 and Shield.`); }
  } else if (card.spell === 'starfall') {
    state[foeSide].board.forEach((c, slot) => { if (c) damageCreature(state, foeSide, slot, 2, side); });
    events.push({ type: 'starfall', side: foeSide });
  } else if (card.spell === 'bargain') {
    drawCards(state, side, 2);
    damageHero(state, side, 2, 'Moonlit Bargain');
  }
}

export function attackTargets(state, side) {
  // Guard creatures must be attacked before anything else.
  const foeSide = other(side);
  const guards = [];
  state[foeSide].board.forEach((c, slot) => { if (c && c.ability === 'guard') guards.push({ side: foeSide, slot }); });
  if (guards.length) return guards;
  const t = [{ side: foeSide, hero: true }];
  state[foeSide].board.forEach((c, slot) => { if (c) t.push({ side: foeSide, slot }); });
  return t;
}

export function canAttack(state, side, slot) {
  const c = state[side].board[slot];
  return Boolean(c && !c.exhausted && state.active === side && !state.winner);
}

export function attack(state, side, slot, target) {
  const attacker = state[side].board[slot];
  if (!attacker || !canAttack(state, side, slot)) return null;
  const legal = attackTargets(state, side).some((t) =>
    t.side === target.side && Boolean(t.hero) === Boolean(target.hero) && t.slot === target.slot);
  if (!legal) return null;
  attacker.exhausted = true;
  const events = [{ type: 'attack', side, slot, target }];
  if (target.hero) {
    damageHero(state, target.side, attacker.atk, attacker.name, side);
    logLine(state, `${attacker.name} strikes ${target.side === 'player' ? 'you' : 'Captain Vess'} for ${attacker.atk}.`);
  } else {
    const defender = state[target.side].board[target.slot];
    const excess = Math.max(0, attacker.atk - Math.max(0, defender.hp));
    damageCreature(state, target.side, target.slot, attacker.atk, side);
    if (defender.ability === 'thorns') damageCreature(state, side, slot, 1, target.side);
    if (state[target.side].board[target.slot] !== defender || defender.hp <= 0) {
      if (attacker.ability === 'pierce' && excess > 0) {
        damageHero(state, target.side, excess, `${attacker.name} (Pierce)`, side);
      }
    }
    // The defender strikes back if it survived.
    if (state[target.side].board[target.slot] === defender && state[side].board[slot] === attacker) {
      damageCreature(state, side, slot, defender.atk, target.side);
    }
    logLine(state, `${attacker.name} attacks ${defender.name}.`);
  }
  checkWinner(state);
  return { attacker, events };
}

export function damageCreature(state, side, slot, amount, fromSide = null) {
  const c = state[side].board[slot];
  if (!c || amount <= 0) return;
  if (c.shieldUp) {
    c.shieldUp = false;
    logLine(state, `${c.name}'s Shield absorbs the blow.`);
    state.fx.push({ type: 'shield', side, slot });
    return;
  }
  c.hp -= amount;
  state.fx.push({ type: 'hit', side, slot, amount });
  if (fromSide === 'player' && side === 'foe') { state.damageDealt += amount; state.score += amount * 4; }
  if (c.hp <= 0) {
    state[side].board[slot] = null;
    state[side].graveyard += 1;
    logLine(state, `${c.name} is shattered.`);
    state.fx.push({ type: 'death', side, slot, name: c.name });
    if (fromSide === 'player' && side === 'foe') state.score += 25;
  }
}

export function damageHero(state, side, amount, source, fromSide = null) {
  if (amount <= 0) return;
  state[side].life -= amount;
  state.fx.push({ type: 'heroHit', side, amount, source });
  if (fromSide === 'player' && side === 'foe') { state.damageDealt += amount; state.score += amount * 6; }
}

export function healHero(state, side, amount) {
  const h = state[side];
  const healed = Math.min(amount, h.maxLife - h.life);
  h.life += healed;
  if (healed > 0) logLine(state, `${side === 'player' ? 'You recover' : 'Vess recovers'} ${healed} life.`);
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0 && state.player.life <= 0) state.winner = 'draw';
  else if (state.foe.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'foe';
  if (state.winner === 'player') state.score += 200 + state.player.life * 5;
  if (state.winner) state.phase = 'over';
  return state.winner;
}

export function boardPower(heroState) {
  return heroState.board.reduce((sum, c) => sum + (c ? c.atk + c.hp : 0), 0);
}

// Honest staged states for screenshots: real cards placed through the same
// structures the game uses, mid-duel, with both hands and life totals shown.
export function stageShot(state, shot) {
  state.phase = 'play';
  const put = (side, slot, defId, tweak = {}) => {
    const c = makeCard(defId);
    Object.assign(c, tweak);
    c.exhausted = Boolean(tweak.exhausted);
    c.justPlayed = false;
    state[side].board[slot] = c;
    return c;
  };
  const hand = (side, ids) => { state[side].hand = ids.map((id) => makeCard(id)); };

  if (shot === 'play' || shot === 'win' || shot === 'loss') {
    state.turn = 6;
    state.player.life = 17; state.foe.life = 14;
    state.player.maxLanterns = 5; state.player.lanterns = 3;
    state.foe.maxLanterns = 5; state.foe.lanterns = 1;
    put('foe', 0, 'tide-crab');
    put('foe', 1, 'reef-serpent', { hp: 2 });
    put('foe', 2, 'flare-knight', { atk: 5 });
    put('player', 0, 'moss-stag');
    put('player', 1, 'ember-archer');
    put('player', 2, 'briar-golem', { hp: 4 });
    hand('player', ['comet-drake', 'ember-lance', 'star-owl', 'grove-aegis', 'cinder-fox']);
    hand('foe', ['abyss-kraken', 'starfall', 'lantern-sprite', 'moonlit-bargain']);
    state.player.deck = state.player.deck.slice(0, 14);
    state.foe.deck = state.foe.deck.slice(0, 13);
    state.score = 340; state.cardsPlayed = 9; state.damageDealt = 16;
    state.log = [
      'Flare Knight attacks Briar Golem.',
      'You cast Ember Lance.',
      'Captain Vess plays Reef Serpent (3/3).',
      'Moss Stag: you recover 3 life.',
    ];
    state.selectedHand = 1;
    state.targeting = { handIndex: 1 };
  }
  if (shot === 'win') {
    state.foe.life = 0; state.player.life = 11; state.winner = 'player'; state.phase = 'over';
    state.score = 685; state.targeting = null; state.selectedHand = -1;
  }
  if (shot === 'loss') {
    state.player.life = 0; state.foe.life = 9; state.winner = 'foe'; state.phase = 'over';
    state.score = 290; state.targeting = null; state.selectedHand = -1;
  }
  return state;
}
