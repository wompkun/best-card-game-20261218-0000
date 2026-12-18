// ARUS REMPAH entry point: wires state, rules, AI, rendering, input and sound.
import { createGame, startCampaign, startDuel } from './state.js';
import { playCard, endPlayerTurn, finishRivalTurn, offerBoons, applyBoon } from './rules.js';
import { chooseRivalCard, hintSearch } from './ai.js';
import { render } from './render.js';
import { bindKeyboard } from './input.js';
import { sfx } from './audio.js';
import { applyShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let state = createGame(seed);
if (shot) applyShot(state, shot);

function draw() { render(root, state); }

function soundFor(ev) {
  if (!ev) return;
  if (ev.combo.parts.length) sfx.combo();
  else if (ev.card.type === 'attack' || ev.card.type === 'pusaka') sfx.attack();
  else if (ev.card.type === 'shield') sfx.shield();
  else if (ev.card.type === 'sail') sfx.sail();
  else if (ev.card.type === 'crew') sfx.heal();
  else sfx.play();
}

function afterDuelEnd() {
  if (state.screen === 'campaign-win' || state.screen === 'win') sfx.win();
  if (state.screen === 'loss') sfx.loss();
}

// Rival plays one card at a time so the player can read the telegraphed hand.
function rivalStep() {
  if (state.screen !== 'play' || state.phase !== 'rival') { draw(); afterDuelEnd(); return; }
  const idx = chooseRivalCard(state);
  if (idx < 0) { finishRivalTurn(state); draw(); return; }
  const ev = playCard(state, 'rival', idx);
  soundFor(ev);
  draw();
  if (state.screen !== 'play') { afterDuelEnd(); return; }
  setTimeout(rivalStep, 750);
}

const handlers = {
  playCard(i) {
    if (state.screen === 'boon') { handlers.boon(i); return; }
    if (state.screen !== 'play' || state.phase !== 'player') return;
    const ev = playCard(state, 'player', i);
    if (ev) { soundFor(ev); draw(); afterDuelEnd(); }
  },
  confirm() {
    if (state.screen === 'title') { startCampaign(state); sfx.sail(); draw(); return; }
    if (state.screen === 'win' && state.endlessWave > 0) { handlers.endless(); return; }
    if (state.screen === 'win') { offerBoons(state); draw(); return; }
    if (state.screen === 'campaign-win') { handlers.endless(); return; }
    if (state.screen === 'loss') { handlers.restart(); return; }
    if (state.screen === 'play' && state.phase === 'player') {
      if (endPlayerTurn(state)) { sfx.click(); draw(); setTimeout(rivalStep, 450); }
    }
  },
  hint() {
    if (state.screen === 'play' && state.phase === 'player') { hintSearch(state); sfx.click(); draw(); }
  },
  restart() { state = createGame(seed + Math.floor(Math.random() * 100000)); startCampaign(state); sfx.sail(); draw(); },
  title() { state.screen = 'title'; draw(); },
  endless() {
    if (state.screen !== 'campaign-win' && state.screen !== 'win') return;
    state.endlessWave = state.endlessWave > 0 ? state.endlessWave + 1 : 1;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 12);
    startDuel(state); sfx.sail(); draw();
  },
  boon(i) {
    const choice = state.boonChoices[i];
    if (!choice) return;
    applyBoon(state, choice.id);
    state.portIndex = Math.min(4, state.portIndex + 1);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
    startDuel(state);
    sfx.heal();
    draw();
  },
};

root.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;
  const index = Number(btn.dataset.index || 0);
  if (action === 'play') handlers.playCard(index);
  else if (action === 'end') handlers.confirm();
  else if (action === 'hint') handlers.hint();
  else if (action === 'restart') handlers.restart();
  else if (action === 'start') handlers.confirm();
  else if (action === 'next') handlers.confirm();
  else if (action === 'boon') handlers.boon(index);
  else if (action === 'endless') handlers.endless();
  else if (action === 'title') handlers.title();
});

bindKeyboard(handlers);
draw();
