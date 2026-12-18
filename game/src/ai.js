// Captain Vess, the opponent. She reads the board before every move:
// lethal first, then removal, then the best creature she can afford, then
// attacks that trade up or go for the hero when the lane is clear.

import { attack, attackTargets, canAttack, canPlay, legalTargets, needsTarget, playCard } from './engine.js';

// One decision at a time; main.js calls this until it returns null.
export function foeNextAction(state) {
  if (state.winner || state.active !== 'foe') return null;
  const play = choosePlay(state);
  if (play) return { kind: 'play', ...play };
  const atk = chooseAttack(state);
  if (atk) return { kind: 'attack', ...atk };
  return null;
}

export function applyFoeAction(state, action) {
  if (action.kind === 'play') return playCard(state, 'foe', action.handIndex, -1, action.target);
  return attack(state, 'foe', action.slot, action.target);
}

function choosePlay(state) {
  const foe = state.foe;
  let best = null;
  foe.hand.forEach((card, handIndex) => {
    if (!canPlay(state, 'foe', handIndex)) return;
    let value = card.cost * 2;
    let target = null;
    if (card.kind === 'creature') {
      value += card.atk + card.hp;
      if (card.ability === 'guard') value += 3;
      if (card.ability === 'rush') value += 2;
      if (card.ability === 'surge') value += 2;
      if (card.ability === 'mend' && foe.life < foe.maxLife - 2) value += 3;
      if (card.ability === 'kindle') value += foe.board.filter(Boolean).length * 2;
    } else if (card.spell === 'lance') {
      const targets = legalTargets(state, 'foe', card);
      const kill = targets.find((t) => !t.hero && t.side === 'player'
        && state.player.board[t.slot].hp <= 3 && !state.player.board[t.slot].shieldUp);
      if (state.player.life <= 3) { target = { side: 'player', hero: true }; value += 100; }
      else if (kill) { target = kill; value += 8 + state.player.board[kill.slot].atk; }
      else if (state.player.board.some(Boolean)) {
        const biggest = state.player.board
          .map((c, slot) => ({ c, slot })).filter((x) => x.c)
          .sort((a, b) => b.c.atk - a.c.atk)[0];
        target = { side: 'player', slot: biggest.slot };
        value += 3;
      } else return;
    } else if (card.spell === 'starfall') {
      const hits = state.player.board.filter(Boolean);
      if (!hits.length) return;
      value += hits.reduce((s, c) => s + (c.hp <= 2 ? 6 : 2), 0);
    } else if (card.spell === 'renewal') {
      if (foe.life > foe.maxLife - 4) value -= 4;
      value += 4;
    } else if (card.spell === 'aegis') {
      const ally = foe.board.map((c, slot) => ({ c, slot })).filter((x) => x.c)
        .sort((a, b) => b.c.atk - a.c.atk)[0];
      if (!ally) return;
      target = { side: 'foe', slot: ally.slot };
      value += 4;
    } else if (card.spell === 'bargain') {
      if (foe.life <= 4) return;
      value += 5;
    }
    if (needsTarget(card) && !target) return;
    // Hold cheap cards a little when lanterns are plentiful and board is full-ish.
    if (!best || value > best.value) best = { handIndex, target, value };
  });
  return best;
}

function chooseAttack(state) {
  const targets = attackTargets(state, 'foe');
  let best = null;
  state.foe.board.forEach((c, slot) => {
    if (!c || !canAttack(state, 'foe', slot)) return;
    for (const target of targets) {
      let value = 0;
      if (target.hero) {
        value = c.atk * 3;
        if (c.atk >= state.player.life) value += 1000;
        // Race when ahead on board or the player is low.
        if (state.player.life <= 10) value += 6;
      } else {
        const defender = state.player.board[target.slot];
        const kills = !defender.shieldUp && c.atk >= defender.hp;
        const dies = defender.atk >= c.hp && !c.shieldUp;
        value = (kills ? 10 + defender.atk * 2 : 2) - (dies ? c.atk + c.hp : 0);
        if (defender.ability === 'guard') value += 4;
        if (kills && !dies) value += 8;
      }
      if (!best || value > best.value) best = { slot, target, value };
    }
  });
  return best;
}
