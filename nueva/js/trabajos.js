// Página aparte con todos los trabajos. Una sección sin material no aparece. Las fotos grandes, los 360 y los vídeos
// se descargan solo al abrirlos, y hay un único visor con un único lienzo WebGL.
import { TEXTOS } from "./textos.js?v=202612302032";
import "./textos_paginas.js?v=202612302032";
import "./textos_rediseno.js?v=202612302032";
import { descripcion } from "./descripcion.js?v=202612302032";
import { TRABAJOS } from "./trabajos_datos.js?v=202612302032";
import { montarVisor, pieza } from "./visor.js?v=202612302032";

const $ = (s) => document.querySelector(s);
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
// hay navegadores y visores que no dejan guardar nada: entonces, el idioma del navegador
const guardado = () => { try { return localStorage.getItem("idioma"); } catch { return null; } };
const guardar = (l) => { try { localStorage.setItem("idioma", l); } catch { /* sin guardar */ } };
let idioma = guardado() || (navigator.language?.toLowerCase().startsWith("es") ? "es" : "en");
const t = (k) => TEXTOS[idioma][k] ?? k;

const SECCIONES = [
  { id: "renders", carpeta: "r", grupos: TRABAJOS.renders },
  { id: "tours", carpeta: "p", grupos: TRABAJOS.tours, marca: "360" },
  { id: "videos", carpeta: "v", grupos: [{ fotos: TRABAJOS.videos }], marca: "▶", ancha: true },
  { id: "webs", carpeta: "w", grupos: TRABAJOS.webs, ancha: true },
].map((s) => ({ ...s, piezas: s.grupos.flatMap((g) => g.fotos.map((f) => ({ ...f, obra: g.obra }))) })).filter((s) => s.piezas.length);
const nombre = (p) => (p.obra ? `${p.obra} · ${p[idioma]}` : p[idioma]);
const abrir = montarVisor({ t, nombre });

function pintar() {
  document.documentElement.lang = idioma; descripcion(idioma); document.title = `${t("tr.titulo")} · Off-Plan Studio`;
  document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t(e.dataset.t); });
  $("#idioma").textContent = idioma === "es" ? "EN" : "ES";
  document.querySelectorAll("[data-t-aria]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.tAria)); });
  $("#idioma").setAttribute("aria-label", idioma === "es" ? "Switch to English" : "Cambiar a español");
  const caja = $("#secciones"), indice = $("#indice"); caja.textContent = indice.textContent = "";
  for (const s of SECCIONES) {
    const a = el("a", "", t(`tr.${s.id}`)); a.href = `#${s.id}`; indice.append(a);
    const sec = el("section", "tr-seccion"); sec.id = s.id;
    const cab = el("div", "cabecera"); cab.append(el("h2", "", t(`tr.${s.id}`)), el("p", "", t(`tr.${s.id}.d`))); sec.append(cab);
    let i = 0;
    for (const g of s.grupos) {
      if (g.obra) { const h = el("h3", "tr-obra", g.obra); if (s.id === "renders") h.id = `obra-${g.fotos[0].src.split("_")[0]}`; h.append(el("span", "", g.ciudad)); sec.append(h); }
      const r = el("div", `tr-rejilla${s.ancha ? " ancha" : ""}`);
      for (const _ of g.fotos) r.append(pieza(s, i++, idioma, abrir));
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

$("#idioma").addEventListener("click", () => { idioma = idioma === "es" ? "en" : "es"; guardar(idioma); pintar(); });
pintar();
const irAlAncla = () => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); };
irAlAncla();
if (document.readyState !== "complete") addEventListener("load", irAlAncla, { once: true });   // el suave se cortaba al cargar y se quedaba arriba
