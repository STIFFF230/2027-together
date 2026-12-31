import { Tejido } from "./tejido.js?v=8";
import { nevar } from "./nieve.js?v=8";
import { cargar, enPublico } from "./datos.js?v=8";
import { crearMomentos, crearPlanes, tenderHilo } from "./camino.js?v=8";
import { Polvora } from "./polvora.js?v=8";
import { callar, encender } from "./sonido.js?v=8";
import { armarContrato } from "./contrato.js?v=8";
import { pedirFirma } from "./firma.js?v=8";

// Medianoche del 31 de diciembre, hora de Colombia.
const ABRE = Date.parse("2027-01-01T00:00:00-05:00");
// Para probar en local: ?ver abre ya, ?en=10 abre en 10 segundos. En la página publicada no hacen nada.
const q = new URLSearchParams(enPublico ? "" : location.search);
const abre = q.has("ver") ? 0 : q.has("en") ? Date.now() + Number(q.get("en")) * 1000 : ABRE;

const $ = (s) => document.querySelector(s);
const portada = $("#portada"), historia = $("#historia"), saludo = $("#saludo"), aviso = $("#aviso"), boton = $("#abrir");
const sueter = new Tejido($("#sueter"));
let listo = false, abierto = false, datos = null;

let textos = null;
const promesa = cargar((d) => {
  textos = d.portada;
  if (listo) { if (!abierto) invitar(); } else { saludo.textContent = textos.titulo; aviso.textContent = textos.texto; }
}).then((d) => { datos = d; });
promesa.catch(() => {});
nevar($("#nieve"));
encender(() => { $("#volumen").hidden = false; });

const resto = () => Math.max(0, Math.ceil((abre - Date.now()) / 1000));
const dos = (n) => String(n).padStart(2, "0");
function cifras() { const s = resto(); return dos(Math.min(99, Math.floor(s / 3600))) + dos(Math.floor(s / 60) % 60) + dos(s % 60); }

function acomodar() {
  const y = sueter.fCifras * sueter.rh;
  portada.style.setProperty("--y-etiqueta", `${listo ? y - 22 - $("#etiqueta").offsetHeight / 2 : y - 82}px`);
  portada.style.setProperty("--y-unidades", `${y + 9 * sueter.rh + 8}px`);
  portada.style.setProperty("--ancho-digitos", `${41 * sueter.cw}px`);
}
function tic() {
  if (abierto || listo) return;
  if (resto() === 0) return alistar();
  sueter.cambiar(sueter.portada(cifras())); acomodar();
  const s = resto(); if (s % 60 === 0 || !$("#lector").textContent) $("#lector").textContent = `Faltan ${Math.floor(s / 3600)} horas y ${Math.floor(s / 60) % 60} minutos`;
  setTimeout(tic, ((abre - Date.now()) % 1000 + 1000) % 1000 + 15);
}
function alistar() {
  listo = true; portada.classList.add("listo");
  sueter.dibujar(sueter.portada(null)); invitar();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) latir();
}
// Los textos pueden llegar después de la medianoche: mientras tanto queda un saludo corto.
function invitar() {
  saludo.textContent = textos?.abre || "Ya es hora"; aviso.textContent = textos?.abreTexto || ""; aviso.hidden = !textos?.abreTexto; boton.hidden = false;
  acomodar();
}
function latir() { // el corazón tejido late hasta que ella jala el hilo
  const id = setInterval(() => {
    if (portada.classList.contains("abriendo")) return clearInterval(id);
    if (document.hidden) return;
    sueter.cambiar(sueter.portada(null, true));
    setTimeout(() => { if (!portada.classList.contains("abriendo")) sueter.cambiar(sueter.portada(null)); }, 330);
  }, 1500);
}

boton.addEventListener("click", async () => {
  if (abierto) return; abierto = true;
  const original = boton.textContent; boton.textContent = "Un segundito…";
  try { await promesa; } catch (e) {
    aviso.hidden = false; abierto = false; boton.textContent = original;
    if (e.message === "sin clave") { saludo.textContent = "Falta un pedacito"; aviso.textContent = "Abre el enlace completo que te mandaron"; boton.hidden = true; }
    else { saludo.textContent = "No cargó completo"; aviso.textContent = "Revisa tu internet y vuelve a intentarlo"; boton.textContent = "Recargar"; boton.onclick = () => location.reload(); }
    return;
  }
  portada.classList.add("abriendo"); sueter.dibujar(sueter.portada(null)); // corta un latido a medias
  await montar();
  const hebra = $("#hebra path"), W = innerWidth;
  await sueter.destejer(2600, (x, y, t) => {
    const o = Math.sin(t / 90) * 26;
    hebra.setAttribute("d", `M${W / 2} -20C${W / 2 + o * 2} ${y * .35} ${x - o * 2} ${y * .6} ${x} ${y}`);
  });
  portada.remove(); $('meta[name="theme-color"]').content = "#12352b";
  document.body.classList.remove("cerrado"); historia.inert = false;
  camino();
});

const parrafo = (clase, texto) => { const p = document.createElement("p"); if (clase) p.className = clase; p.textContent = texto; return p; };
let momentos, hilo, contrato, cielo;
async function montar() {
  $("#intro h2").textContent = datos.intro.titulo; $("#intro p").textContent = datos.intro.texto;
  momentos = crearMomentos($("#momentos"), datos.momentos);
  $("#ano-texto").textContent = datos.ano.texto; $("#planes-titulo").textContent = datos.ano.planes;
  momentos.push(...crearPlanes($("#planes"), datos.planes, momentos.length));
  $("#papel").append(parrafo("para", datos.carta.para), ...datos.carta.parrafos.map((t) => parrafo("", t)), parrafo("firma", datos.carta.firma));
  contrato = await armarContrato($("#contrato"), datos.contrato, celebrar);
  $("#cierre").append(...[].concat(datos.cierre).map((t) => { const s = document.createElement("span"); s.textContent = t; return s; })); $("#final").hidden = true;
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  scrollTo(0, 0);
}
function camino() {
  const noche = $("#noche"), ano = $("#ano"), final = $("#final");
  cielo = new Polvora($("#cielo"), { noche: () => final.getBoundingClientRect().top < 0 && !final.hidden ? 0 : Math.max(0, Math.min(1, (innerHeight * .55 - noche.getBoundingClientRect().top) / (innerHeight * .5))) });
  new IntersectionObserver(([e]) => { cielo.activa = e.isIntersecting; }, { rootMargin: "-55% 0px -20% 0px" }).observe(ano);
  ano.addEventListener("click", (e) => cielo.lanzar(e.clientX, e.clientY));
  // Cada plan que aparece se celebra; el cumpleaños, más.
  hilo = tenderHilo($("#hilo"), historia, momentos, $("#sobre"), ({ plan, letrero, fiesta }) => {
    if (fiesta) setTimeout(() => celebrar(fiesta === true ? 6 : fiesta), 1500); // los días especiales del camino
    if (!plan) return;
    const r = letrero.getBoundingClientRect(), x = r.left + r.width / 2, opuesto = innerWidth - x;
    cielo.estallar(opuesto, r.top + 30, { tipo: "corazon", radio: 74 });
    if (plan.fiesta) [350, 800, 1300, 1900].forEach((ms, i) => setTimeout(() => cielo.lanzar(innerWidth * [.3, .72, .5, .25][i], innerHeight * [.2, .3, .16, .36][i]), ms));
  });
}

// La pólvora pasa por encima del papel mientras se celebra la firma.
function celebrar(cuantos = 6) {
  const c = $("#cielo"); c.classList.add("encima"); setTimeout(() => c.classList.remove("encima"), 6500);
  [0, 350, 800, 1300, 1900, 2500].slice(0, cuantos).forEach((ms, i) => setTimeout(() => cielo.lanzar(innerWidth * [.5, .25, .75, .4, .65, .5][i], innerHeight * [.28, .2, .24, .4, .16, .3][i], { tipo: "corazon" }), ms));
}

$("#volumen").addEventListener("click", (e) => {
  const b = e.currentTarget, calla = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", calla); callar(calla);
});

$("#sobre").addEventListener("click", () => {
  const carta = $("#carta"); if (carta.classList.contains("abierta")) return;
  carta.classList.add("abierta");
  setTimeout(() => {
    const papel = $("#papel"), final = $("#final");
    // El papel ocupa el lugar del sobre; el hilo termina detrás.
    $("#sobre").style.cssText = "position:absolute;left:0;right:0;pointer-events:none"; $("#sobre").tabIndex = -1;
    papel.hidden = false; $("#contrato").hidden = false; contrato.mostrar(); final.hidden = false; papel.tabIndex = -1; papel.focus({ preventScroll: true });
    scrollTo({ top: papel.getBoundingClientRect().top + scrollY - 40, behavior: "smooth" });
    tejerFinal(final);
  }, 850);
});

let ultimo;
const ubicarCierre = () => $("#final").style.setProperty("--y-cierre", `${ultimo.yCierre}px`);
function tejerFinal(final) {
  new IntersectionObserver(async ([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    ultimo = new Tejido(final.querySelector(".tela"));
    const tela = ultimo.final(); ubicarCierre();
    await ultimo.tejer(tela, 3800); final.classList.add("tejido");
    const chispas = new Polvora(final.querySelector(".chispas")); let aLaVista = false;
    new IntersectionObserver(([v]) => { chispas.activa = aLaVista = v.isIntersecting; }, { threshold: .4 }).observe(final);
    final.addEventListener("click", (e) => { const r = final.getBoundingClientRect(); chispas.lanzar(e.clientX - r.left, e.clientY - r.top, { tipo: "corazon" }); });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setInterval(() => { // el corazón tejido late
      if (!aLaVista || document.hidden) return;
      ultimo.cambiar(ultimo.final(true)); setTimeout(() => ultimo.cambiar(ultimo.final()), 330);
    }, 1500);
  }, { threshold: .45 }).observe(final);
}

// Si el lienzo cambia de tamaño después de medirlo, se vuelve a dibujar para que no quede estirado.
new ResizeObserver(() => {
  const c = $("#sueter"); if (abierto || !c?.clientWidth || (c.clientWidth === sueter.W && c.clientHeight === sueter.H)) return;
  sueter.medir(); sueter.dibujar(sueter.portada(listo ? null : cifras())); acomodar();
}).observe($("#sueter"));

let ancho = innerWidth, alto = innerHeight, espera;
addEventListener("resize", () => {
  clearTimeout(espera);
  espera = setTimeout(() => {
    const cambioAncho = innerWidth !== ancho; if (!cambioAncho && innerHeight === alto) return;
    ancho = innerWidth; alto = innerHeight;
    if (!abierto) { sueter.medir(); sueter.dibujar(sueter.portada(listo ? null : cifras())); acomodar(); }
    else if (cambioAncho) { hilo?.retrazar(); if (ultimo) { ultimo.medir(); ultimo.dibujar(ultimo.final()); ubicarCierre(); } }
  }, 120);
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !listo && !abierto && resto() === 0) alistar(); });
tic();

// Solo en local: ?mifirma abre la mesa para que quien hace el regalo deje su propia firma.
if (q.has("mifirma")) promesa.then(async (d) => {
  const trazos = await pedirFirma(d.contrato.el); if (!trazos) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(trazos)], { type: "application/json" })); a.download = "mi-firma.json"; a.click();
});
