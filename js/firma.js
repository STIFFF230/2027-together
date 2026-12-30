// Firma con el dedo. En un celular vertical la mesa se dibuja girada, para firmar con el teléfono acostado.
// Los trazos se guardan en unidades del alto del papel: [x, y, t].
export const TINTA = "#1b2a63";

export function pintarTrazos(ctx, trazos, esc, ox = 0, oy = 0, minimo = 0) {
  ctx.save(); ctx.strokeStyle = ctx.fillStyle = TINTA; ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const t of trazos) {
    const P = t.map(([x, y]) => [ox + x * esc, oy + y * esc]);
    if (P.length === 1) { ctx.beginPath(); ctx.arc(P[0][0], P[0][1], Math.max(minimo * .7, esc * .011), 0, 6.3); ctx.fill(); continue; }
    let g = .017, previo = P[0];
    for (let i = 1; i < P.length; i++) {
      const v = Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]) / Math.max(4, t[i][2] - t[i - 1][2]) * 1000;
      g += (Math.max(.009, .021 - v * .0032) - g) * .35; // más rápido, más delgado
      const medio = i === P.length - 1 ? P[i] : [(P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2];
      ctx.lineWidth = Math.max(minimo, g * esc); ctx.beginPath(); ctx.moveTo(...previo); ctx.quadraticCurveTo(...P[i - 1], ...medio); ctx.stroke(); previo = medio;
    }
  }
  ctx.restore();
}

// Dibuja una firma (trazos o imagen) centrada dentro de una caja, apoyada en su base.
export function encajarFirma(ctx, firma, x, y, w, h, minimo) {
  if (firma instanceof HTMLImageElement) {
    const e = Math.min(w / firma.naturalWidth, h / firma.naturalHeight), a = firma.naturalWidth * e, b = firma.naturalHeight * e;
    ctx.drawImage(firma, x + (w - a) / 2, y + h - b, a, b); return;
  }
  const xs = firma.flat().map((p) => p[0]), ys = firma.flat().map((p) => p[1]);
  const x0 = Math.min(...xs) - .02, y0 = Math.min(...ys) - .02, a = Math.max(...xs) + .02 - x0, b = Math.max(...ys) + .02 - y0, e = Math.min(w / a, h / b);
  pintarTrazos(ctx, firma, e, x + (w - a * e) / 2 - x0 * e, y + h - b * e - y0 * e, minimo);
}

export function pedirFirma(nombre) {
  const d = document.querySelector("#mesa-firma"), mesa = d.querySelector(".mesa"), lienzo = d.querySelector("canvas"), ctx = lienzo.getContext("2d");
  const [cancelar, borrar, listo] = ["cancelar", "borrar", "listo"].map((c) => d.querySelector(`.${c}`));
  let trazos = [], actual = null, dedo = null, girada = false, W = 0, H = 0;
  d.querySelector(".quien").textContent = nombre;

  const pintar = () => { ctx.clearRect(0, 0, W, H); pintarTrazos(ctx, trazos, H); };
  const revisar = () => { const largo = trazos.reduce((s, t) => s + t.reduce((q, p, i) => i ? q + Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0, 0), 0); listo.disabled = largo < .6; borrar.disabled = !trazos.length; };
  function medir() {
    girada = innerWidth < innerHeight && innerWidth < 700; mesa.classList.toggle("girada", girada);
    d.querySelector(".ayuda").textContent = girada ? "Gira el celular y firma con el dedo" : "Firma sobre la línea";
    const r = Math.min(devicePixelRatio || 1, 2.5); W = lienzo.clientWidth; H = lienzo.clientHeight;
    lienzo.width = W * r; lienzo.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); pintar();
  }
  const punto = (e) => {
    const r = lienzo.getBoundingClientRect();
    const [x, y] = girada ? [e.clientY - r.top, r.right - e.clientX] : [e.clientX - r.left, e.clientY - r.top];
    return [+(x / H).toFixed(4), +(y / H).toFixed(4), Math.round(e.timeStamp)];
  };
  return new Promise((ok) => {
    const c = new AbortController(), s = { signal: c.signal };
    const cerrar = (r) => { c.abort(); d.close(); ok(r); };
    lienzo.addEventListener("pointerdown", (e) => { if (dedo !== null || e.button > 0) return; e.preventDefault(); dedo = e.pointerId; lienzo.setPointerCapture(dedo); actual = [punto(e)]; trazos.push(actual); pintar(); }, s);
    lienzo.addEventListener("pointermove", (e) => {
      if (e.pointerId !== dedo) return;
      const lista = e.getCoalescedEvents?.() ?? []; (lista.length ? lista : [e]).forEach((q) => actual.push(punto(q))); pintar();
    }, s);
    for (const n of ["pointerup", "pointercancel"]) lienzo.addEventListener(n, (e) => { if (e.pointerId === dedo) { dedo = null; revisar(); } }, s);
    borrar.addEventListener("click", () => { trazos = []; pintar(); revisar(); }, s);
    cancelar.addEventListener("click", () => cerrar(null), s);
    listo.addEventListener("click", () => cerrar(trazos), s);
    d.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(null); }, s);
    addEventListener("resize", medir, s);
    d.showModal(); medir(); revisar();
  });
}
