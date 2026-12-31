import { sonarEstallido, sonarSubida } from "./sonido.js?v=8";

// Pólvora: cohetes que suben y estallan en forma de corazón, o en rueda con corazones en las puntas.
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const azar = (a, b) => a + Math.random() * (b - a), uno = (l) => l[Math.floor(Math.random() * l.length)];
const COLORES = [["#ffe3a3", "#e0b04a"], ["#fff3d9", "#f0c96f"], ["#ffc2bd", "#e8505b"], ["#ffe3a3", "#e8505b"]];

// Puntos repartidos parejo sobre el contorno de un corazón de radio 1.
function contorno(n) {
  const c = [], largo = [0];
  for (let i = 0; i <= 400; i++) {
    const a = i / 400 * Math.PI * 2;
    c.push([Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 - .1]);
    if (i) largo.push(largo[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
  }
  return Array.from({ length: n }, (_, k) => c[largo.findIndex((l) => l >= largo[400] * k / n)]);
}
const AFUERA = contorno(46), MEDIO = contorno(24), ADENTRO = contorno(12);

function estrella(x, cx, cy, r, puntas, hondo) {
  x.beginPath();
  for (let i = 0; i < puntas * 2; i++) { const a = i * Math.PI / puntas - Math.PI / 2, q = i % 2 ? r * hondo : r; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); }
  x.closePath(); x.fill();
}
function corazon(x, cx, cy, s) {
  x.beginPath(); x.moveTo(cx, cy + s);
  x.bezierCurveTo(cx - s * 1.9, cy - s * .3, cx - s, cy - s * 1.5, cx, cy - s * .45);
  x.bezierCurveTo(cx + s, cy - s * 1.5, cx + s * 1.9, cy - s * .3, cx, cy + s); x.fill();
}

export class Polvora {
  constructor(canvas, { noche } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.noche = noche; // noche(): 0 a 1, cuánto se ven las estrellas
    this.cohetes = []; this.estallidos = []; this.activa = false; this.proximo = 0; this.antes = 0; this.turno = 0; this.sucio = false;
    this.medir(); addEventListener("resize", () => this.medir());
    requestAnimationFrame((t) => this.paso(t));
  }
  medir() {
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (!W || (W === this.W && H === this.H)) return;
    const nuevo = W !== this.W; this.W = W; this.H = H;
    this.canvas.width = W * d; this.canvas.height = H * d; this.ctx.setTransform(d, 0, 0, d, 0, 0);
    if (nuevo && this.noche) this.estrellas = Array.from({ length: 58 }, () => {
      const lado = Math.random() < .5 ? 0 : 1, q = Math.random() ** 1.8 * .42; // más tupidas hacia los bordes
      return { x: (lado ? 1 - q : q) * W, y: Math.random(), r: azar(1.5, 6.5), f: azar(0, 6.3), v: azar(.6, 1.8) };
    });
  }
  lanzar(x = azar(.2, .8) * this.W, y = (Math.random() < .68 ? azar(.13, .27) : azar(.85, .9)) * this.H, opciones) {
    if (quieto) return;
    if (opciones?.v !== 0) sonarSubida(x / this.W, opciones?.v);
    this.cohetes.push({ x0: x + azar(-1, 1) * Math.min(90, this.W * .22), y0: this.H + 20, x, y, t: 0, dura: azar(.85, 1.1), opciones });
  }
  estallar(x, y, { tipo, radio, v = 1 } = {}) {
    if (quieto) return;
    if (v) sonarEstallido(x / this.W, v);
    if (!tipo) tipo = this.turno++ % 3 === 2 ? "rueda" : "corazon";
    const R = radio || Math.min(this.W * .34, 190) * azar(.72, 1), [claro, fuerte] = uno(COLORES), ps = [];
    const sumar = (dx, dy, s, color, cola) => ps.push({ dx: dx * R, dy: dy * R, s, color, cola, f: azar(0, 6.3) });
    if (tipo === "corazon") {
      AFUERA.forEach(([a, b], i) => sumar(a, b, i % 2 ? 5.5 : 7.5, fuerte, .42));
      MEDIO.forEach(([a, b]) => sumar(a * .66, b * .66, 3.2, claro, .3));
      ADENTRO.forEach(([a, b]) => sumar(a * .32, b * .32, 2.6, "#fff6e2", .4));
    } else {
      for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; sumar(Math.cos(a) * .9, Math.sin(a) * .9, 6, fuerte, .5); sumar(Math.cos(a + .17) * .56, Math.sin(a + .17) * .56, 3.8, claro, .45); }
    }
    this.estallidos.push({ x, y, t: 0, ps, tipo, k: Math.min(1.15, .55 + R / 260) });
  }
  paso(t) {
    const dt = Math.min(.04, (t - this.antes) / 1000), { ctx, W, H } = this; this.antes = t;
    requestAnimationFrame((q) => this.paso(q));
    const n = this.noche ? this.noche() : 0;
    if (this.activa && t > this.proximo && !document.hidden) { this.lanzar(undefined, undefined, { v: Math.random() < .5 ? .4 : 0 }); this.proximo = t + azar(1050, 1700); }
    if (n <= 0 && !this.cohetes.length && !this.estallidos.length) { if (this.sucio) { ctx.clearRect(0, 0, W, H); this.sucio = false; } return; }
    ctx.clearRect(0, 0, W, H); this.sucio = true;

    if (n > 0) for (const e of this.estrellas) {
      ctx.globalAlpha = n * (quieto ? .7 : .35 + .5 * (.5 + .5 * Math.sin(t / 1000 * e.v + e.f)));
      ctx.fillStyle = "#ffe9c2"; estrella(ctx, e.x, e.y * H, e.r, 4, .16);
    }

    this.cohetes = this.cohetes.filter((c) => {
      c.t += dt / c.dura; const en = (q) => { const e = 1 - (1 - q) ** 2; return [c.x0 + (c.x - c.x0) * e ** 1.6, c.y0 + (c.y - c.y0) * e]; };
      if (c.t >= 1) { this.estallar(c.x, c.y, c.opciones); return false; }
      ctx.strokeStyle = "#f3cf85"; ctx.lineCap = "butt";
      for (let i = 0; i < 10; i++) {
        const [ax, ay] = en(Math.max(0, c.t - i * .028)), [bx, by] = en(Math.max(0, c.t - (i + 1) * .028));
        ctx.globalAlpha = (1 - i / 10) * .95; ctx.lineWidth = 3.2 * (1 - i / 10) + .3; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
      return true;
    });

    this.estallidos = this.estallidos.filter((e) => {
      e.t += dt; if (e.t > 2.7) return false;
      const s = Math.min(1, e.t / 1.05), abre = 1 - (1 - s) ** 3.4, cola = Math.max(0, 1 - (1 - Math.max(0, s - .3)) ** 1.9), cae = 26 * Math.max(0, e.t - .5) ** 2;
      const vida = e.t < 1.35 ? 1 : 1 - (e.t - 1.35) / 1.35;
      if (e.t < .22) { ctx.globalAlpha = 1 - e.t / .22; ctx.fillStyle = "#fffaf0"; estrella(ctx, e.x, e.y, 34 * e.k, 8, .4); }
      for (const p of e.ps) {
        const hx = e.x + p.dx * abre, hy = e.y + p.dy * abre + cae, q = Math.max(cola * .97, abre - p.cola), bx = e.x + p.dx * q, by = e.y + p.dy * q + cae;
        const L = Math.hypot(hx - bx, hy - by) || 1, g = p.s * .2 * e.k, nx = -(hy - by) / L * g, ny = (hx - bx) / L * g;
        ctx.fillStyle = p.color; ctx.globalAlpha = vida * .8;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(hx + nx, hy + ny); ctx.lineTo(hx - nx, hy - ny); ctx.fill();
        const brillo = e.t > 1 ? .75 + .25 * Math.sin(e.t * 15 + p.f) : 1;
        ctx.globalAlpha = vida * brillo; const r = p.s * e.k * (.5 + .5 * Math.min(1, e.t * 4)) * (.6 + .4 * vida);
        e.tipo === "rueda" ? corazon(ctx, hx, hy, r) : estrella(ctx, hx, hy, r, p.s > 4 ? 8 : 4, p.s > 4 ? .42 : .3);
      }
      return true;
    });
    ctx.globalAlpha = 1;
  }
}
