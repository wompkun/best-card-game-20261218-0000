// Rival AI (three distinct nakhoda) + the player's hint search.
// Both score cards with the same honest heuristic the rules will actually apply.
import { CARD_BY_ID, SUITS } from './config.js';
import { comboFor, playCard, finishRivalTurn, other } from './rules.js';

// The suit the player leans on most — Syahbandar Laras reads exactly this.
export function mostPlayedSuit(state) {
  let best = null; let bestN = 0;
  for (const [suit, n] of Object.entries(state.suitHistory)) {
    if (n > bestN) { best = suit; bestN = n; }
  }
  return best ? { suit: best, count: bestN } : null;
}

function scoreCard(state, who, card) {
  const me = state[who];
  const foe = state[other(who)];
  const combo = comboFor(state, who, card);
  const power = card.value + combo.bonus;
  const hpFrac = me.hp / me.maxHp;
  let score = 0;
  if (card.type === 'attack' || card.type === 'pusaka') {
    score = power * 1.2 + (power >= foe.hp + foe.shield ? 100 : 0);
  } else if (card.type === 'shield') {
    score = power * (hpFrac < 0.45 ? 1.15 : 0.7);
  } else if (card.type === 'sail') {
    score = 4 + card.value * 1.6 + (me.hand.length <= 2 ? 3 : 0);
  } else if (card.type === 'crew') {
    score = Math.min(power, me.maxHp - me.hp) * (hpFrac < 0.6 ? 1.25 : 0.35);
  }
  score += combo.bonus * 1.5 - card.cost * 0.8;
  return score;
}

// One rival decision: index into rival hand, or -1 to stop.
export function chooseRivalCard(state) {
  const style = state.rivalInfo.style;
  const read = style === 'reader' ? mostPlayedSuit(state) : null;
  let bestIdx = -1; let bestScore = 1.5; // threshold: don't waste weak cards
  state.rival.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    if (card.cost > state.rival.wind) return;
    let score = scoreCard(state, 'rival', card);
    if (style === 'aggressive') {
      if (card.type === 'attack' || card.type === 'pusaka') score *= 1.7;
      if (card.type === 'shield' && state.rival.hp > state.rival.maxHp * 0.35) score *= 0.25;
      if (card.type === 'crew') score *= 0.5;
    } else if (style === 'defensive') {
      if (card.type === 'shield') score *= 1.6;
      const combo = comboFor(state, 'rival', card);
      if (combo.suitStreak >= 2 || combo.rising >= 2) score += 6; // waits for tidy combos
      if (card.type === 'attack' && state.rival.shield < 6 && state.rival.hp < state.rival.maxHp * 0.7) score *= 0.6;
    } else if (style === 'reader' && read) {
      // Counter the player's favourite suit: shield up against it, strike with its rival suit.
      if (card.type === 'shield') score += read.count * 1.4;
      if (card.suit === read.suit && (card.type === 'attack' || card.type === 'pusaka')) score += 5;
      if (card.type === 'crew' && state.rival.hp < state.rival.maxHp * 0.55) score *= 1.5;
    }
    score += state.rng() * 1.2; // a little sea-spray unpredictability
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  });
  return bestIdx;
}

// Play the whole rival turn synchronously (render layer paces it for humans).
export function runRivalTurn(state, onPlay) {
  const events = [];
  let guard = 0;
  while (state.screen === 'play' && state.phase === 'rival' && guard++ < 12) {
    const idx = chooseRivalCard(state);
    if (idx < 0) break;
    const ev = playCard(state, 'rival', idx);
    if (!ev) break;
    events.push(ev);
    if (onPlay) onPlay(ev);
  }
  if (state.screen === 'play') finishRivalTurn(state);
  return events;
}

// Hint search: evaluate every playable card in the player's hand, explain the best.
export function hintSearch(state) {
  if (state.screen !== 'play' || state.phase !== 'player') return null;
  let best = null;
  state.player.hand.forEach((id, i) => {
    const card = CARD_BY_ID[id];
    if (card.cost > state.player.wind) return;
    const combo = comboFor(state, 'player', card);
    let score = scoreCard(state, 'player', card);
    // Look one ply deeper: does this unlock a combo for a card still in hand?
    const followUp = state.player.hand.some((otherId, j) => {
      if (j === i) return false;
      const c2 = CARD_BY_ID[otherId];
      return c2.suit === card.suit || c2.value > card.value
        || (card.type === 'sail' && (c2.type === 'attack' || c2.type === 'pusaka'));
    });
    if (followUp) score += 2.5;
    if (!best || score > best.score) best = { handIndex: i, card, combo, score };
  });
  if (!best) {
    state.hint = { handIndex: -1, text: 'Petunjuk: tidak ada kartu terjangkau — akhiri giliran (Enter) dan kumpulkan angin.' };
    return state.hint;
  }
  const c = best.card;
  const why = best.combo.parts.length
    ? `memicu ${best.combo.parts.join(' + ')} (+${best.combo.bonus})`
    : c.type === 'sail' ? 'membuka angin + kartu untuk combo berikutnya'
    : c.type === 'shield' ? 'perisai besar sebelum rival menyerang'
    : c.type === 'crew' ? 'memulihkan lambung yang mulai retak'
    : `serangan ${SUITS[c.suit].name} terkuat yang terjangkau`;
  state.hint = {
    handIndex: best.handIndex,
    text: `Petunjuk nakhoda: mainkan [${best.handIndex + 1}] ${c.name} — ${why}.`,
  };
  return state.hint;
}
