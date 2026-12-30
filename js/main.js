import { Tejido } from "./tejido.js";
import { nevar } from "./nieve.js";
import { cargar, enPublico } from "./datos.js";
import { crearMomentos, tenderHilo } from "./camino.js";

// Medianoche del 31 de diciembre, hora de Colombia.
const ABRE = Date.parse("2027-01-01T00:00:00-05:00");
// Para probar en local: ?ver abre ya, ?en=10 abre en 10 segundos. En la página publicada no hacen nada.
const q = new URLSearchParams(enPublico ? "" : location.search);
const abre = q.has("ver") ? 0 : q.has("en") ? Date.now() + Number(q.get("en")) * 1000 : ABRE;

const $ = (s) => document.querySelector(s);
const portada = $("#portada"), historia = $("#historia"), saludo = $("#saludo"), aviso = $("#aviso"), boton = $("#abrir");
const sueter = new Tejido($("#sueter"));
let listo = false, abierto = false, datos = null;

const promesa = cargar().then((d) => { datos = d; if (!listo) { saludo.textContent = d.portada.titulo; aviso.textContent = d.portada.texto; } });
promesa.catch(() => {});
nevar($("#nieve"));

const resto = () => Math.max(0, Math.ceil((abre - Date.now()) / 1000));
const dos = (n) => String(n).padStart(2, "0");
function cifras() { const s = resto(); return dos(Math.min(99, Math.floor(s / 3600))) + dos(Math.floor(s / 60) % 60) + dos(s % 60); }

function acomodar() {
  const y = sueter.fCifras * sueter.rh;
  portada.style.setProperty("--y-etiqueta", `${y - (listo ? 104 : 82)}px`);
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
  sueter.dibujar(sueter.portada(null)); acomodar();
  saludo.textContent = datos?.portada.abre || "Ya es hora"; aviso.hidden = true; boton.hidden = false;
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
  portada.classList.add("abriendo");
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
let momentos, hilo;
async function montar() {
  $("#intro h2").textContent = datos.intro.titulo; $("#intro p").textContent = datos.intro.texto;
  momentos = crearMomentos($("#momentos"), datos.momentos);
  $("#papel").append(parrafo("para", datos.carta.para), ...datos.carta.parrafos.map((t) => parrafo("", t)), parrafo("firma", datos.carta.firma));
  $("#cierre").textContent = datos.cierre; $("#final").hidden = true;
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  scrollTo(0, 0);
}
function camino() {
  hilo = tenderHilo($("#hilo"), historia, momentos, $("#sobre"));
}

$("#sobre").addEventListener("click", () => {
  const carta = $("#carta"); if (carta.classList.contains("abierta")) return;
  carta.classList.add("abierta");
  setTimeout(() => {
    const papel = $("#papel"), final = $("#final");
    // El papel ocupa el lugar del sobre; el hilo termina detrás.
    $("#sobre").style.cssText = "position:absolute;left:0;right:0;pointer-events:none"; $("#sobre").tabIndex = -1;
    papel.hidden = false; final.hidden = false; papel.tabIndex = -1; papel.focus({ preventScroll: true });
    scrollTo({ top: papel.getBoundingClientRect().top + scrollY - 40, behavior: "smooth" });
    tejerFinal(final);
  }, 850);
});

let ultimo;
function tejerFinal(final) {
  new IntersectionObserver(async ([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    ultimo = new Tejido(final.querySelector("canvas"));
    await ultimo.tejer(ultimo.final(), 3800); final.classList.add("tejido");
  }, { threshold: .45 }).observe(final);
}

let ancho = innerWidth, alto = innerHeight, espera;
addEventListener("resize", () => {
  clearTimeout(espera);
  espera = setTimeout(() => {
    const cambioAncho = innerWidth !== ancho; if (!cambioAncho && innerHeight === alto) return;
    ancho = innerWidth; alto = innerHeight;
    if (!abierto) { sueter.medir(); sueter.dibujar(sueter.portada(listo ? null : cifras())); acomodar(); }
    else if (cambioAncho) { hilo?.retrazar(); if (ultimo) { ultimo.medir(); ultimo.dibujar(ultimo.final()); } }
  }, 120);
});
document.addEventListener("visibilitychange", () => { if (!document.hidden && !listo && !abierto && resto() === 0) alistar(); });
tic();
