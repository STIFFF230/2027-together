// Cifra privado/ en datos/ para poder publicarlo en un repo público.
// Uso: node scripts/cifrar.mjs   (necesita macOS: usa "sips" para achicar las fotos)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const { subtle } = globalThis.crypto;

const raiz = join(dirname(fileURLToPath(import.meta.url)), ".."), privado = join(raiz, "privado"), salida = join(raiz, "datos");
const archivoClave = join(privado, "clave.txt");
if (!existsSync(archivoClave)) writeFileSync(archivoClave, Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64url"), { mode: 0o600 });
const texto = readFileSync(archivoClave, "utf8").trim();
const clave = await subtle.importKey("raw", Buffer.from(texto, "base64url"), "AES-GCM", false, ["encrypt"]);

const contenido = JSON.parse(readFileSync(join(privado, "contenido.json"), "utf8"));
if (!contenido.contrato.firma && !process.argv.includes("--borrador")) { console.error("Falta tu firma en el contrato. Nada se cifró."); process.exit(1); }
const faltan = contenido.momentos.filter((m) => !m.fotos?.length && !m.chat).length;
const planes = contenido.planes.filter((p) => p.pendiente).length;
if (planes && !process.argv.includes("--borrador")) { console.error(`Hay ${planes} planes por escribir en privado/contenido.json. Nada se cifró.`); process.exit(1); }
if (faltan && !process.argv.includes("--borrador")) { console.error(`Faltan ${faltan} fotos en privado/contenido.json. Nada se cifró.`); process.exit(1); }

rmSync(salida, { recursive: true, force: true }); mkdirSync(salida);
const guardar = async (nombre, datos) => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  writeFileSync(join(salida, `${nombre}.bin`), Buffer.concat([iv, Buffer.from(await subtle.encrypt({ name: "AES-GCM", iv }, clave, datos))]));
};
const tmp = mkdtempSync(join(tmpdir(), "fotos-"));
try {
  let n = 0;
  for (const m of contenido.momentos) {
    for (const f of m.fotos || []) {
    const id = `f${n++}`, jpg = join(tmp, `${id}.jpg`);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "1500", join(privado, "fotos", f.src), "--out", jpg], { stdio: "ignore" });
    await guardar(id, readFileSync(jpg)); f.src = id;
    }
  }
  await guardar("contenido", new TextEncoder().encode(JSON.stringify(contenido)));
  console.log(`${n} fotos y el texto quedaron cifrados en datos/. El enlace completo se arma con privado/clave.txt.`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
