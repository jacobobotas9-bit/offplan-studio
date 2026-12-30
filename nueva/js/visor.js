// Visor a pantalla completa para fotos, 360 y vídeos, con un único lienzo WebGL. Lo usan trabajos.html y las fichas.
// Cada sección: { id: "renders" | "tours" | "videos" | "webs", carpeta, piezas: [{ src, es, en }] }
import { Panorama } from "./panorama.js?v=202612310058";
const M = "media_trabajos/";
// Hacia dónde mira cada 360 al abrirse (grados desde el centro); sin esto, varios arrancaban de cara a una pared. Su miniatura sale
// de esa misma vista: scripts/web/portfolio/miniaturas_servicios.py
const GIRO = { fs_01: 25, fs_02: -85, fs_03: 125, fs_04: -65 };
// Las demás: solo el arranque; su miniatura no cambia
const BAJAR = -0.2;   // los 360 miran un poco hacia abajo al abrirse: rectos enseñaban sobre todo pared
const MIRA = { p12_01: 20, p12_03: 60, p12_04: -15, p12_05: 30, p12_06: 45, p12_07: -50, p12_08: -40, p12_09: 15, p12_10: 15, p12_11: -45,
  m58_02: 40, m58_03: 15, m58_04: 50, m58_05: 85, m58_06: 50, m58_07: 50, m58_08: 90, m58_09: -20, m58_10: 60, m58_12: -110 };
const $ = (s) => document.querySelector(s);
const el = (n, t) => { const e = document.createElement(n); if (t != null) e.textContent = t; return e; };

export function montarVisor({ t, nombre }) {
  const visor = $("#visor"), caja = $("#visorCaja"); let sec, idx, pano, turno = 0;
  const vaciar = () => { const v = caja.querySelector("video"); if (v) { v.pause(); v.removeAttribute("src"); v.load(); } caja.textContent = ""; };
  function abrir(s, i) {
    sec = s; if (!visor.open) { visor.showModal(); history.pushState({ visor: 1 }, ""); } document.documentElement.style.overflow = "hidden";
    for (const [b, k] of [["#visorAnt", "tr.ant"], ["#visorSig", "tr.sig"], ["#visorCerrar", "tr.cerrar"]]) $(b).setAttribute("aria-label", t(k));
    $("#visorAnt").hidden = $("#visorSig").hidden = s.piezas.length < 2;
    ver(i);
  }
  async function ver(i) {
    const n = sec.piezas.length, yo = ++turno; idx = (i + n) % n; const p = sec.piezas[idx], url = `${M}${sec.carpeta}/${p.src}`;
    vaciar(); $("#visorPie").textContent = nombre(p); $("#visorCuenta").textContent = n > 1 ? `${idx + 1} / ${n}` : "";
    if (sec.id === "videos") {
      const v = el("video"); Object.assign(v, { controls: true, playsInline: true, muted: true, poster: `${url}.webp`, src: `${url}.mp4` }); caja.append(v); v.play().catch(() => {}); return;
    }
    if (sec.id === "tours") {
      try {
        if (!pano || pano.perdido) { pano = new Panorama(el("canvas")); }
        pano.yaw = pano.pitch = 0;
        await pano.poner(`${url}.webp`, GIRO[p.src] ?? MIRA[p.src] ?? 0, BAJAR); if (yo !== turno || !visor.open) return;
        pano.fov = 88; caja.append(pano.c); pano.pinta();
      } catch { if (yo === turno) caja.append(el("p", t("tr.error"))); }
      return;
    }
    const img = el("img"); img.alt = nombre(p); img.src = `${url}.webp`; img.onerror = () => { if (yo === turno) caja.replaceChildren(el("p", t("tr.error"))); }; caja.append(img);
    if (n > 1) new Image().src = `${M}${sec.carpeta}/${sec.piezas[(idx + 1) % n].src}.webp`;
  }
  $("#visorAnt").addEventListener("click", () => ver(idx - 1));
  $("#visorSig").addEventListener("click", () => ver(idx + 1));
  $("#visorCerrar").addEventListener("click", () => visor.close());
  // «Atrás» cierra la ventana en vez de salir de la página
  addEventListener("popstate", () => { if (visor.open) visor.close(); });
  visor.addEventListener("close", () => { if (visor.open) return; turno++; vaciar(); document.documentElement.style.overflow = ""; if (history.state?.visor) history.back(); });
  addEventListener("keydown", (e) => { if (!visor.open || e.target.tagName === "VIDEO") return; if (e.key === "ArrowLeft") ver(idx - 1); if (e.key === "ArrowRight") ver(idx + 1); });
  let x0 = null;                                                           // deslizar con el dedo solo en las fotos: en el 360 se mira alrededor
  caja.addEventListener("touchstart", (e) => { x0 = e.target.tagName === "IMG" && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  caja.addEventListener("touchend", (e) => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) ver(idx + (d < 0 ? 1 : -1)); x0 = null; });
  return abrir;
}

export function pieza(sec, i, idioma, abrir) {
  const f = sec.piezas[i], b = el("button"), m = el("span"), img = el("img"), n = el("span", f[idioma]);
  b.className = "tr-pieza"; m.className = "tr-marco"; n.className = "tr-nombre";
  img.loading = "lazy"; img.decoding = "async"; img.alt = ""; img.src = sec.id === "tours" && f.src in GIRO ? `img/servicios/${f.src}.webp` : `${M}${sec.carpeta}/${f.src}${sec.id === "videos" ? "" : "_m"}.webp`;
  m.append(img); if (sec.marca) { const x = el("span", sec.marca); x.className = "tr-marca"; m.append(x); }
  b.append(m, n); b.addEventListener("click", () => abrir(sec, i)); return b;
}
