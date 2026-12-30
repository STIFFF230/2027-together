// El contenido viaja cifrado. La clave va en el enlace, después de "#", y nunca llega al servidor.
export const enPublico = location.hostname.endsWith("github.io");

const imagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("No abrió una foto")); i.src = src; });
const pedir = async (url) => { const r = await fetch(url, { cache: "no-cache" }); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };

export async function cargar(alTenerTextos) {
  const texto = location.hash.slice(1);
  let abrir;
  if (texto) {
    const cruda = Uint8Array.from(atob(texto.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
    const clave = await crypto.subtle.importKey("raw", cruda, "AES-GCM", false, ["decrypt"]);
    abrir = async (n) => { const b = await (await pedir(`datos/${n}.bin`)).arrayBuffer(); return crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, clave, b.slice(12)); };
  } else if (enPublico) throw new Error("sin clave");

  const datos = abrir ? JSON.parse(new TextDecoder().decode(await abrir("contenido"))) : await (await pedir("privado/contenido.json")).json();
  alTenerTextos?.(datos); // los textos no esperan a las fotos
  await Promise.all(datos.momentos.map(async (m) => {
    await Promise.all((m.fotos || []).map(async (f) => {
      f.img = await imagen(abrir ? URL.createObjectURL(new Blob([await abrir(f.src)], { type: "image/jpeg" })) : `privado/fotos/${f.src.split("/").map(encodeURIComponent).join("/")}`);
    }));
  }));
  return datos;
}
