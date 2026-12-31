// El hilo rojo que baja por la página y une cada fecha con la siguiente.
const NS = "http://www.w3.org/2000/svg";
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
const CORAZON = "M50 92C18 66 0 48 0 27A27 27 0 0 1 50 13 27 27 0 0 1 100 27C100 48 82 66 50 92z";

// Recrea una conversación como captura de pantalla. "yo" es quien aparece a la derecha.
function crearChat(c) {
  const caja = el("div", "chat"), barra = el("div", "chat-barra"), hilo = el("div", "chat-hilo");
  barra.append(el("i", "atras"), el("span", "avatar", c.contacto[0]), el("b", "", c.contacto)); hilo.append(el("span", "chat-dia", c.dia));
  c.mensajes.forEach((m, i) => {
    const mio = m.de === c.yo, sigue = c.mensajes[i - 1]?.de === m.de, g = el("div", `globo${mio ? " mio" : ""}${sigue ? " sigue" : ""}`);
    g.style.setProperty("--i", i); g.append(el("span", "oculto", `${m.de}: `), el("span", "", m.texto));
    const hora = el("time", "", m.hora);
    if (mio) hora.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l3.5 3.5L11 1.5M7.5 8.5l1 1L16 1.5"/></svg>');
    g.append(hora); hilo.append(g);
  });
  caja.append(barra, hilo); return caja;
}

export function crearMomentos(caja, momentos) {
  caja.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><clipPath id="recorte-corazon" clipPathUnits="objectBoundingBox"><path transform="scale(.01 .01087)" d="${CORAZON}"/></clipPath></svg>`;
  const lista = el("div"); caja.append(lista);
  return momentos.map((m, i) => {
    const s = el("section", "momento" + (m.hoy ? " es-hoy" : "") + (i % 2 ? " der" : ""));
    const letrero = el("h2", "letrero" + (m.hoy ? " hoy" : ""));
    letrero.append(el("b", "", m.grande), " ", el("span", "", m.chico));
    const foto = el("figure", "foto"), marcos = (m.fotos || [null]).map((f) => {
      const marco = el("div", m.hoy ? "corazon-foto" : `marco${f?.medio ? " medio" : ""}`);
      if (m.chat) marco.append(crearChat(m.chat));
      else if (f) { f.img.alt = f.alt || ""; if (f.encuadre) f.img.style.objectPosition = f.encuadre; marco.append(f.img); }
      else marco.append(el("div", "hueco", `Foto ${i + 1}`));
      return marco;
    });
    if (m.hoy) marcos[0].insertAdjacentHTML("beforeend", `<svg viewBox="0 0 100 92" aria-hidden="true"><path d="${CORAZON}"/></svg>`);
    if (marcos.length > 1) foto.classList.add("varias");
    if (m.proporcion) foto.style.setProperty("--p", m.proporcion);
    foto.append(...marcos); s.append(letrero, foto);
    if (m.texto) s.append(el("p", "pie", m.texto));
    lista.append(s);
    return { s, letrero, foto, fiesta: m.fiesta, visto: false };
  });
}

export function crearPlanes(caja, planes, desde) {
  return planes.map((m, i) => {
    const s = el("section", "plan" + ((desde + i) % 2 ? " der" : "") + (m.porvenir ? " porvenir" : "")), letrero = el("div", "letrero"), detalle = el("div", "detalle");
    letrero.append(el("b", "", m.grande), " ", el("span", "", m.chico));
    detalle.append(el("h3", "", m.titulo)); if (m.texto) detalle.append(el("p", "pie", m.texto));
    s.append(letrero, detalle); caja.append(s);
    return { s, letrero, plan: m, visto: false };
  });
}

// Corazones que salen de la foto y suben.
function soltarCorazones(m, n) {
  if (quieto) return;
  const { foto } = m;
  for (let i = 0; i < n; i++) {
    const c = el("i", "corazoncito"), t = 14 + Math.random() * 20; c.setAttribute("aria-hidden", "true");
    c.innerHTML = `<svg viewBox="0 0 100 92"><path d="${CORAZON}"/></svg>`;
    c.style.cssText = `left:${foto.offsetLeft + foto.offsetWidth * (.06 + Math.random() * .88) - t / 2}px;top:${foto.offsetTop + foto.offsetHeight * (.35 + Math.random() * .6)}px;width:${t}px;--dx:${Math.random() * 70 - 35}px;--sube:${-130 - Math.random() * 150}px;--g:${Math.random() * 50 - 25}deg;animation-delay:${i * .13}s;animation-duration:${2.4 + Math.random() * 1.4}s`;
    c.addEventListener("animationend", () => c.remove()); m.s.append(c);
  }
}

function mostrar(m, alMostrar) {
  if (m.visto) return; m.visto = true;
  const f = quieto ? 0 : 1;
  m.s.classList.add("ve-letrero");
  alMostrar?.(m);
  if (m.plan) { setTimeout(() => m.s.classList.add("ve-texto"), 800 * f); return; }
  setTimeout(() => m.s.classList.add("ve-foto"), 1100 * f);
  setTimeout(() => m.s.classList.add("ve-texto"), 2000 * f);
  setTimeout(() => { m.foto.classList.add("vista"); soltarCorazones(m, 9); }, 2500 * f);
  m.foto.addEventListener("click", () => soltarCorazones(m, 7));
}

export function tenderHilo(svg, historia, momentos, destino, alMostrar) {
  let tramos = [], total = 0, dibujado = 0, antes = 0, ancho = 0;
  const y = (e) => { let t = 0; for (; e && e !== historia; e = e.offsetParent) t += e.offsetTop; return t; };
  const x = (e) => { let t = 0; for (; e && e !== historia; e = e.offsetParent) t += e.offsetLeft; return t; };

  function trazar() {
    const W = ancho = historia.clientWidth; svg.replaceChildren(); svg.style.height = `${historia.offsetHeight}px`;
    const hoyos = momentos.map((m) => ({ x: x(m.letrero) + m.letrero.offsetWidth / 2, y: y(m.letrero) + 20 }));
    const intro = historia.querySelector("#intro"), yi = y(intro.querySelector("p")) + intro.querySelector("p").offsetHeight;
    const d = [];
    // El hilo entra por el costado para no tapar el saludo.
    const e = Math.max(10, W / 2 - 330), h0 = hoyos[0];
    d.push(`M${W / 2} -20C${W / 2} 60 ${e} 30 ${e} 150V${yi}C${e} ${yi + 90} ${h0.x} ${h0.y - 110} ${h0.x} ${h0.y}`);
    hoyos.forEach((h, i) => {
      const m = momentos[i], izq = i % 2 === 0, k = izq ? 1 : -1;
      const borde = m.s.offsetWidth / 2 + Math.min(24, W * .045), lado = W / 2 - k * borde;
      const fin = y(m.s) + m.s.offsetHeight, sig = hoyos[i + 1] || { x: x(destino) + destino.offsetWidth / 2, y: y(destino) + destino.offsetHeight * .5 };
      const baja = `M${h.x} ${h.y}C${h.x - k * 20} ${h.y - 26} ${lado} ${h.y - 20} ${lado} ${h.y + 60}`;
      if (m.plan) { d.push(`${baja}V${fin}C${lado} ${fin + 90} ${sig.x} ${sig.y - 100} ${sig.x} ${sig.y}`); return; }
      // Se va al borde, baja junto a la foto, dibuja un corazón y llega a la siguiente fecha.
      const cx = W / 2, cy = fin + 118, p = cy + 44, a = 82 * k, b = 46 * k;
      const otro = W / 2 + k * borde;
      const llega = momentos[i + 1]?.plan // después de "hoy" cruza la noche por el borde, sin tapar el 2027
        ? `C${cx + k * 50} ${p + 34} ${otro} ${p + 20} ${otro} ${p + 150}V${sig.y - 190}C${otro} ${sig.y - 90} ${sig.x} ${sig.y - 90} ${sig.x} ${sig.y}`
        : `C${cx + k * 50} ${p + 34} ${sig.x} ${sig.y - 70} ${sig.x} ${sig.y}`;
      d.push(`${baja}V${fin - 10}C${lado} ${fin + 120} ${cx - k * 60} ${p + 34} ${cx} ${p}` +
        `C${cx + a} ${cy - 8} ${cx + b} ${cy - 74} ${cx} ${cy - 24}C${cx - b} ${cy - 74} ${cx - a} ${cy - 8} ${cx} ${p}${llega}`);
    });
    total = 0;
    tramos = d.map((ruta) => {
      const ps = ["sombra", "lana", "brillo"].map((c) => { const p = document.createElementNS(NS, "path"); p.setAttribute("class", c); p.setAttribute("d", ruta); svg.append(p); return p; });
      const largo = ps[0].getTotalLength(), n = Math.ceil(largo / 12), tabla = []; let max = -1e9;
      for (let j = 0; j <= n; j++) { max = Math.max(max, ps[0].getPointAtLength(largo * j / n).y); tabla.push(max); }
      ps.forEach((p) => { p.style.strokeDasharray = `${largo} ${largo + 20}`; });
      const t = { ps, largo, desde: total, tabla, pintado: -1 }; total += largo; return t;
    });
  }

  function meta() {
    if (scrollY + innerHeight > y(destino) + destino.offsetHeight) return total;
    const Y = scrollY + innerHeight * .7; let r = 0;
    for (const t of tramos) {
      if (t.tabla.at(-1) <= Y) { r = t.desde + t.largo; continue; }
      let a = 0, b = t.tabla.length - 1; while (a < b) { const c = (a + b) >> 1; t.tabla[c] > Y ? b = c : a = c + 1; }
      return Math.max(r, t.desde + t.largo * a / (t.tabla.length - 1));
    }
    return r;
  }

  function paso(ahora) {
    const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora;
    const m = meta();
    if (m > dibujado) dibujado = quieto ? m : Math.min(m, dibujado + Math.max(60 * dt, (m - dibujado) * (1 - Math.exp(-5 * dt))));
    tramos.forEach((t, i) => {
      const l = Math.max(0, Math.min(t.largo, dibujado - t.desde));
      if (l !== t.pintado) { t.pintado = l; t.ps.forEach((p) => { p.style.strokeDashoffset = t.largo - l; p.style.visibility = l > 0 ? "visible" : "hidden"; }); }
      if (i < momentos.length && dibujado >= t.desde + t.largo - 1) mostrar(momentos[i], alMostrar);
    });
    requestAnimationFrame(paso);
  }

  trazar(); requestAnimationFrame((t) => { antes = t; paso(t); });
  return { retrazar() { const f = total ? dibujado / total : 0; trazar(); dibujado = f * total; }, get ancho() { return ancho; } };
}
