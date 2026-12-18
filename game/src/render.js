// DOM rendering: the whole duel table, big readable cards, overlays for every screen.
import { CARD_BY_ID, SUITS, PORTS, FEATS, BOONS } from './config.js';
import { mostPlayedSuit } from './ai.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const cls = ['card', `suit-${card.suit}`, opts.small ? 'small' : '', opts.playable ? 'playable' : '',
    opts.hinted ? 'hinted' : '', opts.dim ? 'dim' : ''].join(' ');
  const pips = '≋'.repeat(card.cost) || '· gratis ·';
  return `<button class="${cls}" style="--suit:${suit.color};--suit-dark:${suit.dark}"
      ${opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : 'disabled'}
      aria-label="${esc(card.name)}">
    <span class="card-top"><span class="card-value">${card.value}</span>
      <span class="card-shape">${suit.shape}</span>
      <span class="card-cost" title="Biaya angin">${card.cost}≋</span></span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-suit">${suit.shape} ${suit.name} · ${card.typeLabel}</span>
    <span class="card-text">${esc(card.text)}</span>
    <span class="card-foot">${opts.key ? `<b>[${opts.key}]</b> ` : ''}${pips}</span>
  </button>`;
}

function hpBar(d, label) {
  const pct = Math.max(0, Math.round((d.hp / d.maxHp) * 100));
  return `<div class="hpwrap"><div class="hplabel">${label} <b>${d.hp}/${d.maxHp}</b>
    ${d.shield > 0 ? `<span class="shieldchip">🛡 ${d.shield}</span>` : ''}</div>
    <div class="hpbar"><div class="hpfill ${pct <= 30 ? 'low' : ''}" style="width:${pct}%"></div></div></div>`;
}

function routeHtml(state) {
  return PORTS.map((p, i) => {
    const cls = state.endlessWave > 0 ? 'done' : i < state.portIndex ? 'done' : i === state.portIndex ? 'now' : '';
    return `<span class="port ${cls}">${i + 1}. ${p.name}</span>`;
  }).join('<span class="route-arrow">➜</span>');
}

function featsHtml(state) {
  return FEATS.map((f) => `<span class="feat ${state.featsDone.has(f.id) ? 'done' : ''}" title="${esc(f.text)}">${state.featsDone.has(f.id) ? '★' : '☆'} ${esc(f.name)}</span>`).join('');
}

function boonsHtml(state) {
  if (!state.boons.length) return '<span class="muted">belum ada pusaka pelabuhan</span>';
  return state.boons.map((id) => {
    const b = BOONS.find((x) => x.id === id);
    return `<span class="boonchip" title="${esc(b.text)}">${b.icon} ${esc(b.name)}</span>`;
  }).join('');
}

function tableHtml(state) {
  const rival = state.rivalInfo;
  const read = rival.style === 'reader' ? mostPlayedSuit(state) : null;
  const rivalHand = state.rival.hand.map((id) => cardHtml(CARD_BY_ID[id], { small: true })).join('');
  const playerHand = state.player.hand.map((id, i) => {
    const card = CARD_BY_ID[id];
    const playable = state.phase === 'player' && card.cost <= state.player.wind;
    return cardHtml(card, {
      playable, dim: !playable, key: i + 1, index: i,
      action: playable ? 'play' : '', hinted: state.hint && state.hint.handIndex === i,
    });
  }).join('');
  const combo = state.lastCombo
    ? `<div class="combo-meter">⚡ COMBO ${esc(state.lastCombo.text)} <b>+${state.lastCombo.bonus}</b></div>`
    : '<div class="combo-meter idle">Combo: rantai suit · pasang naik · layar→serang</div>';
  return `
  <header class="topbar">
    <div class="logo">⛵ ARUS REMPAH</div>
    <nav class="route">${routeHtml(state)}${state.endlessWave ? `<span class="port now">🌊 Endless ${state.endlessWave}</span>` : ''}</nav>
    <div class="cargo">🧺 <b>${state.cargo}</b> peti rempah · ★ ${state.featsDone.size}/12 feats</div>
  </header>

  <section class="rival-zone">
    <div class="captain rival-captain">
      <div class="face">${rival.face}</div>
      <div><div class="cap-name">${esc(rival.name)}</div>
      <div class="cap-title">${esc(rival.title)}</div>
      ${hpBar(state.rival, '❤ Rival')}</div>
    </div>
    <div class="rival-hand"><div class="hand-label">Tangan lawan (terbaca — waspadai!)</div>
      <div class="hand-row small-row">${rivalHand || '<span class="muted">tangan kosong</span>'}</div></div>
    <div class="weather"><div class="weather-icon">${state.port.weatherIcon}</div>
      <div><b>${esc(state.port.name)} — ${esc(state.port.weather)}</b><br>${esc(state.port.modifier)}
      ${state.port.id === 'malaka' ? `<br>Suit unggulan: <b style="color:${SUITS[state.favoredSuit].color}">${SUITS[state.favoredSuit].shape} ${SUITS[state.favoredSuit].name}</b>` : ''}
      ${read ? `<br><span class="readwarn">👁 Laras membaca: kamu sering main ${SUITS[read.suit].shape} ${SUITS[read.suit].name} (${read.count}×) — counter disiapkan!</span>` : ''}
      </div></div>
  </section>

  <section class="lane">
    <div class="lane-left">
      <div class="message">${esc(state.message)}</div>
      ${state.hint ? `<div class="hintline">💡 ${esc(state.hint.text)}</div>` : ''}
      <div class="log">${state.log.slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    </div>
    <div class="lane-right">${combo}
      <div class="turnbox">Giliran <b>${state.turn}</b> · ${state.phase === 'player' ? 'giliranmu' : state.phase === 'rival' ? 'rival bergerak…' : 'duel selesai'}</div>
    </div>
  </section>

  <section class="player-zone">
    <div class="captain player-captain">
      <div class="face">🧭</div>
      <div><div class="cap-name">Kamu — Nakhoda Pinisi</div>
      ${hpBar(state.player, '❤ Kamu')}
      <div class="wind">≋ Angin: <b>${state.player.wind}</b></div>
      <div class="boons">${boonsHtml(state)}</div></div>
    </div>
    <div class="player-hand"><div class="hand-label">Tanganmu — klik kartu atau tekan 1–${Math.max(1, state.player.hand.length)}</div>
      <div class="hand-row">${playerHand || '<span class="muted">tangan kosong — akhiri giliran</span>'}</div></div>
    <div class="controls">
      <button class="bigbtn primary" data-action="end" ${state.phase !== 'player' ? 'disabled' : ''}>Akhiri Giliran ⏎</button>
      <button class="bigbtn" data-action="hint">💡 Petunjuk [H]</button>
      <button class="bigbtn ghost" data-action="restart">↻ Ulang [R]</button>
    </div>
  </section>
  <footer class="feats">${featsHtml(state)}</footer>`;
}

function overlayHtml(state) {
  if (state.screen === 'title') {
    return `<div class="overlay title-screen">
      <div class="title-ship">⛵</div>
      <h1>ARUS REMPAH</h1>
      <p class="subtitle">Spice-Route Card Duel — duel kartu nakhoda di jalur rempah Nusantara</p>
      <p class="depth">44 kartu rempah bernama · 5 pelabuhan campaign · 3 rival nakhoda (agresif, tembok combo, pembaca suit-mu)<br>
      4 suit warna+bentuk · combo 3 sumbu · cuaca monsun tiap pelabuhan · draft pusaka · 12 feats · Endless Monsoon</p>
      <div class="suit-legend">${Object.values(SUITS).map((s) => `<span style="--suit:${s.color}"><b>${s.shape} ${s.name}</b><small>${s.trait}</small></span>`).join('')}</div>
      <p class="howto">Klik kartu / tekan <b>1–7</b> untuk bermain · <b>Enter</b> akhiri giliran · <b>H</b> petunjuk pencarian · <b>R</b> ulang<br>
      Banda Neira ➜ Ternate ➜ Makassar ➜ Batavia ➜ Malaka — rebut jalur rempah dari para nakhoda rival!</p>
      <button class="bigbtn primary huge" data-action="start">⛵ Berlayar! (Enter)</button>
    </div>`;
  }
  if (state.screen === 'boon') {
    return `<div class="overlay"><h2>🏆 ${esc(state.port.name)} direbut!</h2>
      <p>${esc(state.message)}</p><p>Pilih satu pusaka pelabuhan sebelum berlayar ke pelabuhan berikutnya:</p>
      <div class="boon-choices">${state.boonChoices.map((b, i) => `
        <button class="boon-card" data-action="boon" data-index="${i}">
          <span class="boon-icon">${b.icon}</span><b>${esc(b.name)}</b><span>${esc(b.text)}</span><small>tekan ${i + 1}</small>
        </button>`).join('')}</div></div>`;
  }
  if (state.screen === 'win') {
    return `<div class="overlay"><h2>🏆 Menang di ${esc(state.port.name)}!</h2>
      <p>${esc(state.message)}</p>
      <p>🧺 ${state.cargo} peti rempah · ★ ${state.featsDone.size}/12 feats · ❤ nyawa ${state.player.hp}/${state.player.maxHp}</p>
      <button class="bigbtn primary huge" data-action="next">Lanjut berlayar ⏎</button></div>`;
  }
  if (state.screen === 'campaign-win') {
    return `<div class="overlay win-screen"><div class="title-ship">👑</div>
      <h2>JALUR REMPAH TERBUKA!</h2>
      <p>${esc(state.message)}</p>
      <p class="depth">5 pelabuhan direbut · 🧺 ${state.cargo} peti rempah · ★ ${state.featsDone.size}/12 feats<br>
      Serangan terbesar ${state.stats.biggestHit} · ${state.stats.cardsPlayed} kartu dimainkan · pusaka: ${state.boons.length}</p>
      <div class="feats center">${featsHtml(state)}</div>
      <button class="bigbtn primary huge" data-action="endless">🌊 Endless Monsoon [E]</button>
      <button class="bigbtn huge" data-action="restart">↻ Campaign baru [R]</button></div>`;
  }
  if (state.screen === 'loss') {
    return `<div class="overlay loss-screen"><div class="title-ship">🌊</div>
      <h2>KAPALMU KARAM</h2>
      <p>${esc(state.message)}</p>
      <p>🧺 ${state.cargo} peti rempah terkumpul · ★ ${state.featsDone.size}/12 feats · sampai di ${esc(state.port.name)}</p>
      <button class="bigbtn primary huge" data-action="restart">↻ Berlayar lagi [R]</button>
      <button class="bigbtn huge" data-action="title">Judul [Esc]</button></div>`;
  }
  return '';
}

export function render(root, state) {
  const showTable = state.screen !== 'title';
  root.innerHTML = `${showTable ? tableHtml(state) : ''}${overlayHtml(state)}`;
}
