import { Tejido } from "./tejido.js?v=7";
import { encajarFirma, pedirFirma } from "./firma.js?v=7";

const GUARDADO = "contrato-2027", ARCHIVO = "Contrato de amor 2027.pdf";
const el = (tag, clase, texto) => { const e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; };
const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch { return null; } };
const guardar = (v) => { try { localStorage.setItem(GUARDADO, JSON.stringify(v)); } catch { /* modo privado: la firma vive mientras la página esté abierta */ } };
const fechaLarga = (ms) => new Date(ms).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

// La cláusula de vigencia cambia al firmar: queda con la fecha exacta de la firma.
const textoDe = (q, ella) => ella && q.firmado ? q.firmado.replace("{fecha}", fechaLarga(ella.cuando)) : q.texto;
const pieDe = (c, ella) => c.pie.replace("{fecha}", fechaLarga(ella.cuando));

export async function armarContrato(seccion, c, celebrar) {
  const $ = (s) => seccion.querySelector(s), hoja = $("#hoja");
  let suya = null;
  if (typeof c.firma === "string") { suya = new Image(); suya.src = c.firma; await suya.decode(); } else if (c.firma) suya = c.firma;
  let ella = leer(), pdf = null;

  hoja.append(el("h2", "", c.titulo), el("p", "entrada", c.entrada));
  const ol = el("ol"), parrafos = []; c.clausulas.forEach((q) => { const li = el("li"); li.append(el("h3", "", q.nombre), el("p")); parrafos.push(li.lastChild); ol.append(li); });
  const firmas = el("div", "firmas"), lienzos = [c.el, c.ella].map((n) => { const f = el("div", "firma-caja"), l = el("canvas"); l.setAttribute("aria-hidden", "true"); f.append(l, el("span", "", n)); firmas.append(f); return l; });
  hoja.append(ol, el("p", "menuda", c.menuda), firmas, el("p", "fecha"));
  $("#acepto-texto").textContent = c.acepto;

  const poner = (l, firma) => {
    const r = Math.min(devicePixelRatio || 1, 3), w = l.clientWidth, h = l.clientHeight; if (!w) return;
    l.width = w * r; l.height = h * r; const x = l.getContext("2d"); x.scale(r, r);
    if (firma) encajarFirma(x, firma, 4, 2, w - 8, h - 2, 1.7);
  };
  function mostrar() {
    poner(lienzos[0], suya); poner(lienzos[1], ella?.trazos);
    seccion.classList.toggle("firmado", !!ella); $(".aceptar").hidden = !!ella; $(".guardar").hidden = !ella;
    c.clausulas.forEach((q, i) => { parrafos[i].textContent = textoDe(q, ella); });
    $(".fecha").textContent = ella ? pieDe(c, ella) : "";
  }
  const preparar = async () => pdf ??= new File([await crearPDF(c, suya, ella)], ARCHIVO, { type: "application/pdf" });
  async function descargar() {
    const f = await preparar(), url = URL.createObjectURL(f), a = el("a"); a.href = url; a.download = ARCHIVO; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const conAviso = (tarea) => async () => { const m = $("#mensaje"); m.textContent = ""; try { await tarea(); } catch (e) { if (e.name !== "AbortError") { console.error(e); m.textContent = "No se pudo guardar. Inténtalo otra vez."; } } };

  async function firmar() {
    const m = $("#mensaje");
    if (!ella && !$("#acepto").checked) { m.textContent = "Primero acepta los términos."; $(".casilla").animate([{ transform: "none" }, { transform: "translateX(-7px)" }, { transform: "translateX(6px)" }, { transform: "none" }], 260); return; }
    m.textContent = "";
    const trazos = await pedirFirma(c.ella); if (!trazos) return;
    ella = { trazos, cuando: Date.now() }; pdf = null; guardar(ella); mostrar();
    firmas.scrollIntoView({ block: "center" }); celebrar();
    // Deja ver la firma sobre el papel antes de que salga la descarga.
    setTimeout(conAviso(descargar), 1500);
  }
  $("#acepto").addEventListener("change", () => { $("#mensaje").textContent = ""; });
  $("#firmar").addEventListener("click", firmar); $("#refirmar").addEventListener("click", firmar);
  $("#descargar").addEventListener("click", conAviso(descargar));
  const prueba = new File([""], ARCHIVO, { type: "application/pdf" });
  $("#compartir").hidden = !navigator.canShare?.({ files: [prueba] });
  $("#compartir").addEventListener("click", conAviso(async () => navigator.share({ files: [await preparar()] })));
  addEventListener("resize", () => { if (!seccion.hidden) mostrar(); });
  return { mostrar };
}

/* ---------- PDF ---------- */
async function crearPDF(c, suya, ella) {
  const W = 1654, H = 2339, M = 190, lienzo = el("canvas"); lienzo.width = W; lienzo.height = H;
  const x = lienzo.getContext("2d");
  await Promise.all(['400 80px "Yeseva One"', '400 40px "Alegreya Sans"', '700 40px "Alegreya Sans"'].map((f) => document.fonts.load(f, "áñ¿A")));
  x.fillStyle = "#fbf4e6"; x.fillRect(0, 0, W, H);
  const cinta = el("canvas"); const t = new Tejido(cinta, { W, H: 190, cw: 19 }); t.dibujar(t.cinta());
  x.drawImage(cinta, 0, 0); t.dibujar(t.cinta(true)); x.drawImage(cinta, 0, H - 190);
  x.textBaseline = "alphabetic";
  const lineas = (texto, ancho) => { const r = []; let l = ""; for (const p of texto.split(" ")) { const q = l ? `${l} ${p}` : p; if (x.measureText(q).width > ancho && l) { r.push(l); l = p; } else l = q; } r.push(l); return r; };
  const LETRA = '"Alegreya Sans", sans-serif', TITULO = '"Yeseva One", Georgia, serif';

  // Mide primero y achica la letra si el texto no cabe en la hoja.
  const arriba = 330, base = H - 190 - 330;
  let k = 1.24, plan;
  do {
    plan = []; let y = arriba;
    const poner = (texto, fuente, color, alto, ancho, cx, centro) => { x.font = fuente; for (const l of lineas(texto, ancho)) { plan.push({ l, fuente, color, x: cx, y, centro }); y += alto; } };
    poner(c.titulo, `400 ${92 * k}px ${TITULO}`, "#a81c2a", 104 * k, W - M * 2, W / 2, true); y += 8 * k;
    poner(c.entrada, `400 ${43 * k}px ${LETRA}`, "#43121a", 56 * k, W - M * 2 - 120, W / 2, true); y += 34 * k;
    c.clausulas.forEach((q, i) => {
      plan.push({ l: `${i + 1}`, fuente: `400 ${60 * k}px ${TITULO}`, color: "#d9303d", x: M + 30, y: y + 6 * k, centro: true });
      poner(q.nombre, `400 ${44 * k}px ${TITULO}`, "#5e0f1b", 52 * k, W - M * 2 - 90, M + 90);
      poner(textoDe(q, ella), `400 ${40 * k}px ${LETRA}`, "#43121a", 50 * k, W - M * 2 - 90, M + 90); y += 24 * k;
    });
    y += 6 * k; poner(c.menuda, `400 ${33 * k}px ${LETRA}`, "#7a4a4f", 42 * k, W - M * 2, W / 2, true);
    if (y <= base) break; k -= .04;
  } while (k > .5);
  for (const p of plan) { x.font = p.fuente; x.fillStyle = p.color; x.textAlign = p.centro ? "center" : "left"; x.fillText(p.l, p.x, p.y); }

  const yl = H - 190 - 165, an = 520;
  [[suya, c.el, M + 20], [ella.trazos, c.ella, W - M - 20 - an]].forEach(([f, n, px]) => {
    if (f) encajarFirma(x, f, px + 20, yl - 190, an - 40, 200, 5);
    x.fillStyle = "#5e0f1b"; x.fillRect(px, yl + 14, an, 3); x.font = `700 40px ${LETRA}`; x.textAlign = "center"; x.fillText(n, px + an / 2, yl + 60);
  });
  x.font = `400 34px ${LETRA}`; x.fillStyle = "#7a4a4f"; x.fillText(pieDe(c, ella), W / 2, H - 190 - 45);
  // Sello de corazón entre las dos firmas.
  x.save(); x.translate(W / 2, yl - 40); x.rotate(-.14); x.fillStyle = "#a81c2a"; x.beginPath(); x.arc(0, 0, 74, 0, 6.3); x.fill();
  x.strokeStyle = "#fbf4e6"; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 63, 0, 6.3); x.stroke();
  x.fillStyle = "#fbf4e6"; x.scale(2, 2); x.translate(-32, -33); x.fill(new Path2D("M32 47C20 37 15 31 15 24.5A8.8 8.8 0 0 1 32 21a8.8 8.8 0 0 1 17 3.5C49 31 44 37 32 47z")); x.restore();

  const jpg = await new Promise((ok, mal) => lienzo.toBlob((b) => b ? ok(b) : mal(new Error("sin imagen")), "image/jpeg", .92));
  return envolverPDF(new Uint8Array(await jpg.arrayBuffer()), W, H, c.titulo);
}

// PDF mínimo: una página A4 con la hoja completa como imagen.
function envolverPDF(jpg, w, h, titulo) {
  const enc = new TextEncoder(), partes = [], donde = []; let n = 0;
  const sumar = (d) => { const b = typeof d === "string" ? enc.encode(d) : d; partes.push(b); n += b.length; };
  const objeto = (i, cabeza, datos) => { donde[i] = n; sumar(`${i} 0 obj\n${cabeza}\n`); if (datos) { sumar("stream\n"); sumar(datos); sumar("\nendstream\n"); } sumar("endobj\n"); };
  const utf16 = "FEFF" + [...titulo].map((l) => l.charCodeAt(0).toString(16).padStart(4, "0")).join("");
  const dibujo = enc.encode("q 595.28 0 0 841.89 0 0 cm /Hoja Do Q");
  sumar("%PDF-1.4\n"); sumar(new Uint8Array([37, 226, 227, 207, 211, 10]));
  objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objeto(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objeto(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Hoja 4 0 R >> >> /Contents 5 0 R >>");
  objeto(4, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  objeto(5, `<< /Length ${dibujo.length} >>`, dibujo);
  objeto(6, `<< /Title <${utf16}> >>`);
  const tabla = n;
  sumar(`xref\n0 7\n0000000000 65535 f \n${donde.slice(1).map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${tabla}\n%%EOF`);
  return new Blob(partes, { type: "application/pdf" });
}
