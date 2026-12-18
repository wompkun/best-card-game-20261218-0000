// Deterministic screenshot states: ?shot=title|play|deep|win|loss&seed=7
// Builds real game states through the real rules/AI where practical, then poses the table.
import { startCampaign, startDuel, log } from './state.js';
import { playCard, endPlayerTurn, applyBoon } from './rules.js';
import { runRivalTurn, hintSearch } from './ai.js';

function setHand(state, who, ids) {
  state[who].hand = ids.slice();
}

export function applyShot(state, shot) {
  if (shot === 'title') { state.screen = 'title'; return state; }
  startCampaign(state);

  if (shot === 'play') {
    // Port 2 (Ternate) mid-duel: some damage both ways, a combo on the meter, hint showing.
    state.portIndex = 1;
    state.cargo = 40;
    state.boons = ['combo'];
    startDuel(state);
    state.turn = 4;
    state.player.hp = 24; state.player.shield = 6; state.player.wind = 4;
    state.rival.hp = 19; state.rival.shield = 4;
    setHand(state, 'rival', ['cengkih-1', 'cengkih-3', 'pala-7', 'lada-3', 'kayumanis-4']);
    setHand(state, 'player', ['lada-1', 'cengkih-4', 'cengkih-2', 'pala-1', 'kayumanis-1', 'lada-9']);
    state.suitHistory = { cengkih: 4, lada: 2, pala: 1 };
    state.lastCombo = { who: 'player', text: 'Rantai Cengkih ×2 + Pasang Naik ×2', bonus: 6 };
    state.message = 'Giliran 4 di Ternate — Abu Gunung Api. Kartu Cengkih ▲ menyerang +2!';
    state.log = [];
    log(state, 'Kapten Rara Api: Tusuk Keris Laut menyerang 5 (ditahan perisai)');
    log(state, 'Combo! Rantai Cengkih ×2 + Pasang Naik ×2 (+6)');
    log(state, 'Kamu: Hujan Panah Bara menyerang 13');
    hintSearch(state);
    return state;
  }

  if (shot === 'deep') {
    // Final port (Malaka) late game: reader rival, low HP both sides, boons + feats earned.
    state.portIndex = 4;
    state.cargo = 285;
    state.boons = ['lambung', 'angin', 'combo', 'perisai'];
    state.player.maxHp = 40;
    startDuel(state);
    state.turn = 9;
    state.player.hp = 11; state.player.shield = 9; state.player.wind = 5;
    state.rival.hp = 14; state.rival.shield = 7;
    state.favoredSuit = 'kayumanis';
    setHand(state, 'rival', ['kayumanis-11', 'pala-2', 'kayumanis-3', 'lada-11', 'pala-6']);
    setHand(state, 'player', ['lada-2', 'kayumanis-5', 'kayumanis-9', 'cengkih-5', 'pala-5', 'kayumanis-2']);
    state.suitHistory = { kayumanis: 9, cengkih: 5, lada: 4, pala: 3 };
    state.featsDone = new Set(['first-blood', 'suit-chain', 'rising-tide', 'gale-pair', 'big-hit', 'pusaka', 'sailor']);
    state.stats = { pusakaPlayed: 4, sailsPlayed: 9, biggestHit: 19, cardsPlayed: 41 };
    state.lastCombo = { who: 'player', text: 'Pasangan Badai ⛵→serang + Rantai Kayu Manis ×2', bonus: 12 };
    state.message = 'Giliran 9 di Malaka — Selat Berkabut. Satu combo lagi bisa membuka jalur rempah!';
    state.log = [];
    log(state, '👁 Syahbandar Laras memasang counter Kayu Manis ■');
    log(state, 'Combo! Pasangan Badai ⛵→serang + Rantai Kayu Manis ×2 (+12)');
    log(state, 'Kamu: Pusaka Tongkat Nakhoda menyerang 19');
    hintSearch(state);
    return state;
  }

  if (shot === 'win') {
    state.portIndex = 4;
    state.cargo = 415;
    state.boons = ['lambung', 'angin', 'combo', 'perisai', 'tangan'];
    state.player.maxHp = 40; state.player.hp = 17;
    startDuel(state);
    state.player.hp = 17;
    state.rival.hp = 0;
    state.featsDone = new Set(['first-blood', 'suit-chain', 'rising-tide', 'gale-pair', 'big-hit',
      'comeback', 'pusaka', 'sailor', 'reader-read', 'rich']);
    state.stats = { pusakaPlayed: 6, sailsPlayed: 11, biggestHit: 21, cardsPlayed: 58 };
    state.phase = 'over';
    state.screen = 'campaign-win';
    state.message = 'Jalur rempah terbuka! +130 peti dari Malaka. Syahbandar Laras mengakui nakhoda baru Selat Malaka.';
    return state;
  }

  if (shot === 'loss') {
    state.portIndex = 2;
    state.cargo = 95;
    startDuel(state);
    state.player.hp = 0;
    state.phase = 'over';
    state.screen = 'loss';
    state.message = 'Pinisimu karam di Makassar. Nakhoda Bimo Karang merebut muatan rempah.';
    return state;
  }

  return state;
}

// A scripted real-rules exchange, used by tests to prove shot states stay legal.
export function scriptedExchange(state) {
  startCampaign(state);
  const idx = state.player.hand.findIndex((id) => id.startsWith('lada'));
  if (idx >= 0) playCard(state, 'player', idx);
  if (state.screen === 'play' && endPlayerTurn(state)) runRivalTurn(state);
  applyBoon(state, 'muatan');
  return state;
}
