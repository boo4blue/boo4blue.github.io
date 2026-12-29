// Which way the game is shown: tall, sideways, or wide on a computer. Sideways also works when the phone itself does not turn: the page is turned instead,
// and touches are turned back to match.
const W0 = Object.getOwnPropertyDescriptor(window, 'innerWidth')?.get, H0 = Object.getOwnPropertyDescriptor(window, 'innerHeight')?.get, pw = () => W0 ? W0.call(window) : document.documentElement.clientWidth, ph = () => H0 ? H0.call(window) : document.documentElement.clientHeight;
export const screen2 = { want: 'auto', turned: false };
const M = MouseEvent.prototype, cx = Object.getOwnPropertyDescriptor(M, 'clientX').get, cy = Object.getOwnPropertyDescriptor(M, 'clientY').get, box = Element.prototype.getBoundingClientRect;
Object.defineProperty(M, 'clientX', { configurable: true, get() { return screen2.turned ? cy.call(this) : cx.call(this); } });
Object.defineProperty(M, 'clientY', { configurable: true, get() { return screen2.turned ? pw() - cx.call(this) : cy.call(this); } });
Element.prototype.getBoundingClientRect = function () { const r = box.call(this); return screen2.turned ? new DOMRect(r.top, pw() - r.right, r.height, r.width) : r; };
Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => screen2.turned ? ph() : pw() }); Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => screen2.turned ? pw() : ph() });
export function arrange() {
  const b = document.body, s = b.style, t = screen2.turned = screen2.want === 'side' && ph() > pw(), w = innerWidth, h = innerHeight; b.classList.toggle('turned', t); if (t) { s.width = w + 'px'; s.height = h + 'px'; } else s.width = s.height = ''; const land = w > h && h <= 560; b.classList.toggle('land', land); b.classList.toggle('tall', w <= h); b.classList.toggle('wide', !land && w > h); const r = document.documentElement.style; r.setProperty('--vw', w / 100 + 'px'); r.setProperty('--vh', h / 100 + 'px');
}
// tall or sideways, whatever it is not now
export function flip() { screen2.want = innerWidth > innerHeight ? 'auto' : 'side'; if (pw() > ph()) screen2.want = 'auto'; try { localStorage.setItem('god.view', screen2.want); } catch { /* private window */ } arrange(); dispatchEvent(new Event('resize')); return pw() > ph(); }
try { screen2.want = localStorage.getItem('god.view') || 'auto'; } catch { /* private window */ }
arrange(); addEventListener('resize', arrange);
