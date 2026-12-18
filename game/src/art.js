// Original SVG emblems drawn in code: one silhouette per creature and spell,
// plus the four suit glyphs. No external images anywhere in the game.

import { SUITS } from './cards.js';

const PATHS = {
  fox: 'M20 78 L34 34 L48 52 L62 30 L76 52 L88 34 L92 78 L74 92 L38 92 Z M44 66 h6 v6 h-6 Z M64 66 h6 v6 h-6 Z',
  sprite: 'M56 14 a10 10 0 1 1 -0.1 0 M38 44 q18 -14 36 0 l6 34 q-24 12 -48 0 Z M30 52 q-16 -6 -20 -22 q16 2 24 14 M82 52 q16 -6 20 -22 q-16 2 -24 14',
  crab: 'M34 58 a22 16 0 1 0 44 0 a22 16 0 1 0 -44 0 M20 44 q-14 -16 -6 -30 q14 6 16 20 M92 44 q14 -16 6 -30 q-14 6 -16 20 M28 78 l-14 12 M42 82 l-8 14 M70 82 l8 14 M84 78 l14 12 M48 52 h5 v5 h-5 Z M60 52 h5 v5 h-5 Z',
  stag: 'M40 96 L46 58 L34 40 M46 58 L62 58 L74 96 M62 58 L78 42 M34 40 L22 24 M34 40 L38 18 M78 42 L92 26 M78 42 L76 18 M46 58 q10 -10 16 0 l-2 16 q-6 6 -12 0 Z',
  archer: 'M34 16 q34 40 0 80 M34 16 L34 96 M34 56 L88 56 M88 56 L74 46 M88 56 L74 66 M52 34 a8 8 0 1 0 0.1 0 M44 48 L64 56 L44 68',
  serpent: 'M18 84 q22 -30 44 -12 q22 16 34 -8 M84 40 q14 -18 4 -30 q-16 8 -14 26 M30 92 q26 -12 52 0 M52 58 h6 v6 h-6 Z',
  owl: 'M32 30 q24 -16 48 0 l4 44 q-28 22 -56 0 Z M44 48 a7 7 0 1 0 0.1 0 M68 48 a7 7 0 1 0 0.1 0 M56 58 l-5 8 h10 Z M40 84 l-4 12 M72 84 l4 12',
  golem: 'M36 34 h40 l8 30 -8 32 H36 L28 64 Z M44 52 h8 v8 h-8 Z M62 52 h8 v8 h-8 Z M28 48 L12 70 M84 48 L100 70 M44 34 q12 -18 24 0',
  knight: 'M56 12 L76 24 v26 q0 30 -20 44 q-20 -14 -20 -44 V24 Z M56 30 v44 M42 44 h28 M56 18 v8',
  kraken: 'M30 52 a26 24 0 0 1 52 0 l4 14 q-30 10 -60 0 Z M34 70 q-4 18 -14 24 M48 74 q0 18 -8 26 M64 74 q0 18 8 26 M78 70 q4 18 14 24 M46 50 h6 v6 h-6 Z M62 50 h6 v6 h-6 Z',
  drake: 'M22 78 q10 -34 40 -44 l10 -18 8 16 q18 4 22 20 l-22 6 q2 18 -12 30 q-24 12 -46 -10 Z M66 40 h6 v6 h-6 Z M36 62 q14 8 30 2',
  treant: 'M56 98 L52 62 M52 62 L30 40 M52 62 L78 38 M52 74 L34 62 M54 76 L76 64 M30 40 q-14 -20 6 -28 q8 -14 24 -8 q18 -6 24 10 q16 8 6 24 q-4 14 -22 12 l-24 2 q-16 0 -14 -12 Z',
  lance: 'M24 88 L76 24 M76 24 L62 28 M76 24 L72 40 M40 62 q-12 2 -18 14 q12 -2 18 -14 M58 44 q-12 2 -18 14 q12 -2 18 -14',
  renewal: 'M14 66 q12 -14 24 0 q12 14 24 0 q12 -14 24 0 M14 86 q12 -14 24 0 q12 14 24 0 q12 -14 24 0 M56 18 q14 20 14 30 a14 14 0 1 1 -28 0 q0 -10 14 -30 Z',
  aegis: 'M56 12 L86 24 v28 q0 30 -30 46 q-30 -16 -30 -46 V24 Z M56 30 q10 14 10 22 a10 10 0 1 1 -20 0 q0 -8 10 -22 Z',
  starfall: 'M56 12 l6 18 19 1 -15 12 5 19 -15 -11 -15 11 5 -19 -15 -12 19 -1 Z M24 78 l4 10 M88 78 l-4 10 M56 84 v14',
  bargain: 'M72 16 a38 38 0 1 0 16 52 a30 30 0 1 1 -16 -52 Z M34 30 l3 8 8 1 -6 5 2 8 -7 -5 -7 5 2 -8 -6 -5 8 -1 Z',
};

const GLYPHS = {
  flame: 'M12 2 q7 8 7 13 a7 7 0 1 1 -14 0 q0 -5 7 -13 Z',
  wave: 'M2 10 q5 -6 10 0 q5 6 10 0 M2 17 q5 -6 10 0 q5 6 10 0',
  leaf: 'M20 3 q1 14 -9 18 q-8 3 -9 -3 q-1 -13 18 -15 Z M5 19 q5 -8 12 -13',
  star: 'M12 2 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1 Z',
};

export function suitGlyph(suit, size = 16) {
  const s = SUITS[suit];
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPHS[s.glyph]}" fill="${s.color}" stroke="${s.deep}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
}

export function cardArt(card) {
  const s = SUITS[card.suit];
  const d = PATHS[card.art] || PATHS.sprite;
  return `<svg class="card-art" viewBox="0 16 112 80" aria-hidden="true">
    <defs><radialGradient id="g-${card.uid}" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="${s.color}" stop-opacity="0.95"/>
      <stop offset="62%" stop-color="${s.deep}"/>
      <stop offset="100%" stop-color="#10182e"/>
    </radialGradient></defs>
    <rect width="112" height="112" fill="url(#g-${card.uid})"/>
    <circle cx="88" cy="22" r="11" fill="#ffe9b8" opacity="0.85"/>
    <path d="M0 94 q18 -10 36 0 q18 10 36 0 q18 -10 40 0 V112 H0 Z" fill="#0b1226" opacity="0.55"/>
    <path d="${d}" fill="none" stroke="#fff7e0" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function heroPortrait(side) {
  const foe = side === 'foe';
  const body = foe
    ? 'M60 18 l14 22 -10 8 h-8 l-10 -8 Z M38 108 q4 -42 22 -50 q18 8 22 50 Z M46 40 h6 v6 h-6 Z M68 40 h6 v6 h-6 Z M24 70 q-12 -26 4 -44 M96 70 q12 -26 -4 -44'
    : 'M60 14 a16 16 0 1 0 0.1 0 M36 108 q6 -44 24 -50 q18 6 24 50 Z M86 30 v52 M78 30 h16 M86 44 a8 8 0 1 0 0.1 0';
  return `<svg class="portrait" viewBox="0 0 120 112" aria-hidden="true">
    <rect width="120" height="112" fill="${foe ? '#3a1530' : '#123a4a'}"/>
    <circle cx="60" cy="52" r="40" fill="${foe ? '#ff7a3c' : '#2fb7c9'}" opacity="0.28"/>
    <path d="${body}" fill="none" stroke="#ffe9b8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

export function cardBack() {
  return `<svg class="card-back-art" viewBox="0 0 112 156" aria-hidden="true">
    <rect width="112" height="156" fill="#1b2450"/>
    <rect x="7" y="7" width="98" height="142" rx="9" fill="none" stroke="#d9a441" stroke-width="2.5"/>
    <circle cx="56" cy="66" r="27" fill="none" stroke="#ffe9b8" stroke-width="3"/>
    <path d="M56 42 q14 16 14 26 a14 14 0 1 1 -28 0 q0 -10 14 -26 Z" fill="#ff7a3c"/>
    <path d="M24 122 q10 -9 20 0 q10 9 20 0 q10 -9 20 0" fill="none" stroke="#2fb7c9" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}
