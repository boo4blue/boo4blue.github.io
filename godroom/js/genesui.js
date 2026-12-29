// The Genes and resistances panel: opened from the More menu, numbers update while it is open.
const $ = s => document.querySelector(s);
export class GenesUI {
  constructor(ui) {
    this.ui = ui; const g = this.g = ui.g, b = document.createElement('button'); b.className = 'flat'; b.textContent = 'Genes and resistances'; b.onclick = () => { ui.menu?.(false); this.open(); }; $('#more')?.prepend(b);
    const P = this.P = document.createElement('div'); P.id = 'genes'; P.hidden = true; P.innerHTML = '<div class="gbox"><button class="gx">Close</button><div class="gbody"></div></div>'; document.body.append(P);
    P.querySelector('.gx').onclick = () => this.close(); P.onclick = e => { if (e.target === P) this.close(); }; void g;
  }
  open() { this.ui.drawer?.(null); this.P.hidden = false; this.fill(); clearInterval(this.iv); this.iv = setInterval(() => this.fill(), 1000); }
  close() { this.P.hidden = true; clearInterval(this.iv); }
  fill() { const b = this.P.querySelector('.gbody'), h = this.g.genes.panel(); if (b.dataset.h !== h) { b.innerHTML = h; b.dataset.h = h; } }
}
