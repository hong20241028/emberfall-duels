// Emberfall Duels — input, turn flow and the opponent's paced moves.
// Rules live in engine.js, Captain Vess in ai.js, the table in render.js.

import { seededRng } from './cards.js';
import {
  attack, canAttack, canPlay, checkWinner, needsTarget, newDuel,
  playCard, stageShot, startTurn,
} from './engine.js';
import { applyFoeAction, foeNextAction } from './ai.js';
import { render } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const ui = { help: false, muted: false, toast: '' };
let toastTimer = 0;
let state = freshState('standard');

function freshState(difficulty) {
  const s = newDuel(shot ? seededRng(seed) : Math.random, difficulty);
  if (shot === 'title') s.phase = 'title';
  else if (shot) stageShot(s, shot);
  return s;
}

function draw() {
  app.innerHTML = render(state, ui);
  const last = state.log[0];
  if (last) status.textContent = last;
  // Machine-readable state for automated play-testing.
  app.dataset.phase = state.phase;
  app.dataset.turn = String(state.turn);
  app.dataset.active = state.active;
  app.dataset.playerLife = String(state.player.life);
  app.dataset.foeLife = String(state.foe.life);
  app.dataset.winner = state.winner || '';
  app.dataset.hand = String(state.player.hand.length);
  app.dataset.lanterns = String(state.player.lanterns);
}

function toast(message) {
  ui.toast = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = ''; draw(); }, 2600);
  draw();
}

function clearSelection() {
  state.selectedHand = -1;
  state.selectedAttacker = -1;
  state.targeting = null;
}

function afterAction(events = []) {
  for (const e of events) {
    if (e.type === 'summon') sfx.play();
    if (e.type === 'spell' || e.type === 'starfall' || e.type === 'blast') sfx.spell();
    if (e.type === 'attack') sfx.attack();
  }
  for (const fx of state.fx.splice(0)) {
    if (fx.type === 'death') sfx.death();
    else if (fx.type === 'hit' || fx.type === 'heroHit') sfx.hit();
  }
  checkWinner(state);
  if (state.winner === 'player') sfx.win();
  if (state.winner === 'foe') sfx.lose();
  draw();
}

function startDuel() {
  const difficulty = state.difficulty;
  state = newDuel(Math.random, difficulty);
  state.phase = 'play';
  state.player.lanterns = 1;
  state.player.maxLanterns = 1;
  clearSelection();
  sfx.turn();
  draw();
}

function endPlayerTurn() {
  if (state.busy || state.active !== 'player' || state.winner) return;
  clearSelection();
  state.busy = true;
  startTurn(state, 'foe');
  sfx.turn();
  draw();
  setTimeout(foeStep, 650);
}

function foeStep() {
  if (state.winner) { state.busy = false; afterAction(); return; }
  const action = foeNextAction(state);
  if (!action) {
    state.turn += 1;
    startTurn(state, 'player');
    state.busy = false;
    clearSelection();
    sfx.turn();
    afterAction();
    return;
  }
  const result = applyFoeAction(state, action);
  afterAction(result ? result.events : []);
  setTimeout(foeStep, state.winner ? 350 : 780);
}

function onHand(index) {
  if (state.busy || state.active !== 'player' || state.phase !== 'play') return;
  const card = state.player.hand[index];
  if (!card) return;
  if (!canPlay(state, 'player', index)) {
    sfx.error();
    toast(card.cost > state.player.lanterns
      ? `${card.name} costs ${card.cost} lanterns — you have ${state.player.lanterns} lit.`
      : card.kind === 'creature'
        ? 'Your board is full — attack or wait for a slot to open.'
        : `${card.name} has no legal target right now.`);
    return;
  }
  state.selectedAttacker = -1;
  if (needsTarget(card)) {
    state.selectedHand = index;
    state.targeting = { handIndex: index };
    sfx.select();
    draw();
    return;
  }
  if (card.kind === 'spell') {
    // Instant spells cast on a confirming second click.
    if (state.selectedHand === index) {
      const result = playCard(state, 'player', index);
      clearSelection();
      afterAction(result ? result.events : []);
    } else {
      state.selectedHand = index;
      state.targeting = null;
      sfx.select();
      draw();
    }
    return;
  }
  state.selectedHand = state.selectedHand === index ? -1 : index;
  state.targeting = null;
  sfx.select();
  draw();
}

function onSlot(side, slot) {
  if (side !== 'player' || state.selectedHand < 0 || state.busy) return;
  const card = state.player.hand[state.selectedHand];
  if (!card || card.kind !== 'creature') return;
  const result = playCard(state, 'player', state.selectedHand, slot);
  clearSelection();
  afterAction(result ? result.events : []);
}

function resolveTarget(target) {
  if (state.targeting) {
    const result = playCard(state, 'player', state.targeting.handIndex, -1, target);
    if (result) { clearSelection(); afterAction(result.events); return true; }
    sfx.error();
    return false;
  }
  if (state.selectedAttacker >= 0) {
    const result = attack(state, 'player', state.selectedAttacker, target);
    if (result) { clearSelection(); afterAction(result.events); return true; }
    sfx.error();
    toast('That target is protected — a Guard creature must be attacked first.');
    return false;
  }
  return false;
}

function onBoard(side, slot) {
  if (state.busy || state.phase !== 'play') return;
  if (resolveTarget({ side, slot })) return;
  if (side === 'player') {
    if (canAttack(state, 'player', slot)) {
      state.selectedAttacker = state.selectedAttacker === slot ? -1 : slot;
      state.selectedHand = -1;
      state.targeting = null;
      sfx.select();
      draw();
    } else if (state.player.board[slot]) {
      const c = state.player.board[slot];
      sfx.error();
      toast(c.justPlayed && c.ability !== 'rush'
        ? `${c.name} just arrived — it can attack next turn (Rush creatures strike at once).`
        : `${c.name} has already attacked this turn.`);
    }
  }
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'start' || action === 'again') startDuel();
  else if (action === 'title') { state = freshState(state.difficulty); state.phase = 'title'; draw(); }
  else if (action === 'difficulty') { state.difficulty = el.dataset.value; sfx.select(); draw(); }
  else if (action === 'restart') startDuel();
  else if (action === 'help') { ui.help = true; draw(); }
  else if (action === 'close-help') { ui.help = false; draw(); }
  else if (action === 'mute') { ui.muted = !isMuted(); setMuted(ui.muted); draw(); }
  else if (action === 'end') endPlayerTurn();
  else if (action === 'hand') onHand(Number(el.dataset.index));
  else if (action === 'slot') onSlot(el.dataset.side, Number(el.dataset.slot));
  else if (action === 'board') onBoard(el.dataset.side, Number(el.dataset.slot));
  else if (action === 'hero') {
    if (!resolveTarget({ side: el.dataset.side, hero: true }) && el.dataset.side === 'foe' && !state.busy) {
      toast('Select a glowing creature first, then click Captain Vess to attack her.');
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { clearSelection(); ui.help = false; draw(); return; }
  if (event.key === 'm' || event.key === 'M') { ui.muted = !isMuted(); setMuted(ui.muted); draw(); return; }
  if (event.key === 'h' || event.key === 'H') { ui.help = !ui.help; draw(); return; }
  if (state.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) { startDuel(); return; }
  if (state.phase === 'over' && event.key === 'Enter') { startDuel(); return; }
  if (state.phase !== 'play' || state.busy) return;
  if (event.key === 'e' || event.key === 'E') { endPlayerTurn(); return; }
  const n = Number(event.key);
  if (n >= 1 && n <= 7 && state.player.hand[n - 1]) onHand(n - 1);
});

draw();
