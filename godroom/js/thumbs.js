// Little pictures for the cards, drawn from the real models a few at a time so opening a tab never freezes the phone.
import * as THREE from 'three';
import { V } from './math.js';
const N = 120;
export class Thumbs {
  constructor(g) { this.g = g; this.done = new Map(); this.wait = []; }
  // draw(canvas, key, parts, tilt): from memory if it was drawn before
  want(canvas, key, parts, tilt) { const d = this.done.get(key); if (d) { canvas.getContext('2d').putImageData(d, 0, 0); return; } this.wait.push({ canvas, key, parts, tilt }); if (!this.busy) { this.busy = 1; requestAnimationFrame(() => this.some()); } }
  drop() { this.wait = []; }
  setup() { const g = this.g, sc = this.sc = new THREE.Scene(); this.rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }); this.cam = new THREE.PerspectiveCamera(28, 1, .01, 30); sc.environment = g.env.scene.environment; sc.add(new THREE.HemisphereLight('#fff', '#888', 1.6)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(2, 4, 3); sc.add(l); this.buf = new Uint8Array(N * N * 4); }
  some() { if (!this.sc) this.setup(); const t = performance.now(); let n = 0; while (this.wait.length && (n < 1 || performance.now() - t < 9)) { const w = this.wait.shift(); if (w.canvas.isConnected) this.one(w); n++; } if (this.wait.length) requestAnimationFrame(() => this.some()); else this.busy = 0; }
  one({ canvas, key, parts, tilt }) {
    const g = this.g, R = g.env.renderer, { sc, cam, rt, buf } = this, gr = typeof parts === 'function' ? parts() : g.objects.dress(parts); if (tilt) gr.rotation.z = tilt; sc.add(gr); const bx = new THREE.Box3().setFromObject(gr), c = bx.getCenter(V()), s = bx.getSize(V()).length(); cam.position.copy(c).add(V(.75, .5, 1).normalize().multiplyScalar(s * 1.85)); cam.lookAt(c); const a = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearAlpha(0); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, N, N, buf); R.setRenderTarget(null); R.setClearAlpha(a); const x = canvas.getContext('2d'), im = x.createImageData(N, N); for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const p = (y * N + i) * 4, q = ((N - 1 - y) * N + i) * 4; for (let k = 0; k < 3; k++) im.data[p + k] = 255 * Math.min(1, (buf[q + k] / 255) ** .4545); im.data[p + 3] = buf[q + 3]; } x.putImageData(im, 0, 0); this.done.set(key, im); sc.remove(gr); gr.traverse(m => m.geometry?.dispose());
  }
}
