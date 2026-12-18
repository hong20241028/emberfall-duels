// Card catalogue for Emberfall Duels: four lantern suits, creatures with
// readable attack / health, and spells whose cost is printed on every card.
// Every name, emblem and rule here is original to this game.

export const SUITS = {
  ember: { label: 'Ember', color: '#ff7a3c', deep: '#8a2c12', glyph: 'flame' },
  tide:  { label: 'Tide',  color: '#2fb7c9', deep: '#0d4a63', glyph: 'wave' },
  grove: { label: 'Grove', color: '#7ac74f', deep: '#2c5a1e', glyph: 'leaf' },
  star:  { label: 'Star',  color: '#b78cff', deep: '#472b7a', glyph: 'star' },
};

// ability: rush | shield | guard | pierce | thorns | surge | mend | kindle
export const CARD_DEFS = [
  { id: 'cinder-fox',      name: 'Cinder Fox',      suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, ability: 'rush',   text: 'Rush — can attack at once.', art: 'fox' },
  { id: 'lantern-sprite',  name: 'Lantern Sprite',  suit: 'star',  kind: 'creature', cost: 1, atk: 1, hp: 2, ability: 'surge',  text: 'Surge — draw a card when played.', art: 'sprite' },
  { id: 'tide-crab',       name: 'Tide Crab',       suit: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 4, ability: 'guard',  text: 'Guard — enemies must attack this first.', art: 'crab' },
  { id: 'moss-stag',       name: 'Moss Stag',       suit: 'grove', kind: 'creature', cost: 2, atk: 2, hp: 3, ability: 'mend',   text: 'Mend — restore 3 life when played.', art: 'stag' },
  { id: 'ember-archer',    name: 'Ember Archer',    suit: 'ember', kind: 'creature', cost: 3, atk: 3, hp: 2, ability: 'pierce', text: 'Pierce — excess damage hits the hero.', art: 'archer' },
  { id: 'reef-serpent',    name: 'Reef Serpent',    suit: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 3, ability: 'thorns', text: 'Thorns — attackers take 1 damage.', art: 'serpent' },
  { id: 'star-owl',        name: 'Star Owl',        suit: 'star',  kind: 'creature', cost: 3, atk: 2, hp: 4, ability: 'surge',  text: 'Surge — draw a card when played.', art: 'owl' },
  { id: 'briar-golem',     name: 'Briar Golem',     suit: 'grove', kind: 'creature', cost: 4, atk: 3, hp: 6, ability: 'shield', text: 'Shield — ignores the first damage.', art: 'golem' },
  { id: 'flare-knight',    name: 'Flare Knight',    suit: 'ember', kind: 'creature', cost: 4, atk: 4, hp: 4, ability: 'kindle', text: 'Kindle — your other creatures gain +1 attack.', art: 'knight' },
  { id: 'abyss-kraken',    name: 'Abyss Kraken',    suit: 'tide',  kind: 'creature', cost: 5, atk: 5, hp: 6, ability: 'guard',  text: 'Guard — enemies must attack this first.', art: 'kraken' },
  { id: 'comet-drake',     name: 'Comet Drake',     suit: 'star',  kind: 'creature', cost: 5, atk: 6, hp: 4, ability: 'rush',   text: 'Rush — can attack at once.', art: 'drake' },
  { id: 'elder-treant',    name: 'Elder Treant',    suit: 'grove', kind: 'creature', cost: 6, atk: 6, hp: 8, ability: 'shield', text: 'Shield — ignores the first damage.', art: 'treant' },
  { id: 'ember-lance',     name: 'Ember Lance',     suit: 'ember', kind: 'spell', cost: 2, spell: 'lance',   text: 'Deal 3 damage to any creature or hero.', art: 'lance' },
  { id: 'tide-renewal',    name: 'Tide Renewal',    suit: 'tide',  kind: 'spell', cost: 2, spell: 'renewal', text: 'Restore 5 life and draw a card.', art: 'renewal' },
  { id: 'grove-aegis',     name: 'Grove Aegis',     suit: 'grove', kind: 'spell', cost: 1, spell: 'aegis',   text: 'Give a friendly creature +0/+3 and Shield.', art: 'aegis' },
  { id: 'starfall',        name: 'Starfall',        suit: 'star',  kind: 'spell', cost: 4, spell: 'starfall', text: 'Deal 2 damage to every enemy creature.', art: 'starfall' },
  { id: 'moonlit-bargain', name: 'Moonlit Bargain', suit: 'star',  kind: 'spell', cost: 1, spell: 'bargain', text: 'Draw 2 cards. Lose 2 life.', art: 'bargain' },
];

export const DEF_BY_ID = Object.fromEntries(CARD_DEFS.map((d) => [d.id, d]));

// A 26-card deck: cheap openers, mid-game trades, two finishers, five spells.
export const DECK_RECIPE = [
  ['cinder-fox', 2], ['lantern-sprite', 2], ['tide-crab', 2], ['moss-stag', 2],
  ['ember-archer', 2], ['reef-serpent', 2], ['star-owl', 2], ['briar-golem', 2],
  ['flare-knight', 1], ['abyss-kraken', 1], ['comet-drake', 1], ['elder-treant', 1],
  ['ember-lance', 2], ['tide-renewal', 1], ['grove-aegis', 1],
  ['starfall', 1], ['moonlit-bargain', 1],
];

let uid = 0;
export function makeCard(defId) {
  const def = DEF_BY_ID[defId];
  uid += 1;
  return {
    uid, defId, name: def.name, suit: def.suit, kind: def.kind, cost: def.cost,
    atk: def.atk ?? 0, hp: def.hp ?? 0, maxHp: def.hp ?? 0,
    ability: def.ability ?? null, spell: def.spell ?? null,
    text: def.text, art: def.art,
    shieldUp: def.ability === 'shield', exhausted: true, justPlayed: false,
  };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of DECK_RECIPE) {
    for (let i = 0; i < copies; i += 1) deck.push(makeCard(id));
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Deterministic RNG so screenshot scenes and tests are reproducible.
export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
