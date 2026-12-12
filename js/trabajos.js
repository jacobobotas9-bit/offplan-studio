// Página aparte con todos los trabajos. Una sección sin material no aparece. Las fotos grandes, los 360 y los vídeos
// se descargan solo al abrirlos, y hay un único visor con un único lienzo WebGL.
import { TEXTOS } from "./textos.js?v=202612121753";
import { TRABAJOS } from "./trabajos_datos.js?v=202612121753";
import { Panorama } from "./panorama.js?v=202612121753";

const $ = (s) => document.querySelector(s);
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
// hay navegadores y visores que no dejan guardar nada: entonces, el idioma del navegador
const guardado = () => { try { return localStorage.getItem("idioma"); } catch { return null; } };
const guardar = (l) => { try { localStorage.setItem("idioma", l); } catch { /* sin guardar */ } };
let idioma = guardado() || (navigator.language?.toLowerCase().startsWith("es") ? "es" : "en");
const t = (k) => TEXTOS[idioma][k] ?? k;
const M = "media_trabajos/", GRIS = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAAAAAAALAAAAAABAAEAAAIBRAA7";

const SECCIONES = [
  { id: "renders", carpeta: "r", grupos: TRABAJOS.renders },
  { id: "tours", carpeta: "p", grupos: TRABAJOS.tours, marca: "360" },
  { id: "videos", carpeta: "v", grupos: [{ fotos: TRABAJOS.videos }], marca: "▶", ancha: true },
  { id: "webs", carpeta: "w", grupos: TRABAJOS.webs, ancha: true },
].map((s) => ({ ...s, piezas: s.grupos.flatMap((g) => g.fotos.map((f) => ({ ...f, obra: g.obra }))) })).filter((s) => s.piezas.length);
const nombre = (p) => (p.obra ? `${p.obra} · ${p[idioma]}` : p[idioma]);

function pintar() {
  document.documentElement.lang = idioma; document.title = `${t("tr.titulo")} · Off-Plan Studio`;
  document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t(e.dataset.t); });
  $("#idioma").textContent = idioma === "es" ? "EN" : "ES";
  $("#idioma").setAttribute("aria-label", idioma === "es" ? "Switch to English" : "Cambiar a español");
  for (const [b, k] of [["#visorAnt", "tr.ant"], ["#visorSig", "tr.sig"], ["#visorCerrar", "tr.cerrar"]]) $(b).setAttribute("aria-label", t(k));
  const caja = $("#secciones"), indice = $("#indice"); caja.textContent = indice.textContent = "";
  for (const s of SECCIONES) {
    const a = el("a", "", t(`tr.${s.id}`)); a.href = `#${s.id}`; indice.append(a);
    const sec = el("section", "tr-seccion"); sec.id = s.id;
    const cab = el("div", "cabecera"); cab.append(el("h2", "", t(`tr.${s.id}`)), el("p", "", t(`tr.${s.id}.d`))); sec.append(cab);
    let i = 0;
    for (const g of s.grupos) {
      if (g.obra) { const h = el("h3", "tr-obra", g.obra); h.append(el("span", "", g.ciudad)); sec.append(h); }
      const r = el("div", `tr-rejilla${s.ancha ? " ancha" : ""}`);
      for (const f of g.fotos) {
        const b = el("button", "tr-pieza"), m = el("span", "tr-marco"), img = el("img"), n = i++;
        img.loading = "lazy"; img.decoding = "async"; img.alt = ""; img.src = `${M}${s.carpeta}/${f.src}${s.id === "videos" ? "" : "_m"}.webp`;
        m.append(img); if (s.marca) m.append(el("span", "tr-marca", s.marca));
        b.append(m, el("span", "tr-nombre", f[idioma])); b.addEventListener("click", () => abrir(s, n)); r.append(b);
      }
      sec.append(r);
    }
    caja.append(sec);
  }
  marcar();
}

// ---------------- sección en la que se está ----------------
let actual;
function marcar() {
  const y = innerHeight * 0.35; let act = SECCIONES[0].id;
  for (const s of SECCIONES) if (document.getElementById(s.id).getBoundingClientRect().top < y) act = s.id;
  if (act === actual && $("#indice [aria-current]")) return; actual = act;
  for (const a of $("#indice").children) {
    if (a.hash !== `#${act}`) { a.removeAttribute("aria-current"); continue; }
    a.setAttribute("aria-current", "true"); $("#indice").scrollLeft = a.offsetLeft - ($("#indice").clientWidth - a.offsetWidth) / 2;   // en el móvil, que no quede cortada
  }
}
let pend = false;
addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; marcar(); }); } }, { passive: true });

// ---------------- visor ----------------
const visor = $("#visor"), caja = $("#visorCaja"); let sec, idx, pano, turno = 0;
const vaciar = () => { const v = caja.querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } caja.textContent = ""; };
function abrir(s, i) { sec = s; if (!visor.open) visor.showModal(); document.documentElement.style.overflow = "hidden"; ver(i); }
async function ver(i) {
  const n = sec.piezas.length, yo = ++turno; idx = (i + n) % n; const p = sec.piezas[idx], url = `${M}${sec.carpeta}/${p.src}`;
  vaciar(); $("#visorPie").textContent = nombre(p); $("#visorCuenta").textContent = `${idx + 1} / ${n}`;
  if (sec.id === "videos") {
    const v = el("video"); Object.assign(v, { controls: true, playsInline: true, muted: true, poster: `${url}.webp`, src: `${url}.mp4` }); caja.append(v); v.play().catch(() => {}); return;
  }
  if (sec.id === "tours") {
    try {
      if (!pano || pano.perdido) { pano = new Panorama(el("canvas")); pano.mezcla = 1; }
      await pano.cargar(GRIS, `${url}.webp`); if (yo !== turno || !visor.open) return;
      pano.yaw = pano.pitch = 0; pano.fov = 75; caja.append(pano.c); pano.pinta();
    } catch { if (yo === turno) caja.append(el("p", "", t("tr.error"))); }
    return;
  }
  const img = el("img"); img.alt = nombre(p); img.src = `${url}.webp`; img.onerror = () => { if (yo === turno) caja.replaceChildren(el("p", "", t("tr.error"))); }; caja.append(img);
  new Image().src = `${M}${sec.carpeta}/${sec.piezas[(idx + 1) % n].src}.webp`;
}
$("#visorAnt").addEventListener("click", () => ver(idx - 1));
$("#visorSig").addEventListener("click", () => ver(idx + 1));
$("#visorCerrar").addEventListener("click", () => visor.close());
visor.addEventListener("close", () => { if (visor.open) return; turno++; vaciar(); document.documentElement.style.overflow = ""; });
addEventListener("keydown", (e) => { if (!visor.open || e.target.tagName === "VIDEO") return; if (e.key === "ArrowLeft") ver(idx - 1); if (e.key === "ArrowRight") ver(idx + 1); });
let x0 = null;                                                           // deslizar con el dedo solo en las fotos: en el 360 se mira alrededor
caja.addEventListener("touchstart", (e) => { x0 = e.target.tagName === "IMG" && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
caja.addEventListener("touchend", (e) => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) ver(idx + (d < 0 ? 1 : -1)); x0 = null; });

$("#idioma").addEventListener("click", () => { idioma = idioma === "es" ? "en" : "es"; guardar(idioma); pintar(); });
pintar();
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
