// Páginas sencillas (servicios, ficha, legales): idioma, menú del móvil y, si la página lo lleva, el visor con las piezas
// de Fernando el Santo. Cuando haya más fichas, la obra se leerá de la propia página.
import { TEXTOS } from "./textos.js?v=202612310058";
import "./textos_paginas.js?v=202612310058";
import "./textos_rediseno.js?v=202612310058";
import { descripcion } from "./descripcion.js?v=202612310058";
import { TRABAJOS } from "./trabajos_datos.js?v=202612310058";
import { montarVisor, pieza } from "./visor.js?v=202612310058";
import { montarMenu } from "./menu.js?v=202612310058";
const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
const guardado = () => { try { return localStorage.getItem("idioma"); } catch { return null; } };
let idioma = guardado() || (navigator.language?.toLowerCase().startsWith("es") ? "es" : "en");
const t = (k) => TEXTOS[idioma][k] ?? TEXTOS.es[k] ?? k;

const OBRA = "Fernando el Santo", fotos = (g) => g.find((x) => x.obra === OBRA).fotos;
const SEC = {
  renders: { id: "renders", carpeta: "r", piezas: fotos(TRABAJOS.renders) },
  tours: { id: "tours", carpeta: "p", piezas: fotos(TRABAJOS.tours), marca: "360" },
  videos: { id: "videos", carpeta: "v", marca: "▶", piezas: [{ src: "fs_recorrido", es: TEXTOS.es["fs.video.n"], en: TEXTOS.en["fs.video.n"] }] },
};
const abrir = $("#visor") && montarVisor({ t, nombre: (p) => `${OBRA} · ${p[idioma]}` });
$$("[data-ver]").forEach((b) => b.addEventListener("click", () => { const [s, i] = b.dataset.ver.split(":"); abrir(SEC[s], +i); }));

function pintar() {
  document.documentElement.lang = idioma; descripcion(idioma); document.title = t(document.documentElement.dataset.titulo);
  $$("[data-t]").forEach((e) => { e.textContent = t(e.dataset.t); });
  $$("[data-t-alt]").forEach((e) => { e.alt = t(e.dataset.tAlt); });
  $$("[data-t-aria]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.tAria)); });
  $("#idioma").textContent = idioma === "es" ? "EN" : "ES";
  $("#idioma").setAttribute("aria-label", idioma === "es" ? "Switch to English" : "Cambiar a español");
  $$("[data-piezas]").forEach((r) => { const s = SEC[r.dataset.piezas]; r.replaceChildren(...s.piezas.map((_, i) => pieza(s, i, idioma, abrir))); });
}
$("#idioma").addEventListener("click", () => { idioma = idioma === "es" ? "en" : "es"; try { localStorage.setItem("idioma", idioma); } catch { /* sin guardar */ } pintar(); });
montarMenu(t);
pintar();
