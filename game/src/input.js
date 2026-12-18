// Keyboard + mouse wiring. Mouse clicks are attached by render.js via data-action;
// this module owns the keyboard map: 1-7 play card, Enter/Space end turn or confirm,
// H hint, R restart campaign, E endless (on victory), Esc back to title.
export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '7') { handlers.playCard(Number(k) - 1); return; }
    if (k === 'enter' || k === ' ') { e.preventDefault(); handlers.confirm(); return; }
    if (k === 'h') { handlers.hint(); return; }
    if (k === 'r') { handlers.restart(); return; }
    if (k === 'e') { handlers.endless(); return; }
    if (k === 'escape') { handlers.title(); }
  });
}
