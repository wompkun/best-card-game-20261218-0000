// Rules: playing cards, the three combo axes, weather modifiers, turn flow, win/loss.
import { CARD_BY_ID, SUITS, SUIT_IDS, BOONS } from './config.js';
import { drawCards, handSize, log, windPerTurn } from './state.js';
import { shuffle } from './rng.js';

export function other(who) { return who === 'player' ? 'rival' : 'player'; }

export function awardFeat(state, id) {
  if (!state.featsDone.has(id)) {
    state.featsDone.add(id);
    log(state, `★ Feat terbuka: ${id}`);
    return true;
  }
  return false;
}

// Combo axes over the cards played this turn (including the candidate last):
//  1. suit streak — same suit as previous cards in a row
//  2. rising tide — strictly ascending values
//  3. gale pair — a sail played earlier this turn empowers an attack/pusaka
export function comboFor(state, who, card) {
  const played = state[who].playedThisTurn.map((id) => CARD_BY_ID[id]);
  const chain = [...played, card];
  let suitStreak = 1;
  for (let i = chain.length - 2; i >= 0 && chain[i].suit === card.suit; i--) suitStreak++;
  let rising = 1;
  for (let i = chain.length - 2; i >= 0 && chain[i].value < chain[i + 1].value; i--) rising++;
  const gale = (card.type === 'attack' || card.type === 'pusaka')
    && played.some((c) => c.type === 'sail');
  const boonBonus = who === 'player' && state.boons.includes('combo') ? 2 : 0;
  let bonus = 0;
  const parts = [];
  if (suitStreak >= 2) { bonus += (suitStreak - 1) * 2 + boonBonus; parts.push(`Rantai ${SUITS[card.suit].name} ×${suitStreak}`); }
  if (rising >= 2) { bonus += (rising - 1) * 2 + boonBonus; parts.push(`Pasang Naik ×${rising}`); }
  if (gale) { bonus += 4 + boonBonus; parts.push('Pasangan Badai ⛵→serang'); }
  return { bonus, parts, suitStreak, rising, gale };
}

function weatherBonus(state, card) {
  if (state.port.id === 'ternate' && card.suit === 'cengkih' && (card.type === 'attack' || card.type === 'pusaka')) return 2;
  if (state.port.id === 'malaka' && card.suit === state.favoredSuit) return 3;
  return 0;
}

export function canPlay(state, who, handIndex) {
  const d = state[who];
  const id = d.hand[handIndex];
  if (!id || state.phase !== who || state.screen !== 'play') return false;
  return CARD_BY_ID[id].cost <= d.wind;
}

function dealDamage(state, targetWho, amount) {
  const t = state[targetWho];
  const blocked = Math.min(t.shield, amount);
  t.shield -= blocked;
  const through = amount - blocked;
  t.hp = Math.max(0, t.hp - through);
  return { blocked, through };
}

// Play hand[handIndex] for `who`. Returns an event summary (also logged).
export function playCard(state, who, handIndex) {
  if (!canPlay(state, who, handIndex)) return null;
  const me = state[who];
  const foe = state[other(who)];
  const card = CARD_BY_ID[me.hand[handIndex]];
  me.hand.splice(handIndex, 1);
  me.discard.push(card.id);
  me.wind -= card.cost;
  const combo = comboFor(state, who, card);
  me.playedThisTurn.push(card.id);
  const wx = weatherBonus(state, card);
  const power = card.value + combo.bonus + wx;
  const ev = { card, combo, power, damage: 0, healed: 0, shieldGained: 0, windGained: 0 };

  if (card.type === 'attack' || card.type === 'pusaka') {
    let dmg = power;
    if (state.port.id === 'batavia') dmg = Math.max(1, dmg + Math.floor(state.rng() * 5) - 2);
    const res = dealDamage(state, other(who), dmg);
    ev.damage = dmg;
    if (card.type === 'pusaka') { me.shield += 4; ev.shieldGained = 4; }
    log(state, `${me.name.split(' — ')[0]}: ${card.name} menyerang ${dmg}${res.blocked ? ` (${res.blocked} ditahan perisai)` : ''}`);
    if (who === 'player') {
      awardFeat(state, 'first-blood');
      state.stats.biggestHit = Math.max(state.stats.biggestHit, dmg);
      if (dmg >= 15) awardFeat(state, 'big-hit');
    }
  } else if (card.type === 'shield') {
    let gain = power;
    if (combo.suitStreak >= 2 && card.suit === 'pala') gain += 1;
    me.shield += gain;
    ev.shieldGained = gain;
    log(state, `${me.name.split(' — ')[0]}: ${card.name} 🛡 +${gain} perisai`);
  } else if (card.type === 'sail') {
    let gain = card.value + (card.suit === 'lada' ? 1 : 0);
    me.wind += gain;
    ev.windGained = gain;
    drawCards(state, who, 1);
    log(state, `${me.name.split(' — ')[0]}: ${card.name} ⛵ +${gain} angin, tarik 1`);
    if (who === 'player') { state.stats.sailsPlayed++; if (state.stats.sailsPlayed >= 8) awardFeat(state, 'sailor'); }
  } else if (card.type === 'crew') {
    let heal = power + (card.suit === 'kayumanis' && combo.suitStreak >= 2 ? 1 : 0);
    const before = me.hp;
    me.hp = Math.min(me.maxHp, me.hp + heal);
    ev.healed = me.hp - before;
    log(state, `${me.name.split(' — ')[0]}: ${card.name} ✚ pulih ${ev.healed}`);
  }

  if (combo.parts.length) {
    state.lastCombo = { who, text: combo.parts.join(' + '), bonus: combo.bonus };
    log(state, `Combo! ${combo.parts.join(' + ')} (+${combo.bonus})`);
    if (who === 'player') {
      if (combo.suitStreak >= 3) awardFeat(state, 'suit-chain');
      if (combo.rising >= 3) awardFeat(state, 'rising-tide');
      if (combo.gale) awardFeat(state, 'gale-pair');
    }
  }
  if (who === 'player') {
    state.suitHistory[card.suit] = (state.suitHistory[card.suit] || 0) + 1;
    state.stats.cardsPlayed++;
    if (card.type === 'pusaka') { state.stats.pusakaPlayed++; if (state.stats.pusakaPlayed >= 3) awardFeat(state, 'pusaka'); }
    state.hint = null;
  }
  checkDuelEnd(state);
  return ev;
}

export function checkDuelEnd(state) {
  if (state.screen !== 'play') return false;
  if (state.rival.hp <= 0) {
    state.phase = 'over';
    const cargoGain = state.endlessWave > 0 ? 60 + state.endlessWave * 25 : state.port.cargo;
    state.cargo += cargoGain;
    if (state.cargo >= 300) awardFeat(state, 'rich');
    if (state.player.hp >= state.player.maxHp) awardFeat(state, 'untouched');
    if (state.player.hp <= 6) awardFeat(state, 'comeback');
    if (state.rivalInfo.id === 'laras') awardFeat(state, 'reader-read');
    if (state.endlessWave >= 3) awardFeat(state, 'endless-3');
    const finalPort = state.endlessWave === 0 && state.portIndex >= 4;
    state.screen = finalPort ? 'campaign-win' : 'win';
    state.message = finalPort
      ? `Jalur rempah terbuka! +${cargoGain} peti dari Malaka.`
      : `${state.rivalInfo.name} mundur dari ${state.port.name}! +${cargoGain} peti rempah.`;
    log(state, state.message);
    return true;
  }
  if (state.player.hp <= 0) {
    state.phase = 'over';
    state.screen = 'loss';
    state.message = `Pinisimu karam di ${state.port.name}. ${state.rivalInfo.name} merebut muatan rempah.`;
    log(state, state.message);
    return true;
  }
  return false;
}

function beginTurn(state, who) {
  const d = state[who];
  d.playedThisTurn = [];
  d.wind = windPerTurn(state, who);
  if (state.port.id === 'banda') d.shield += 2;
  const drawTo = who === 'player' ? handSize(state) : 5;
  const extra = state.port.id === 'makassar' ? 1 : 0;
  drawCards(state, who, Math.max(0, drawTo - d.hand.length) + extra);
  state.phase = who;
}

// Player ends turn -> rival phase (ai.js drives rival plays, then calls finishRivalTurn).
export function endPlayerTurn(state) {
  if (state.screen !== 'play' || state.phase !== 'player') return false;
  state.hint = null;
  beginTurn(state, 'rival');
  return true;
}

export function finishRivalTurn(state) {
  if (state.screen !== 'play') return false;
  state.turn++;
  state.favoredSuit = SUIT_IDS[(SUIT_IDS.indexOf(state.favoredSuit) + 1) % SUIT_IDS.length];
  beginTurn(state, 'player');
  state.message = `Giliran ${state.turn} di ${state.port.name} — ${state.port.weather}.`;
  return true;
}

// Boon draft between ports: three distinct choices, deterministic under the seed.
export function offerBoons(state) {
  const pool = BOONS.filter((b) => !state.boons.includes(b.id) || b.id === 'muatan' || b.id === 'lambung');
  state.boonChoices = shuffle(state.rng, pool).slice(0, 3);
  state.screen = 'boon';
  return state.boonChoices;
}

export function applyBoon(state, boonId) {
  const boon = BOONS.find((b) => b.id === boonId);
  if (!boon) return null;
  if (!state.boons.includes(boonId)) state.boons.push(boonId);
  if (boonId === 'lambung') { state.player.maxHp += 8; state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8); }
  if (boonId === 'muatan') { state.cargo += 120; if (state.cargo >= 300) awardFeat(state, 'rich'); }
  log(state, `Pusaka pelabuhan: ${boon.name}`);
  return boon;
}
