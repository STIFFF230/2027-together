// Dibuja un tejido punto por punto. Cada celda de la cuadrícula es un punto en "V".
const COLOR = { ".": "#b3202e", c: "#f8eedc", g: "#14463a", p: "#f3a9a4" };
const FONDO = "#74121f";
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

const CORAZON = [".cc.cc.", "ccccccc", "ccccccc", ".ccccc.", "..ccc..", "...c..."];
const PINO = ["....g....", "...ggg...", "..ggggg..", "...ggg...", "..ggggg..", ".ggggggg.", "..ggggg..", ".ggggggg.", "ggggggggg", "....c...."];
const COPO = ["....c....", ".c..c..c.", "..c.c.c..", "...ccc...", "ccccccccc", "...ccc...", "..c.c.c..", ".c..c..c.", "....c...."];
const DIENTES = ["c...", "cc.c", "cccc"], DIENTES_INV = ["cccc", "cc.c", "c..."];
const PUNTOS = ["p.", ".p"];
const LISO = ["."];
const CIFRAS = {
  0: [".ccc.", "cc.cc", "cc.cc", "cc.cc", "cc.cc", "cc.cc", "cc.cc", "cc.cc", ".ccc."],
  1: ["..cc.", ".ccc.", "cccc.", "..cc.", "..cc.", "..cc.", "..cc.", "..cc.", "ccccc"],
  2: [".ccc.", "cc.cc", "...cc", "...cc", "..cc.", ".cc..", "cc...", "cc...", "ccccc"],
  3: ["cccc.", "...cc", "...cc", "...cc", ".ccc.", "...cc", "...cc", "...cc", "cccc."],
  4: ["cc.cc", "cc.cc", "cc.cc", "cc.cc", "ccccc", "...cc", "...cc", "...cc", "...cc"],
  5: ["ccccc", "cc...", "cc...", "cccc.", "...cc", "...cc", "...cc", "cc.cc", ".ccc."],
  6: [".ccc.", "cc.cc", "cc...", "cc...", "cccc.", "cc.cc", "cc.cc", "cc.cc", ".ccc."],
  7: ["ccccc", "...cc", "...cc", "..cc.", "..cc.", "..cc.", ".cc..", ".cc..", ".cc.."],
  8: [".ccc.", "cc.cc", "cc.cc", "cc.cc", ".ccc.", "cc.cc", "cc.cc", "cc.cc", ".ccc."],
  9: [".ccc.", "cc.cc", "cc.cc", "cc.cc", ".cccc", "...cc", "...cc", "cc.cc", ".ccc."],
};
const GRANDE = {
  2: [".cccccc.", "cccccccc", "ccc..ccc", ".....ccc", ".....ccc", "....cccc", "...cccc.", "..cccc..", ".cccc...", "cccc....", "cccccccc", "cccccccc"],
  0: [".cccccc.", "cccccccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "ccc..ccc", "cccccccc", ".cccccc."],
  7: ["cccccccc", "cccccccc", ".....ccc", ".....ccc", "....ccc.", "....ccc.", "...ccc..", "...ccc..", "..ccc...", "..ccc...", ".ccc....", ".ccc...."],
};
const LETRAS = { T: ["ccc", ".c.", ".c.", ".c.", ".c."], O: ["ccc", "c.c", "c.c", "c.c", "ccc"], G: ["ccc", "c..", "c.c", "c.c", "ccc"], E: ["ccc", "c..", "cc.", "c..", "ccc"], H: ["c.c", "c.c", "ccc", "c.c", "c.c"], R: ["cc.", "c.c", "cc.", "c.c", "c.c"] };

const doble = (m) => m.flatMap((f) => { const x = [...f].map((c) => c + c).join(""); return [x, x]; });
// Le suma un punto de borde a un motivo, para que el corazón crezca al latir.
const engordar = (m) => Array.from({ length: m.length + 2 }, (_, f) => Array.from({ length: m[0].length + 2 }, (_, c) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (m[f - 1 + a]?.[c - 1 + b] ?? ".") !== ".") ? "c" : ".").join(""));
const pintar = (m, a, b) => m.map((f) => f.replaceAll(a, b));

export class Tejido {
  constructor(canvas, medidas) { this.canvas = canvas; this.medidas = medidas; this.ctx = canvas.getContext("2d"); this.medir(); }

  medir() {
    const { medidas: fijo } = this, W = this.W = fijo?.W ?? this.canvas.clientWidth, H = this.H = fijo?.H ?? this.canvas.clientHeight;
    const d = this.d = fijo ? 1 : Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(W * d); this.canvas.height = Math.round(H * d);
    this.cw = fijo?.cw ?? Math.max(7, Math.min(W / 43, H / 78, 15)); this.rh = this.cw * 0.84;
    this.cols = Math.ceil(W / this.cw); if (this.cols % 2 === 0) this.cols++;
    this.filas = Math.ceil(H / this.rh); this.x0 = (W - this.cols * this.cw) / 2;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.puntos = Object.fromEntries(Object.entries(COLOR).map(([k, c]) => [k, this.#punto(c)]));
    this.malla = null;
  }

  #punto(color) {
    const { cw, rh, d } = this, c = document.createElement("canvas");
    c.width = Math.ceil(cw * d); c.height = Math.ceil(rh * 1.5 * d);
    const x = c.getContext("2d"); x.scale(d, d);
    for (const s of [-1, 1]) {
      x.save(); x.translate(cw / 2 + s * cw * 0.235, rh * 0.68); x.rotate(s * 0.42);
      x.beginPath(); x.ellipse(0, 0, cw * 0.225, rh * 0.68, 0, 0, 6.3); x.fillStyle = color; x.fill();
      x.beginPath(); x.ellipse(-cw * 0.06, 0, cw * 0.05, rh * 0.42, 0, 0, 6.3); x.fillStyle = "#ffffff2b"; x.fill();
      x.restore();
    }
    return c;
  }

  vacia() { return Array.from({ length: this.filas }, () => Array(this.cols).fill(".")); }
  poner(m, motivo, fila, col) {
    motivo.forEach((f, i) => [...f].forEach((c, j) => { if (c !== "." && m[fila + i]?.[col + j] !== undefined) m[fila + i][col + j] = c; }));
  }
  centrar(m, motivo, fila) { this.poner(m, motivo, fila, Math.round((this.cols - motivo[0].length) / 2)); }
  // Repite un motivo a lo ancho, siempre con uno en el centro.
  franja(m, motivo, fila, paso = motivo[0].length) {
    const w = motivo[0].length, c = Math.round((this.cols - w) / 2);
    for (let x = c - Math.ceil(c / paso) * paso; x < this.cols; x += paso) this.poner(m, motivo, fila, x);
  }
  // Apila franjas desde un borde (dir 1 hacia abajo, -1 hacia arriba) mientras quepan.
  apilar(m, desde, limite, dir) {
    const lista = [[DIENTES_INV], [LISO], [CORAZON, 9], [LISO], [PUNTOS], [LISO], [PINO, 12], [LISO], [DIENTES], [pintar(DIENTES_INV, "c", "g")], [LISO], [COPO, 12], [LISO], [PUNTOS], [LISO], [pintar(CORAZON, "c", "p"), 9], [LISO], [DIENTES]];
    let f = desde;
    for (const [motivo, paso] of lista) {
      const n = motivo.length;
      if (dir > 0 ? f + n > limite : f - n < limite) break;
      const dibujo = dir < 0 && (motivo === DIENTES || motivo === DIENTES_INV) ? [...motivo].reverse() : motivo;
      this.franja(m, dibujo, dir > 0 ? f : f - n, paso);
      f += dir * (n + 1);
    }
  }

  portada(texto, latido) { // texto: "HHMMSS" o null cuando ya se puede abrir
    const m = this.vacia(), f = this.fCifras = Math.round(this.filas * 0.52);
    const alto = Math.ceil((texto ? 88 : 108) / this.rh);
    this.apilar(m, 0, f - alto * 2 + 3, 1);
    this.apilar(m, this.filas, f + 9 + Math.ceil(46 / this.rh), -1);
    if (texto) {
      const c0 = Math.round((this.cols - 39) / 2);
      [...texto].forEach((n, i) => this.poner(m, CIFRAS[n], f, c0 + i * 6 + Math.floor(i / 2) * 2));
    } else this.centrar(m, latido ? engordar(doble(CORAZON)) : doble(CORAZON), f - (latido ? 2 : 1));
    return m;
  }

  cinta(abajo) { // franja de corazones para el borde del contrato
    const m = this.vacia();
    this.franja(m, CORAZON, abajo ? this.filas - 8 : 2, 9); this.franja(m, abajo ? DIENTES_INV : [...DIENTES_INV].reverse(), abajo ? 0 : this.filas - 3);
    return m;
  }

  final(latido) {
    const m = this.vacia(), f = Math.round(this.filas * 0.24), franja = Math.round(this.filas * 0.86);
    this.yCierre = (f + 40 + franja) / 2 * this.rh; // la etiqueta va centrada entre el corazón y la franja de abajo
    const ano = GRANDE[2].map((_, i) => [2, 0, 2, 7].map((n) => GRANDE[n][i]).join(".."));
    const palabra = LETRAS.T.map((_, i) => [..."TOGETHER"].map((l) => LETRAS[l][i]).join("."));
    this.apilar(m, 0, f - 3, 1);
    this.centrar(m, ano, f);
    this.centrar(m, palabra, f + 16);
    const corazon = doble(CORAZON); this.centrar(m, pintar(latido ? engordar(corazon) : corazon, "c", "p"), f + (latido ? 24 : 25));
    this.apilar(m, this.filas, franja, -1);
    return m;
  }

  celda(f, c, k) {
    const { ctx, cw, rh, x0 } = this, x = x0 + c * cw, y = f * rh;
    ctx.drawImage(this.puntos[k], x, y, cw, rh * 1.5);
  }
  dibujar(m) {
    this.malla = m; this.vista = m.map((f) => [...f]); this.ctx.fillStyle = FONDO; this.ctx.fillRect(0, 0, this.W, this.H);
    m.forEach((fila, f) => fila.forEach((k, c) => this.celda(f, c, k)));
  }
  // Reteje un punto ya dibujado sin dejar rastros del color anterior.
  repasar(f, c, k) {
    const { ctx, cw, rh, x0 } = this, ver = this.vista;
    ver[f][c] = k; ctx.fillStyle = FONDO; ctx.fillRect(x0 + c * cw, f * rh, cw, rh * 2);
    for (const i of [f - 1, f, f + 1]) if (ver[i]) this.celda(i, c, ver[i][c]);
  }
  // Cambia solo los puntos distintos, uno tras otro.
  cambiar(m) {
    if (!this.malla) return this.dibujar(m);
    const dif = [];
    m.forEach((fila, f) => fila.forEach((k, c) => { if (this.vista[f][c] !== k) dif.push([f, c, k]); }));
    this.malla = m;
    if (quieto || dif.length > 400) return this.dibujar(m);
    const t0 = performance.now(); let i = 0;
    const paso = (t) => {
      if (this.malla !== m) return; // ya llegó otro cambio y parte de lo que quedó a la vista
      const hasta = Math.min(dif.length, Math.ceil(dif.length * (t - t0 + 16) / 320));
      while (i < hasta) this.repasar(...dif[i++]);
      if (i < dif.length) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  // Desteje de arriba a abajo; avisa dónde va la punta de la hebra.
  destejer(ms, punta) {
    return new Promise((ok) => {
      if (quieto) { this.ctx.clearRect(0, 0, this.W, this.H); return ok(); }
      const t0 = performance.now();
      const paso = (t) => {
        const p = Math.max(0, Math.min(1, (t - t0) / ms)), e = p * p * (3 - 2 * p), n = e * this.filas;
        const f = Math.floor(n), r = n - f, y = f * this.rh, der = f % 2 === 0;
        this.ctx.clearRect(0, 0, this.W, y);
        this.ctx.clearRect(der ? 0 : this.W * (1 - r), y, this.W * r, this.rh);
        punta(der ? this.W * r : this.W * (1 - r), y + this.rh / 2, t);
        p < 1 ? requestAnimationFrame(paso) : ok();
      };
      requestAnimationFrame(paso);
    });
  }
  // Teje de abajo hacia arriba.
  tejer(m, ms) {
    return new Promise((ok) => {
      this.malla = m; if (quieto) { this.dibujar(m); return ok(); }
      const total = this.filas * this.cols, t0 = performance.now(); let i = 0;
      const paso = (t) => {
        if (this.malla !== m) return ok(); // giraron el teléfono: ya se dibujó completo con otra medida
        const hasta = Math.min(total, Math.ceil(total * Math.max(0, t - t0) / ms));
        for (; i < hasta; i++) {
          const f = this.filas - 1 - Math.floor(i / this.cols), q = i % this.cols, c = f % 2 ? q : this.cols - 1 - q;
          this.ctx.fillStyle = FONDO; this.ctx.fillRect(this.x0 + c * this.cw - .5, f * this.rh, this.cw + 1, this.rh + .5);
          if (m[f + 1]) this.celda(f + 1, c, m[f + 1][c]);
          this.celda(f, c, m[f][c]);
        }
        i < total ? requestAnimationFrame(paso) : (this.dibujar(m), ok());
      };
      requestAnimationFrame(paso);
    });
  }
}
