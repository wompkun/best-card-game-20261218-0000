import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, SUIT_IDS, PORTS, RIVALS, FEATS } from '../game/src/config.js';
import { createGame, startCampaign, startDuel } from '../game/src/state.js';
import { playCard, comboFor, endPlayerTurn, checkDuelEnd } from '../game/src/rules.js';
import { chooseRivalCard, runRivalTurn, hintSearch, mostPlayedSuit } from '../game/src/ai.js';
import { CARD_BY_ID } from '../game/src/config.js';

test('deck: 44 unique named cards, 11 per suit, readable values', () => {
  assert.equal(CARDS.length, 44);
  assert.equal(new Set(CARDS.map((c) => c.id)).size, 44);
  assert.equal(new Set(CARDS.map((c) => c.name)).size, 44);
  for (const suit of SUIT_IDS) assert.equal(CARDS.filter((c) => c.suit === suit).length, 11);
  for (const c of CARDS) {
    assert.ok(c.value >= 2 && c.value <= 14, c.id);
    assert.ok(c.cost >= 0 && c.cost <= 3, c.id);
    assert.ok(c.text.length > 5);
  }
  assert.equal(PORTS.length, 5);
  assert.equal(RIVALS.length, 3);
  assert.equal(FEATS.length, 12);
});

test('seed determinism: same seed deals identical hands and decks', () => {
  const a = startCampaign(createGame(7));
  const b = startCampaign(createGame(7));
  assert.deepEqual(a.player.hand, b.player.hand);
  assert.deepEqual(a.rival.hand, b.rival.hand);
  assert.deepEqual(a.player.deck, b.player.deck);
  const c = startCampaign(createGame(8));
  assert.notDeepEqual(a.player.hand, c.player.hand);
});

test('combo axes: suit streak, rising tide, gale pair', () => {
  const s = startCampaign(createGame(7));
  s.player.wind = 9;
  s.player.hand = ['lada-1', 'cengkih-3', 'cengkih-4', 'cengkih-2']; // sail, then 5,7,11 cengkih
  playCard(s, 'player', 0); // sail
  const ev1 = playCard(s, 'player', 0); // cengkih 5 after sail = gale
  assert.equal(ev1.combo.gale, true);
  const ev2 = playCard(s, 'player', 0); // cengkih 7: streak 2 + rising 2
  assert.equal(ev2.combo.suitStreak, 2);
  assert.ok(ev2.combo.bonus >= 4);
  const next = comboFor(s, 'player', CARD_BY_ID[s.player.hand[0]]);
  assert.equal(next.suitStreak, 3);
  assert.ok(s.featsDone.has('gale-pair'));
});

test('damage respects shield; win and loss screens reachable', () => {
  const s = startCampaign(createGame(3));
  s.player.wind = 9;
  s.rival.shield = 100; s.rival.hp = 5;
  s.player.hand = ['cengkih-2'];
  playCard(s, 'player', 0);
  assert.equal(s.rival.hp, 5); // fully blocked
  s.rival.shield = 0; s.player.hand = ['cengkih-2']; s.player.wind = 9;
  playCard(s, 'player', 0);
  assert.equal(s.screen, 'win');
  assert.ok(s.cargo > 0);

  const t = startCampaign(createGame(3));
  t.player.hp = 0;
  assert.equal(checkDuelEnd(t), true);
  assert.equal(t.screen, 'loss');

  const u = startCampaign(createGame(3));
  u.portIndex = 4; startDuel(u);
  u.rival.hp = 0; checkDuelEnd(u);
  assert.equal(u.screen, 'campaign-win');
});

test('AI makes only legal moves and rival turn returns control', () => {
  for (const seed of [1, 7, 42, 99]) {
    const s = startCampaign(createGame(seed));
    assert.equal(endPlayerTurn(s), true);
    const windBefore = s.rival.wind;
    const idx = chooseRivalCard(s);
    if (idx >= 0) assert.ok(CARD_BY_ID[s.rival.hand[idx]].cost <= windBefore);
    const events = runRivalTurn(s);
    assert.ok(Array.isArray(events));
    if (s.screen === 'play') {
      assert.equal(s.phase, 'player');
      assert.equal(s.turn, 2);
      assert.ok(s.player.hand.length >= 5);
    }
  }
});

test('reader rival studies most-played suit; hint search explains a legal card', () => {
  const s = startCampaign(createGame(7));
  s.suitHistory = { kayumanis: 9, cengkih: 2 };
  assert.equal(mostPlayedSuit(s).suit, 'kayumanis');
  s.player.wind = 3;
  const hint = hintSearch(s);
  assert.ok(hint.text.includes('Petunjuk'));
  if (hint.handIndex >= 0) assert.ok(CARD_BY_ID[s.player.hand[hint.handIndex]].cost <= 3);
});

test('full simulated duel terminates with a winner', () => {
  const s = startCampaign(createGame(11));
  let guard = 0;
  while (s.screen === 'play' && guard++ < 200) {
    // greedy player: hint card, else end turn
    const hint = hintSearch(s);
    if (hint && hint.handIndex >= 0 && s.player.wind > 0) playCard(s, 'player', hint.handIndex);
    else if (endPlayerTurn(s)) runRivalTurn(s);
    if (s.phase === 'player' && s.player.hand.every((id) => CARD_BY_ID[id].cost > s.player.wind)) {
      if (endPlayerTurn(s)) runRivalTurn(s);
    }
  }
  assert.ok(['win', 'loss', 'campaign-win'].includes(s.screen), `screen=${s.screen} guard=${guard}`);
});
