// Todo el sonido se genera aquí, sin archivos: una cajita de música original y la pólvora.
const TIEMPO = 60 / 66; // segundos por pulso
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

// Un compás por fila: bajo, acorde para el arpegio y melodía [nota, pulsos].
const TEMA = [
  [38, [62, 69, 74, 78], [[78, 2], [81, 1], [78, 1]]],
  [37, [61, 69, 73, 76], [[76, 3], [74, 1]]],
  [35, [62, 66, 71, 74], [[74, 2], [78, 1], [83, 1]]],
  [43, [62, 67, 71, 74], [[83, 2], [81, 2]]],
  [38, [62, 69, 74, 78], [[78, 2], [81, 1], [86, 1]]],
  [43, [62, 67, 71, 74], [[83, 3], [81, 1]]],
  [40, [62, 67, 71, 76], [[79, 1.5], [78, .5], [76, 2]]],
  [33, [61, 64, 69, 73], [[76, 1], [73, 1], [76, 2]]],
  [43, [62, 67, 71, 74], [[83, 1.5], [86, .5], [83, 2]]],
  [45, [61, 64, 69, 76], [[85, 1.5], [83, .5], [81, 2]]],
  [42, [61, 66, 69, 73], [[81, 2], [85, 1], [81, 1]]],
  [35, [62, 66, 71, 74], [[78, 3], [74, 1]]],
  [43, [62, 67, 71, 74], [[79, 1], [83, 1], [86, 2]]],
  [42, [62, 66, 69, 74], [[81, 2], [78, 2]]],
  [40, [62, 67, 71, 76], [[79, 1], [78, 1], [76, 2]]],
  [33, [61, 64, 69, 73], [[76, 1], [73, 1], [69, 2]]],
];
const COMPAS = 4 * TIEMPO;

export class Sonido {
  constructor(ctx) {
    this.ctx = ctx; this.compas = 0; this.ultimo = -1;
    const fin = ctx.createDynamicsCompressor(); fin.threshold.value = -14; fin.ratio.value = 5; fin.connect(ctx.destination);
    this.todo = ctx.createGain(); this.todo.connect(fin);
    this.musica = ctx.createGain(); this.musica.gain.value = 0; this.musica.connect(this.todo);
    this.golpes = ctx.createGain(); this.golpes.gain.value = .62; this.golpes.connect(this.todo);
    // Eco de sala, hecho con ruido que se apaga.
    const n = Math.round(ctx.sampleRate * 2.4), sala = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = sala.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    this.eco = ctx.createConvolver(); this.eco.buffer = sala; const nivel = ctx.createGain(); nivel.gain.value = .32; this.eco.connect(nivel).connect(this.todo);
    this.musicaEco = ctx.createGain(); this.musicaEco.gain.value = .5; this.musica.connect(this.musicaEco).connect(this.eco);
    this.golpes.connect(this.eco);
    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const r = this.ruido.getChannelData(0); for (let i = 0; i < r.length; i++) r[i] = Math.random() * 2 - 1;
    // Chisporroteo: chasquidos sueltos.
    this.chispas = ctx.createBuffer(1, ctx.sampleRate * 1.6, ctx.sampleRate); const s = this.chispas.getChannelData(0);
    for (let k = 0; k < 130; k++) { const i0 = Math.floor(Math.random() ** 1.3 * (s.length - 400)), v = Math.random() * (1 - i0 / s.length); for (let i = 0; i < 260; i++) s[i0 + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / 45); }
  }

  curva(t, pico, ataque, cola) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + cola); return g;
  }
  tono(tipo, f, t, pico, ataque, cola, destino) {
    const o = this.ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t);
    o.connect(this.curva(t, pico, ataque, cola)).connect(destino); o.start(t); o.stop(t + ataque + cola + .05); return o;
  }
  cajita(nota, t, v) { // lengüeta metálica: la nota y dos armónicos cortos
    const f = hz(nota);
    this.tono("sine", f, t, v, .004, 1.9, this.musica); this.tono("sine", f * 3, t, v * .16, .002, .5, this.musica); this.tono("sine", f * 5.4, t, v * .05, .002, .16, this.musica);
  }
  tocarCompas(t) {
    const vuelta = Math.floor(this.compas / TEMA.length), [bajo, acorde, melodia] = TEMA[this.compas % TEMA.length]; this.compas++;
    this.tono("sine", hz(bajo + 12), t, .1, .05, COMPAS * .95, this.musica);
    for (const n of acorde.slice(0, 3)) this.tono("triangle", hz(n - 12), t, .018, 1.1, COMPAS * .9, this.musica);
    [0, 1, 2, 3, 2, 1, 2, 1].forEach((k, i) => this.cajita(acorde[k], t + i * TIEMPO / 2 + Math.random() * .012, .034 + (i % 4 ? 0 : .012)));
    // Una de cada tres vueltas deja respirar: solo el arpegio en la primera mitad.
    if (vuelta % 3 === 2 && this.compas % TEMA.length <= 8 && this.compas % TEMA.length > 0) return;
    let q = 0; for (const [n, p] of melodia) { this.cajita(n, t + q * TIEMPO + Math.random() * .015, .13); q += p; }
  }
  // Programa los compases que empiezan antes de "hasta".
  programar(hasta) { while (this.siguiente < hasta) { this.tocarCompas(this.siguiente); this.siguiente += COMPAS; } }

  subir(lado, v = 1) { // el silbido del cohete
    const { ctx } = this, t = ctx.currentTime, r = ctx.createBufferSource(), f = ctx.createBiquadFilter(); r.buffer = this.ruido;
    f.type = "bandpass"; f.Q.value = 7; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + .9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(.4 * v, t + .25); g.gain.linearRampToValueAtTime(0.0001, t + .95);
    r.connect(f).connect(g).connect(this.lado(lado)); r.start(t); r.stop(t + 1);
  }
  lado(x) { const p = this.ctx.createStereoPanner?.(); if (!p) return this.golpes; p.pan.value = Math.max(-1, Math.min(1, x * 2 - 1)) * .7; p.connect(this.golpes); return p; }
  estallar(lado = .5, v = 1) {
    const { ctx } = this, t = ctx.currentTime; if (t - this.ultimo < .16) return; this.ultimo = t;
    const d = this.lado(lado), k = .85 + Math.random() * .35;
    // Trueno: ruido que se va oscureciendo, con un golpe grave debajo.
    const r = ctx.createBufferSource(), f = ctx.createBiquadFilter(); r.buffer = this.ruido; r.playbackRate.value = k;
    f.type = "lowpass"; f.frequency.setValueAtTime(2600 * k, t); f.frequency.exponentialRampToValueAtTime(170, t + .7);
    r.connect(f).connect(this.curva(t, .6 * v, .004, 1.1)).connect(d); r.start(t, Math.random() * .6); r.stop(t + 1.2);
    const o = this.tono("sine", 150 * k, t, .6 * v, .004, .5, d); o.frequency.exponentialRampToValueAtTime(42, t + .35);
    const c = ctx.createBufferSource(), a = ctx.createBiquadFilter(), g = ctx.createGain(); c.buffer = this.chispas; c.playbackRate.value = k; a.type = "highpass"; a.frequency.value = 1900; g.gain.value = .34 * v;
    c.connect(a).connect(g).connect(d); c.start(t + .3);
  }
}

// ---------- En la página ----------
let s = null, callado = false;
// Intenta sonar apenas abre la página. Si el navegador no lo permite, arranca con el primer toque en cualquier parte.
export function encender(alSonar) {
  if (s) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); s = new Sonido(ctx);
    const t = ctx.currentTime; s.siguiente = t + .15; s.musica.gain.setValueAtTime(0, t); s.musica.gain.linearRampToValueAtTime(1.4, t + .4);
    s.programar(t + 6); setInterval(() => { if (ctx.state === "running") s.programar(ctx.currentTime + 6); }, 1000);
    const avisar = () => { if (ctx.state === "running") alSonar?.(); }; ctx.addEventListener("statechange", avisar); avisar();
    const despertar = () => {
      if (ctx.state === "running" || document.hidden) return;
      if (navigator.audioSession) navigator.audioSession.type = "playback"; // en iPhone suena aunque esté en silencio
      ctx.resume().catch(() => {});
    };
    // Quedan puestos: una llamada o la pantalla de descarga pueden cortar el audio, y vuelve con el siguiente toque.
    for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, despertar, { capture: true, passive: true });
    document.addEventListener("visibilitychange", () => { document.hidden ? ctx.suspend() : ctx.resume().catch(() => {}); });
    ctx.resume().catch(() => {});
  } catch (e) { console.warn("Sin sonido", e); s = null; }
}
export function callar(si) { callado = si; if (s) s.todo.gain.setTargetAtTime(si ? 0 : 1, s.ctx.currentTime, .12); }
const puede = () => s && !callado && s.ctx.state === "running";
export const sonarSubida = (lado, v) => { if (puede()) s.subir(lado, v); };
export const sonarEstallido = (lado, v) => { if (puede()) s.estallar(lado, v); };
