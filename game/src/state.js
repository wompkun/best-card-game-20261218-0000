// Game state creation and port/duel setup. Pure data + setup; rules mutate it.
import { CARDS, PORTS, RIVALS, PLAYER, SUIT_IDS } from './config.js';
import { makeRng, shuffle } from './rng.js';

function duelist(name, maxHp) {
  return {
    name, hp: maxHp, maxHp, shield: 0, wind: 0,
    hand: [], deck: [], discard: [],
    playedThisTurn: [], // card ids, in order — combo axes read this
  };
}

export function freshDeck(rng) {
  return shuffle(rng, CARDS.map((c) => c.id));
}

export function createGame(seed = 7) {
  const rng = makeRng(seed);
  const state = {
    seed, rng,
    screen: 'title', // title | play | boon | win | loss | campaign-win
    portIndex: 0,
    endlessWave: 0,
    turn: 1,
    phase: 'player', // player | rival | over
    player: duelist(PLAYER.name, PLAYER.maxHp),
    rival: duelist('', 26),
    rivalInfo: RIVALS[0],
    port: PORTS[0],
    favoredSuit: SUIT_IDS[0],
    cargo: 0,
    boons: [],
    featsDone: new Set(),
    stats: { pusakaPlayed: 0, sailsPlayed: 0, biggestHit: 0, cardsPlayed: 0 },
    suitHistory: {}, // suit -> count, the reader rival studies this
    log: [],
    hint: null, // { handIndex, text } from hint search
    lastCombo: null,
    message: '',
    boonChoices: [],
  };
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}

export function drawCards(state, who, n) {
  const d = state[who];
  for (let i = 0; i < n; i++) {
    if (d.deck.length === 0) {
      if (d.discard.length === 0) return;
      d.deck = shuffle(state.rng, d.discard);
      d.discard = [];
    }
    d.hand.push(d.deck.pop());
  }
}

export function handSize(state) {
  return PLAYER.handSize + (state.boons.includes('tangan') ? 1 : 0);
}

export function windPerTurn(state, who) {
  let wind = PLAYER.windPerTurn;
  if (state.port.id === 'batavia') wind += 1;
  if (who === 'player' && state.boons.includes('angin')) wind += 1;
  return wind;
}

// Start (or restart) the duel at the current port / endless wave.
export function startDuel(state) {
  const endless = state.endlessWave > 0;
  const port = endless ? PORTS[state.endlessWave % PORTS.length] : PORTS[state.portIndex];
  state.port = port;
  state.rivalInfo = RIVALS[endless ? state.endlessWave % RIVALS.length : port.rival];
  const rivalHp = endless ? 30 + state.endlessWave * 8 : port.rivalHp;

  const keepHp = state.player.hp;
  const keepMax = state.player.maxHp;
  state.player = duelist(PLAYER.name, keepMax);
  state.player.hp = Math.min(keepMax, Math.max(1, keepHp));
  if (state.boons.includes('perisai')) state.player.shield = 10;
  state.rival = duelist(state.rivalInfo.name, rivalHp);
  state.player.deck = freshDeck(state.rng);
  state.rival.deck = freshDeck(state.rng);
  state.turn = 1;
  state.phase = 'player';
  state.screen = 'play';
  state.hint = null;
  state.lastCombo = null;
  state.favoredSuit = SUIT_IDS[Math.floor(state.rng() * SUIT_IDS.length)];
  drawCards(state, 'player', handSize(state));
  drawCards(state, 'rival', PLAYER.handSize);
  state.player.wind = windPerTurn(state, 'player');
  state.message = endless
    ? `Endless Monsoon gelombang ${state.endlessWave} — ${state.rivalInfo.name} di ${port.name}!`
    : `Tiba di ${port.name}. ${state.rivalInfo.name} menghadang jalur rempah!`;
  log(state, state.message);
  return state;
}

export function startCampaign(state) {
  state.portIndex = 0;
  state.endlessWave = 0;
  state.cargo = 0;
  state.boons = [];
  state.featsDone = new Set();
  state.stats = { pusakaPlayed: 0, sailsPlayed: 0, biggestHit: 0, cardsPlayed: 0 };
  state.suitHistory = {};
  state.log = [];
  state.player = duelist(PLAYER.name, PLAYER.maxHp);
  return startDuel(state);
}
