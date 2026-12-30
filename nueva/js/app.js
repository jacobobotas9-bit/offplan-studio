// Off-Plan Studio · web y portfolio interactivo (esqueleto, paso 4 del PLAN).
// La película de tramos sigue la skill web-fluida: imagen quieta debajo, dos <video> que se alternan,
// arranque cuando el primer fotograma está en pantalla, precarga con fetch → blob y plan B si no arranca.
import { TEXTOS, GALERIA } from "./textos.js?v=202612310058";
import "./textos_paginas.js?v=202612310058";
import "./textos_rediseno.js?v=202612310058";
import { TOURS } from "./tours360.js?v=202612310058";
import { Panorama, traer } from "./panorama.js?v=202612310058";
import * as sonido from "./sonido.js?v=202612310058";
import { PLANTA5 } from "./planta5.js?v=202612310058";
import { CASAS, PUNTOS_VILLA, ESTANCIAS } from "./villa.js?v=202612310058";
import { CINE } from "./cine.js?v=202612310058";
import { montarMenu } from "./menu.js?v=202612310058";
import { montarPlano } from "./plano.js?v=202612310058";
import { descripcion } from "./descripcion.js?v=202612310058";

// Un solo clip continuo (Unreal) en vez de t5_edificio + t6_dron + t7_torre; acaba en el encuadre «torre». false = comportamiento anterior.
const EDIFICIO_CONTINUO = true;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

const conexion = navigator.connection;
const movimientoReducido = matchMedia("(prefers-reduced-motion: reduce)");
const ahorroDatos = () => !!conexion?.saveData || ["slow-2g", "2g"].includes(conexion?.effectiveType);
const sencilla = () => movimientoReducido.matches || ahorroDatos()
  || (navigator.deviceMemory ?? 8) <= 3 || (navigator.hardwareConcurrency ?? 8) <= 4;
const orientacion = () => (matchMedia("(orientation: portrait)").matches ? "v" : "h");

// ---------------- idioma ----------------
// hay navegadores y visores que no dejan guardar nada: entonces, el idioma del navegador
const guardado = () => { try { return localStorage.getItem("idioma"); } catch { return null; } };
const guardar = (l) => { try { localStorage.setItem("idioma", l); } catch { /* sin guardar */ } };
let idioma = guardado() || (navigator.language?.toLowerCase().startsWith("es") ? "es" : "en");
const t = (k) => TEXTOS[idioma][k] ?? TEXTOS.es[k] ?? k;
const pintarPlano = montarPlano(() => idioma);
function aplicarIdioma(l) {
  idioma = l; guardar(l);
  document.documentElement.lang = l; document.title = TEXTOS[l]["portada.pestana"]; descripcion(l);
  $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  $$("[data-t-ph]").forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  $$("[data-t-alt]").forEach((el) => { el.alt = t(el.dataset.tAlt); });
  $$("[data-t-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.tAria)); });
  $("#idioma").textContent = l === "es" ? "EN" : "ES";
  $("#idioma").setAttribute("aria-label", l === "es" ? "Switch to English" : "Cambiar a español");
  if (srEstado.nota) $("#srNota").textContent = t(srEstado.nota);
  if (srEstado.botones) ponerBotones(srEstado.botones);
  if (!$("#srGaleria").hidden) mostrarFoto(fotoIdx, false);
  if (!$("#srTours").hidden) pintarTira();
  if (!$("#srCines").hidden) pintarCines();
  if (!$("#srPlantas").hidden) colocarPlantas();
  rotularCasas(); pintarPlano();
}
$("#idioma").addEventListener("click", () => aplicarIdioma(idioma === "es" ? "en" : "es"));

// ---------------- barra y menú ----------------
const barra = $("#barra");
const alScroll = () => barra.classList.toggle("solida", scrollY > 24);
addEventListener("scroll", alScroll, { passive: true }); alScroll();
montarMenu(t);

// ---------------- portada ----------------
const pantallaGrande = () => innerWidth * devicePixelRatio > 2000 && !ahorroDatos();
// Móvil en vertical (2026-12-12): cada tramo y su imagen de llegada van en vertical (_v) cuando ya están hechos con la casa
// v10 (VERTICAL_HECHO); los demás, en horizontal, enteros y sin recortar (franjas arriba y abajo), con un aviso de girar el móvil.
const VERTICAL_HECHO = new Set(["portada", "t1_entrada", "distribuidor", "t4_sala", "sala", "t11_torre", "maqueta", "t12_urb", "t3_360", "sala360"]);
// el clip continuo y la torre existen en vertical (720×1280); sus imágenes e_torre_v también
["t9_urbanizacion", "urbmaqueta", "urbplano"].forEach((n) => VERTICAL_HECHO.add(n));
if (EDIFICIO_CONTINUO) ["t5_continuo", "torre", "t8_planta", "planta"].forEach((n) => VERTICAL_HECHO.add(n));
const oDe = (n) => (orientacion() === "v" && VERTICAL_HECHO.has(n) ? "v" : "h");
// la portada es el primer fotograma del vuelo: al pulsar, la cámara arranca desde ahí. El navegador elige la vertical o la
// horizontal (<picture>); en pantallas grandes se cambia por la de 4K cuando ya está descargada
if (orientacion() === "h" && pantallaGrande()) addEventListener("load", () => {
  const i = new Image(); i.src = "media/e_portada_h_4k.webp"; i.decode().then(() => { $("#portadaFoto").src = i.src; }).catch(() => {});
});
matchMedia("(orientation: portrait)").addEventListener("change", () => { if (!srEl.hidden) orientarShowroom(); });

const pequena = () => innerWidth < 900;
// ---------------- formulario (sin conectar a ningún correo) ----------------
const OBLIGATORIOS = ["nombre", "correo", "mensaje", "privacidad"];
const falta = (c) => !c.checkValidity() || (c.type !== "checkbox" && !c.value.trim());
const marcar = (c, mal) => { if (mal) c.setAttribute("aria-invalid", "true"); else c.removeAttribute("aria-invalid"); $(`#falta-${c.name}`).hidden = !mal; };
for (const n of OBLIGATORIOS) {
  const c = $("#formulario")[n], p = document.createElement("p");
  p.className = "falta"; p.id = `falta-${n}`; p.hidden = true; p.dataset.t = `form.f.${n}`; p.textContent = t(p.dataset.t);
  c.closest("label").after(p); c.setAttribute("aria-describedby", p.id);
  c.addEventListener(c.type === "checkbox" ? "change" : "input", () => { if (c.hasAttribute("aria-invalid") && !falta(c)) marcar(c, false); });
}
$("#formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget, aviso = $("#formAviso");
  // aún sin conectar: comprueba los campos, señala los que faltan, no envía nada y no borra lo escrito
  const mal = OBLIGATORIOS.map((n) => f[n]).filter((c) => { const m = falta(c); marcar(c, m); return m; });
  aviso.textContent = t(mal.length ? "form.falta" : "form.gracias");
  if (mal.length) mal[0].focus(); else aviso.scrollIntoView({ block: "nearest" });
});

// ================= SHOWROOM =================
const srEl = $("#showroom"), quieta = $("#srQuieta"), velo = $("#srVelo"), lienzo = $("#sr360");
const videos = [$("#srA"), $("#srB")];
let libre = 0;
const srEstado = { nota: null, botones: null, desdePagina: false };
let o = "h";
// Escritorio con ratón (prueba 2026-12-20, Jacobo): tras pulsar el botón, el tramo no se reproduce solo, avanza con la rueda
// (y retrocede si se sube). Versión con un fotograma clave en cada fotograma (_h_rueda.mp4) para que el salto sea instantáneo.
const RUEDA_TRAMOS = new Set(["t1_entrada", "t5_continuo", "t9_urbanizacion"]);   // los largos (Jacobo, 2026-12-30); los cortos van solos
const conRueda = (n) => RUEDA_TRAMOS.has(n) && oDe(n) === "h" && matchMedia("(hover: hover) and (pointer: fine)").matches;
const tramoUrl = (n) => (conRueda(n) ? `media/${n}_h_rueda.mp4` : `media/${n}_${oDe(n)}.mp4`);
const estadoUrl = (n) => `media/e_${n}_${oDe(n)}.webp`;

videos.forEach((v) => { v.muted = v.defaultMuted = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); });

// precarga: fetch → blob → objectURL, uno detrás de otro
const blobs = new Map();
let colaPrecarga = Promise.resolve();
function precargar(...urls) {
  if (ahorroDatos() || movimientoReducido.matches) return;
  for (const u of urls) {
    if (blobs.has(u)) continue;
    const p = (colaPrecarga = colaPrecarga.then(() => fetch(u).then((r) => (r.ok ? r.blob() : null))
      .then((b) => { if (b) bajados.set(u, URL.createObjectURL(b)); }).catch(() => {})));
    blobs.set(u, p);
  }
}
const bajados = new Map();   // los que ya están enteros; si uno va a medias, el vídeo se ve mientras baja
const urlLista = (u) => bajados.get(u) || u;

// decode() espera a que el navegador pinte: si no pinta (ahorro de batería, pestaña tapada) se queda colgado y no salían las puertas
async function precargarImagen(url) {
  const i = new Image(), bajada = new Promise((ok) => { i.onload = i.onerror = ok; });
  i.src = url; await bajada;
  await Promise.race([i.decode().catch(() => {}), espera(500)]);
}

const listoParaVer = (v) => new Promise((ok) => (v.requestVideoFrameCallback
  ? v.requestVideoFrameCallback(() => ok())
  : v.addEventListener("playing", () => requestAnimationFrame(() => requestAnimationFrame(ok)), { once: true })));
// primer fotograma ya decodificado (igual a la imagen quieta): se enseña parado y luego arranca. Con requestVideoFrameCallback
// sobre el vídeo aún oculto, el aviso llegaba tarde y en el móvil se saltaba el primer medio segundo (12-12)
const primerFotograma = (v) => v.readyState >= 2 ? Promise.resolve()
  : new Promise((ok) => { v.addEventListener("loadeddata", ok, { once: true }); setTimeout(ok, 800); });

let saltar = null;           // función que corta el tramo en curso
let cadenaCortada = false;   // «Saltar» en la cadena del edificio corta toda la cadena

// Reproduce un tramo y deja debajo la imagen del estado de llegada. Devuelve true si se vio entero.
// Con «siguiente», el otro <video> lo deja cargado para que la cadena siga sin pausa.
async function tramo(nombre, llegada, siguiente) {
  modo(nombre);
  const finalSrc = estadoUrl(llegada);
  const fin = precargarImagen(finalSrc);
  if (movimientoReducido.matches) { await fundirA(finalSrc); return true; } // sin vuelo de dron
  const v = videos[libre]; libre = 1 - libre;
  $("#srSaltar").hidden = false;
  fundidos++; velo.classList.remove("visible");
  if (v.dataset.tramo !== tramoUrl(nombre)) v.src = urlLista(tramoUrl(nombre));
  v.dataset.tramo = "";
  const visto = listoParaVer(v);
  let cortado = false, terminar;
  const acabado = new Promise((ok) => { terminar = ok; v.addEventListener("ended", () => ok(), { once: true }); });
  saltar = () => { cortado = true; terminar(); };
  await primerFotograma(v);
  if (!cortado && v.readyState >= 2 && v.currentTime < 0.05) v.classList.add("visible");
  if (conRueda(nombre)) { v.pause(); conLaRueda(v, acabado, () => terminar()); } else try {
    await v.play();
  } catch (e) {
    // ahorro de batería del iPhone u otro bloqueo: imagen quieta y botón (§ 4)
    const reintento = await new Promise((ok) => {
      ponerBotones([["sr.reproducir", () => ok(true), true]]);
      saltar = () => { cortado = true; terminar(); ok(false); };
    });
    if (reintento) { ponerBotones([]); saltar = () => { cortado = true; terminar(); }; return tramoTrasGesto(v, nombre, finalSrc, fin, acabado, visto); }
  }
  if (!cortado) await Promise.race([visto, acabado]);
  if (!cortado) v.classList.add("visible");
  if (siguiente) {
    const u = tramoUrl(siguiente), otro = videos[libre];
    blobs.get(u)?.then(() => { if (!cortado && !v.ended && bajados.has(u)) { otro.src = bajados.get(u); otro.dataset.tramo = u; } });
  }
  await acabado;
  await fin; quieta.src = finalSrc;
  v.pause();
  requestAnimationFrame(() => v.classList.remove("visible"));
  $("#srSaltar").hidden = true; saltar = null;
  return !cortado;
}
// en la ventana, la rueda que sobra al acabar un tramo no debe arrastrar la página; tras una pausa, la página vuelve a bajar
let ultimaRueda = -1e4;
srEl.addEventListener("wheel", (e) => {
  if (performance.now() - ultimaRueda < 350) { ultimaRueda = performance.now(); e.preventDefault(); }
}, { passive: false });
// la rueda (o las flechas) mueven una meta y el vídeo la sigue suavizado; al llegar al final, el tramo acaba
function conLaRueda(v, acabado, acabar) {
  const pista = $("#srRueda"), avance = $("#srAvance"); pista.hidden = avance.hidden = false; pista.classList.remove("ida"); avance.style.transform = "scaleX(0)";
  const dur = () => v.duration || 8;
  const PX = () => Math.max(2600, dur() * 190);      // píxeles de rueda para el tramo entero: unos 26 golpes la entrada, 63 la urbanización
  let meta = 0, raf = 0;
  // si el clip aún está bajando, la rueda no pasa de lo que ya ha llegado (saltar más allá lo dejaba congelado)
  const hasta = () => {
    if (v.src.startsWith("blob:")) return dur();
    for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + 0.05 && v.buffered.end(i) >= v.currentTime) return v.buffered.end(i) > dur() - 0.1 ? dur() : v.buffered.end(i) - 0.1;
    return v.currentTime;
  };
  const mover = (px) => {
    meta = Math.max(0, v.currentTime - 3, Math.min(hasta(), v.currentTime + 3, meta + px * dur() / PX()));   // nunca más de 3 s por delante
    if (meta > 0.1) pista.classList.add("ida");
    if (!raf) raf = requestAnimationFrame(paso);
  };
  const paso = () => {
    raf = 0;
    const d = meta - v.currentTime;
    if (Math.abs(d) < 0.02) { if (meta >= dur() - 0.05) { v.currentTime = dur(); acabar(); } return; }
    if (!v.seeking) { v.currentTime += Math.sign(d) * Math.min(Math.abs(d) * 0.16, 0.1); avance.style.transform = `scaleX(${v.currentTime / dur()})`; }   // con tope: girando rápido no da saltos
    raf = requestAnimationFrame(paso);
  };
  const alRodar = (e) => { e.preventDefault(); ultimaRueda = performance.now(); mover(e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1)); };
  const TECLAS = { ArrowDown: 120, PageDown: 600, " ": 600, ArrowUp: -120, PageUp: -600 };
  const alTeclear = (e) => { if (e.key in TECLAS && !(e.key === " " && e.target.closest?.("button"))) { e.preventDefault(); mover(TECLAS[e.key]); } };
  srEl.addEventListener("wheel", alRodar, { passive: false }); addEventListener("keydown", alTeclear);
  acabado.then(() => {
    srEl.removeEventListener("wheel", alRodar); removeEventListener("keydown", alTeclear);
    cancelAnimationFrame(raf); pista.hidden = avance.hidden = true;
  });
}
async function tramoTrasGesto(v, nombre, finalSrc, fin, acabado, visto) {
  await v.play().catch(() => {});
  await Promise.race([visto, acabado]); v.classList.add("visible");
  await acabado; await fin; quieta.src = finalSrc; v.pause();
  requestAnimationFrame(() => v.classList.remove("visible"));
  $("#srSaltar").hidden = true; saltar = null;
  return true;
}

let fundidos = 0;            // un tramo o un fundido nuevo anula el que esté a medias
async function fundirA(src) {
  const id = ++fundidos;
  await precargarImagen(src);
  if (id !== fundidos) return;
  velo.src = src; velo.classList.add("visible");
  await espera(320);
  if (id !== fundidos) return;
  quieta.src = src; velo.classList.remove("visible");
}
// al pararse, el último fotograma del vídeo (720 p) se cambia por la imagen a 1920 o, en pantallas con más píxeles, a 4K
const nitidaUrl = (n) => `media/e_${n}_${oDe(n)}_${oDe(n) === "h" && pantallaGrande() ? "4k" : "hd"}.webp`;   // en vertical, «hd» ya tiene 2560 de alto
const nitida = (n) => { if (!ahorroDatos()) fundirA(nitidaUrl(n)); };

// «Atrás» del navegador y Esc dan un paso atrás dentro del portfolio en vez de sacar de la web. La pila guarda el nivel de cada
// entrada; Chrome se salta las entradas creadas sin un gesto, así que nunca se crean al volver.
const NIVEL = { portada: 1, distribuidor: 1, galeria: 2, cine: 2, sala360: 2, sala: 2, maqueta: 3, urbmaqueta: 3, torre: 3, planta: 3, urbplano: 3, vivienda: 4, punto: 5 };
let pila = [], propio = 0, pendiente = 0, destino = null;
function retroceder(k) { propio = setTimeout(alVolver, 600); history.go(-k); }
function alVolver() {
  clearTimeout(propio); propio = 0;
  const n = pendiente, d = destino; pendiente = 0; destino = null;
  if (n && !srEl.hidden) { anotar(n); return; }
  // el navegador recoloca la página después de «popstate»: la sección se busca cuando ya ha terminado
  if (srEl.hidden) setTimeout(() => { if (d) location.hash = d; }, 60), setTimeout(() => { if (srEl.hidden) history.scrollRestoration = "auto"; }, 600);
}
function anotar(n) {
  if (!n) return;
  if (propio) { pendiente = n; return; }
  if (!pila.length) { history.scrollRestoration = "manual"; history.replaceState({ sr: 0 }, ""); pila.push(n); history.pushState({ sr: 1 }, ""); return; }
  if (n > pila.at(-1)) { pila.push(n); history.pushState({ sr: pila.length }, ""); return; }
  let k = 0; while (pila.length - k > 1 && pila.at(-2 - k) >= n) k++;
  pila.length -= k; pila[pila.length - 1] = n;
  if (k) retroceder(k);
}
function pasoAtras() {
  const b = srEstado.botones?.find(([clave]) => clave.startsWith("sr.volver"));
  if (!b) return false;
  b[1](); return true;
}
addEventListener("popstate", (e) => {
  if (propio) { alVolver(); return; }
  const i = e.state?.sr;
  if (i === undefined || srEl.hidden || i >= pila.length) return;
  pila.length = i;
  if (!i || !pasoAtras()) salirShowroom();
});
const aContacto = () => salirShowroom("#contacto");

function ponerBotones(lista) {
  srEstado.botones = lista;
  if (lista.length && !srEl.hidden) anotar(NIVEL[srEstado.actual]);
  const caja = $("#srBotones"); caja.textContent = "";
  for (const [clave, accion, principal] of lista) {
    const b = document.createElement("button"); b.textContent = t(clave);
    if (principal) b.classList.add("principal");
    b.addEventListener("click", accion); caja.appendChild(b);
  }
}
function nota(clave) { $("#srLeyenda").hidden = true; srEstado.nota = clave; $("#srNota").textContent = clave ? t(clave) : ""; }
function limpiarSala() {
  elegida?.(false); $("#srPuertas").hidden = true; $("#srGaleria").hidden = true; $("#srTours").hidden = true; tour = null; cerrarCine(); if (pano) { pano.pedido++; pano.entrada = (pano.entrada || 0) + 1; }
  animPan++; panX = 0.5; quieta.style.objectPosition = "";
  srEl.classList.remove("en-galeria", "oscuro", "en-planta"); capaPuntos.hidden = true; capaCasas.hidden = true; fichaVilla.hidden = true;
  lienzo.classList.remove("visible"); lienzo.hidden = true;
  nota(null); ponerBotones([]);
}

// Puertas en coordenadas de la imagen del distribuidor (0-1): x, y, ancho, alto. Con los vídeos de Blender se
// sacan del render (dónde cae cada puerta en el último fotograma del tramo 1).
const PUERTAS = { // horizontal: medidas en el fotograma clave C5, con margen para pulsar cómodo
  h: { iw: 16, ih: 9, r: [[0.181, 0.405, 0.065, 0.232], [0.572, 0.417, 0.07, 0.208], [0.755, 0.405, 0.063, 0.232]] },
  // vertical: e_distribuidor_v es más ancha (15:16) y se arrastra de lado; su franja central es el final del tramo 1
  v: { iw: 15, ih: 16, r: [[0.12, 0.44, 0.077, 0.146], [0.586, 0.448, 0.083, 0.131], [0.804, 0.44, 0.075, 0.146]] },
};
let panX = 0.5; // 0 = borde izquierdo de la imagen, 1 = derecho (solo el distribuidor en vertical)
const medidasPlano = () => medidas(o === "h" ? { iw: 16, ih: 9 } : { iw: 9, ih: 16 }); // los demás estados
function medidas(P = PUERTAS[o]) {
  const W = srEl.clientWidth, H = srEl.clientHeight;
  const k = (srEl.classList.contains("apaisado") ? Math.min : Math.max)(W / P.iw, H / P.ih); // object-fit: contain en el móvil en vertical; si no, cover
  return { W, H, P, iw: P.iw * k, ih: P.ih * k };
}
function colocarPuertas() {
  const { W, H, P, iw, ih } = medidas();
  const ox = (W - iw) * (o === "v" ? panX : 0.5), oy = (H - ih) / 2;
  $$(".sr-puerta").forEach((b, i) => {
    const [x, y, w, h] = P.r[i];
    Object.assign(b.style, { left: `${ox + x * iw}px`, top: `${oy + y * ih}px`, width: `${w * iw}px`, height: `${h * ih}px` });
    // la placa es más ancha que la puerta en el móvil: que no se salga de la pantalla
    const s = b.querySelector("span"), bl = ox + x * iw + (w * iw - s.offsetWidth) / 2, m = 8;
    s.style.translate = `${Math.max(m - bl, Math.min(0, W - m - (bl + s.offsetWidth)))}px 0`;
    // al arrastrar, la placa de una puerta que queda fuera de la pantalla no se queda pegada al borde
    const cx = ox + (x + w / 2) * iw, dentro = cx > 0 && cx < W;
    s.style.opacity = dentro ? "" : "0"; b.style.pointerEvents = dentro ? "" : "none";
  });
}
new ResizeObserver(() => {
  if (srEl.hidden) return;
  if (!cabeVentana()) ponerTamano(true);
  colocarPuertas(); colocarPuntos(); colocarPlantas(); colocarCasas();
}).observe(srEl);

// Planta final: la cámara se acerca y salen los puntos, primero los de render y luego los de 360. Son una muestra, no
// botones. x, y en la imagen y hacia dónde mira (grados; null = 360): cámaras reales de piso_p5.blend (camaras.json) con
// scripts/web/piso_p5/puntos_web.py, en el orden de planta5.js; hoja de comprobación: scripts/web/piso_p5/comprobar_puntos.py
const PUNTOS = [[0.6717, 0.5457, 161], [0.5623, 0.69, -165], [0.5285, 0.2142, 164], [0.4274, 0.348, -174], [0.5779, 0.3709, -109], [0.2364, 0.5781, 26], [0.3363, 0.4048, 27], [0.4271, 0.6383, null], [0.6041, 0.5728, null], [0.462, 0.2331, null], [0.3951, 0.3484, null]];
const ACERCA = { h: { x: 952 / 1920, y: 577 / 1080, k: 1.1 }, v: { x: 0.5, y: 0.5, k: 1 } };
const LENTE = { h: [1, 1], v: [35 / 50 * 16 / 9, 35 / 50 * 9 / 16] }; // en vertical, la misma cámara con 35 mm en vez de 50
const capaPuntos = $("#srPuntos");
// cada punto abre su render o su 360 en cuanto tiene datos en planta5.js (los hace otra constructora: piso de la planta 5)
const puntoActivo = (i) => !!(PLANTA5[i]?.img || PLANTA5[i]?.pano);
const hayPuntosActivos = PUNTOS.some((_, i) => puntoActivo(i));
PUNTOS.forEach(([, , g], i) => {
  if (hayPuntosActivos && !puntoActivo(i)) return;   // sin render ni 360 todavía: no se enseña un punto que no hace nada
  const p = document.createElement(puntoActivo(i) ? "button" : "i");
  p.dataset.n = i; p.className = g === null ? "punto punto-360" : "punto"; p.style.setProperty("--i", i);
  if (g === null) p.textContent = "360"; else p.style.setProperty("--g", `${g}deg`);
  if (puntoActivo(i)) { p.classList.add("activo"); p.addEventListener("click", () => abrirPunto(i)); }
  capaPuntos.appendChild(p);
});
if (hayPuntosActivos) { capaPuntos.removeAttribute("aria-hidden"); $("#srLeyenda [data-t='ley.aviso']").dataset.t = "ley.pulsa"; }
$("#srLeyenda [data-t='ley.360']").parentElement.hidden = hayPuntosActivos && !PLANTA5.some((d) => d?.pano);
function colocarPuntos() {
  const { W, H, iw, ih } = medidasPlano(), [kx, ky] = LENTE[o], A = ACERCA[o];
  [...capaPuntos.children].forEach((p) => {
    const i = +p.dataset.n;
    p.style.left = `${W / 2 + (PUNTOS[i][0] - 0.5) * kx * iw}px`; p.style.top = `${H / 2 + (PUNTOS[i][1] - 0.5) * ky * ih}px`;
  });
  srEl.style.setProperty("--acerca", `translate(${(0.5 - A.x) * iw * A.k}px, ${(0.5 - A.y) * ih * A.k}px) scale(${A.k})`);
}

// torre de frente: el nombre de cada planta a su altura. Solo se pulsa la 5. Alturas: rotulos() de scripts/web/portfolio/vuelo.py
const PLANTAS = { pulsable: 5, v: { x: 0.69, y: [.7681, .7463, .7245, .7026, .6806, .6586, .6365, .6143, .5921, .5698, .5474, .5250, .5024, .4798, .4572, .4345, .4117, .3888, .3658, .3428, .3197, .2965, .2733, .2500] },
  h: { x: 0.5973, y: [.8585, .8294, .8003, .7710, .7417, .7122, .6827, .6530, .6233, .5935, .5636, .5336, .5035, .4733, .4430, .4127, .3822, .3516, .3210, .2902, .2593, .2284, .1973, .1662] } };
const capaPlantas = $("#srPlantas");
let elegida = null;
PLANTAS.h.y.forEach((_, i) => {
  const b = document.createElement(i + 1 === PLANTAS.pulsable ? "button" : "span");
  b.style.setProperty("--i", i); b.dataset.n = i + 1; capaPlantas.appendChild(b);
});
capaPlantas.querySelector("button").addEventListener("click", () => elegida?.(true));
function colocarPlantas() {
  const { W, H, iw, ih } = medidasPlano(), { x, y } = PLANTAS[o];
  capaPlantas.style.setProperty("--alto", `${(y[0] - y[23]) / 23 * ih}px`);
  for (const b of capaPlantas.children) {
    b.textContent = `${t("sr.planta")} ${b.dataset.n}`;
    b.style.left = `${(W - iw) / 2 + x * iw}px`; b.style.top = `${(H - ih) / 2 + y[b.dataset.n - 1] * ih}px`;
  }
}
async function elegirPlanta() { // espera a que pulsen la planta 5; false si se van antes
  colocarPlantas(); capaPlantas.hidden = false; nota("sr.clicplanta"); ponerBotones([["sr.volver", volverALaCasa]]);
  const si = await new Promise((ok) => { elegida = ok; });
  elegida = null; capaPlantas.hidden = true;
  if (si) { nota(null); ponerBotones([]); }
  return si;
}

// ----- distribuidor en vertical: se arrastra de lado para ver las tres puertas -----
const sePuedeArrastrar = () => o === "v" && srEstado.actual === "distribuidor" && !$("#srPuertas").hidden;
function aplicarPan(p) {
  panX = Math.min(1, Math.max(0, p));
  quieta.style.objectPosition = `${panX * 100}% 50%`;
  colocarPuertas();
}
let animPan = 0;
function animarPan(destino, ms) {
  const id = ++animPan, desde = panX, t0 = performance.now();
  return new Promise((ok) => {
    const paso = (ahora) => {
      if (id !== animPan) return ok(false);           // lo ha cortado un arrastre
      const u = Math.min(1, (ahora - t0) / ms), s = 0.5 - 0.5 * Math.cos(Math.PI * u);
      aplicarPan(desde + (destino - desde) * s);
      u < 1 ? requestAnimationFrame(paso) : ok(true);
    };
    requestAnimationFrame(paso);
  });
}
let arrastre = null, arrastrado = false;
srEl.addEventListener("pointerdown", (e) => {
  if (!sePuedeArrastrar()) return;
  animPan++; arrastre = { x: e.clientX, p: panX }; arrastrado = false;
});
addEventListener("pointermove", (e) => {
  if (!arrastre) return;
  const dx = e.clientX - arrastre.x;
  if (Math.abs(dx) > 8) arrastrado = true;
  if (arrastrado) { const { W, iw } = medidas(); aplicarPan(arrastre.p - dx / (iw - W)); }
});
addEventListener("pointerup", () => { arrastre = null; });
addEventListener("pointercancel", () => { arrastre = null; });
let puertasEnsenadas = false;
async function ensenarPuertas() { // una vez por visita: el encuadre gira hasta cada lado y vuelve
  if (puertasEnsenadas || movimientoReducido.matches) return;
  puertasEnsenadas = true;
  await espera(500);
  (await animarPan(0.08, 1300)) && (await animarPan(0.92, 2200)) && (await animarPan(0.5, 1300));
}

// encaje del showroom según el tramo o estado que se ve: vertical si ya está hecho en vertical; si no, horizontal con franjas
function modo(n) {
  const vertical = orientacion() === "v";
  o = oDe(n);
  srEl.classList.toggle("vertical", o === "v");
  srEl.classList.toggle("apaisado", vertical && o === "h");
  colocarPuertas(); colocarPuntos(); colocarPlantas(); colocarCasas();
}
function orientarShowroom() {
  const e = srEstado.actual;   // «galeria» y «punto» (render o 360 de la planta 5) no tienen imagen de llegada
  modo(e === "punto" ? "planta" : e === "vivienda" ? "urbplano" : e || "portada");
  if (e && e !== "galeria" && e !== "punto") quieta.src = estadoUrl(e === "cine" ? "distribuidor" : e === "vivienda" ? "urbplano" : e);   // el cine va sobre la casa apagada
}

// el portfolio va en la ventana de la portada; ocupa toda la pantalla en el móvil, con «Ampliar» y en la galería de fotos
const cabeVentana = () => matchMedia("(min-width: 900px) and (min-height: 600px) and (orientation: landscape)").matches;
// con el portfolio abierto, lo que queda detrás no recibe el foco: en ventana, solo la portada que tapa; ampliado, toda la página
let inertes = [];
function aislar() {
  inertes.forEach((e) => { e.inert = false; }); inertes = [];
  if (srEl.hidden) return;
  for (let e = srEl; e !== document.body; e = e.parentElement) {
    for (const h of e.parentElement.children) if (h !== e && h.tagName !== "SCRIPT" && !h.inert) { h.inert = true; inertes.push(h); }
    if (!srEl.classList.contains("completa")) break;
  }
}
function ponerTamano(completa) {
  srEl.classList.toggle("completa", completa); document.body.classList.toggle("en-showroom", completa);
  const b = $("#srGrande"); b.hidden = !cabeVentana() || srEstado.desdePagina;
  b.dataset.t = completa ? "sr.reducir" : "sr.ampliar"; b.textContent = t(b.dataset.t);
  aislar();
}
function mostrarShowroom(completa = false) {
  srEl.hidden = false; ponerTamano(completa || !cabeVentana());
  srEl.tabIndex = -1; srEl.focus({ preventScroll: true });
  if (!srEl.classList.contains("completa")) $("#ventana").scrollIntoView({ block: "center", behavior: movimientoReducido.matches ? "instant" : "smooth" });
}
$("#srGrande").addEventListener("click", () => ponerTamano(!srEl.classList.contains("completa")));
async function abrirShowroom({ galeria } = {}) {
  srEstado.actual = galeria === undefined ? null : "galeria"; orientarShowroom();   // la galería sigue en horizontal
  srEstado.desdePagina = galeria !== undefined;
  mostrarShowroom(srEstado.desdePagina); limpiarSala(); anotar(1);
  if (srEstado.desdePagina) { quieta.removeAttribute("src"); abrirGaleria(galeria); return; }
  srEstado.actual = "portada";
  quieta.src = estadoUrl("portada");
  await tramo("t1_entrada", "distribuidor");
  if (!srEl.hidden) { distribuidor(); nitida("distribuidor"); }
}

function salirShowroom(dest) {
  saltar?.(); cadenaCortada = true;
  videos.forEach((v) => { v.pause(); v.classList.remove("visible"); });
  srEl.hidden = true; document.body.classList.remove("en-showroom");
  limpiarSala(); $("#srSaltar").hidden = true;
  aislar(); if (!dest) $(".explora")?.focus({ preventScroll: true });
  // deja el historial como estaba al entrar, para que «Atrás» no pase por el portfolio ya cerrado
  const k = !propio && pila.length && history.state?.sr === pila.length ? pila.length : 0; pila = []; pendiente = 0;
  if (k) { destino = dest ?? null; retroceder(k); } else if (propio) destino = dest ?? null;
  else { history.scrollRestoration = "auto"; if (dest) location.hash = dest; }
}

function distribuidor() {
  srEstado.actual = "distribuidor"; modo("distribuidor"); anotar(1);
  limpiarSala();
  $("#srPuertas").hidden = false;
  colocarPuertas();
  nota(o === "v" ? "sr.elige_v" : "sr.elige");
  // en el móvil en vertical la casa se ve pequeña: las placas no caben sobre las puertas y van como botones debajo
  if (srEl.classList.contains("apaisado")) ponerBotones($$(".sr-puerta:not(:disabled)").map((b) => [b.querySelector("span").dataset.t, () => entrarSala(b.dataset.sala)]));
  if (o === "v") ensenarPuertas();
  precargar(tramoUrl("t3_360"), tramoUrl("t4_sala"));
}

async function volverALaCasa() {
  limpiarSala(); modo("distribuidor");
  await fundirA(nitidaUrl("distribuidor"));
  distribuidor();
}

const SALAS = {
  async 360() {
    traer(url360(LISTA360[0])).catch(() => {});
    await tramo("t3_360", "sala360");
    if (srEl.hidden) return;
    srEstado.actual = "sala360"; nitida("sala360");
    $("#srTours").hidden = false; pintarTira(); nota("sr.elige360");
    ponerBotones([["sr.iniciar", () => ver360(0), true], ["sr.volver", volverALaCasa]]);
  },
  async cine() {
    srEstado.actual = "cine"; srEl.classList.add("en-cine", "oscuro");
    $("#srCines").hidden = false; pintarCines(); nota("sr.cineelige");
    ponerBotones([["sr.volver", volverALaCasa]]);
    verPelicula(0);   // la pulsación en la puerta es el gesto: arranca con sonido también en el móvil
  },
  async maqueta() {
    await tramo("t4_sala", "sala");
    if (!srEl.hidden) salaMaquetas();
  },
};
async function entrarSala(sala) {
  if (o === "v" && Math.abs(panX - 0.5) > 0.01) await animarPan(0.5, 350); // el tramo empieza en el centro
  limpiarSala(); SALAS[sala]();
}
$$(".sr-puerta").forEach((b) => b.addEventListener("click", () => {
  if (arrastrado) { arrastrado = false; return; }      // era un arrastre, no una pulsación
  entrarSala(b.dataset.sala);
}));

// ----- vídeos cinemáticos: la casa se apaga y la película va en grande; abajo, la tira de todas -----
const cineEl = $("#srCine");
let pelicula = null, cineCallado = false;
function pintarCines() {
  const caja = $("#srCines"); caja.textContent = "";
  CINE.forEach((f, i) => {
    const b = document.createElement("button"); b.dataset.i = i;
    const img = new Image(); img.src = `media/cine/${f.src}_t.webp`; img.alt = ""; img.width = 132; img.height = 82;
    const s = document.createElement("span"), d = document.createElement("small"); s.textContent = f[idioma]; d.textContent = f.obra;
    b.append(img, s, d); b.addEventListener("click", () => verPelicula(i)); caja.appendChild(b);
  });
  if (pelicula !== null) marcarCine();
}
function marcarCine() { $$("#srCines button").forEach((b) => b.setAttribute("aria-current", +b.dataset.i === pelicula)); }
function verPelicula(i) {
  pelicula = i; marcarCine(); nota(null);
  const f = CINE[i];
  cineEl.poster = `media/cine/${f.src}_p.webp`; cineEl.src = `media/cine/${f.src}.mp4`;
  cineEl.hidden = false; cineEl.offsetWidth; cineEl.classList.add("visible");
  // suena; si el navegador no deja, va sin sonido. Si quien mira la silencia, sigue silenciada en la siguiente
  if (cineCallado) { cineCallado = false; cineEl.muted = false; }
  cineEl.play().catch((e) => {
    if (e.name !== "NotAllowedError") return;
    cineCallado = cineEl.muted = true; cineEl.play().catch(() => {});
  });
}
cineEl.addEventListener("ended", () => { if (pelicula !== null && pelicula + 1 < CINE.length) verPelicula(pelicula + 1); });
function cerrarCine() {
  if (pelicula === null && cineEl.hidden) return;
  pelicula = null; cineEl.pause(); cineEl.removeAttribute("src"); cineEl.load();
  cineEl.classList.remove("visible"); cineEl.hidden = true; $("#srCines").hidden = true; srEl.classList.remove("en-cine");
}

// ----- 360: de la habitación en blanco a los nuestros, con la tira de todos abajo -----
let pano, tour = null;
const LISTA360 = TOURS;
const url360 = (f) => `media/360/${f.src}.webp`;
function pintarTira() {
  const caja = $("#srTours"); caja.textContent = "";
  LISTA360.forEach((f, i) => {
    const b = document.createElement("button"); b.dataset.i = i;
    const img = new Image(); img.src = `media/360/${f.src}_t.webp`; img.alt = ""; img.width = 132; img.height = 82;
    const s = document.createElement("span"), d = document.createElement("small"); s.textContent = f[idioma]; d.textContent = f.obra;
    b.append(img, s, d); b.addEventListener("click", () => ver360(i)); caja.appendChild(b);
  });
  if (tour !== null) marcar360();
}
function marcar360() {
  $$("#srTours button").forEach((b) => {
    const si = +b.dataset.i === tour; b.setAttribute("aria-current", si);
    if (si) { const c = $("#srTours"); c.scrollTo({ left: b.offsetLeft - (c.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }
  });
}
async function ver360(i) { // entra en ese 360: desde la habitación en blanco o desde otro
  tour = i; marcar360();
  const f = LISTA360[i], dentro = !lienzo.hidden;
  try {
    pano ||= new Panorama(lienzo);
    pano.dprMax = sencilla() ? 1.5 : 2;
    pano.alPerder = () => { lienzo.hidden = true; nota(null); };
    pano.alTocar = () => nota(null);
    if (!dentro) { pano.yaw = 0; ponerBotones([]); nota("sr.cargando"); await traer(url360(f)); if (tour !== i) return; lienzo.hidden = false; }
    // la habitación blanca se llena de color: el 360 empieza con el mismo encuadre que la imagen quieta y entra en un fundido lento
    const calca = f.calca && !dentro && o === "h";
    pano.pitch = calca ? f.calca.cabeceo * Math.PI / 180 : -0.16;
    const puesto = pano.poner(url360(f), f.giro, dentro ? 350 : 0);
    lienzo.style.transitionDuration = calca ? "2.2s" : "";
    if (dentro) await traer(url360(f));
    if (tour !== i) return;
    if (calca) {
      const tx = 18 / f.calca.focal, ty = Math.min(tx * 9 / 16, tx * lienzo.clientHeight / lienzo.clientWidth);   // como object-fit: cover
      pano.entrada = (pano.entrada || 0) + 1; pano.fov = Math.atan(ty) * 360 / Math.PI; pano.pinta(); lienzo.offsetWidth;
    } else pano.entrar();
    lienzo.classList.add("visible");
    if (!(await puesto) || tour !== i) return;
    nota("sr.girar");
  } catch (e) {
    console.error("360:", e); pano = null; lienzo.hidden = true; nota("sr.sin360");
  }
  ponerBotones([["sr.volver", volverALaCasa]]);
  const sig = LISTA360[i + 1]; if (sig && pano && !ahorroDatos()) traer(url360(sig)).catch(() => {});
}

// ----- sala con las dos maquetas: se elige una y la cámara se acerca -----
function salaMaquetas() {
  srEstado.actual = "sala"; modo("sala"); nitida("sala"); nota("sr.eligemaqueta");
  precargar(tramoUrl("t11_torre"), tramoUrl("t12_urb"));
  ponerBotones([["sr.maqedificio", acercarTorre, true], ["sr.maqurb", acercarUrbanizacion, true], ["sr.volver", volverALaCasa]]);
}
async function volverALaSala() {
  limpiarSala(); modo("sala");
  await fundirA(nitidaUrl("sala"));
  if (!srEl.hidden) salaMaquetas();
}
async function acercarTorre() {
  nota(null); ponerBotones([]);
  // con el clip continuo se precarga solo ese en lugar de t5, t6 y t7
  precargar(...(EDIFICIO_CONTINUO ? [tramoUrl("t5_continuo")] : [tramoUrl("t5_edificio"), tramoUrl("t6_dron"), tramoUrl("t7_torre")]), tramoUrl("t8_planta"));
  await tramo("t11_torre", "maqueta");
  if (srEl.hidden) return;
  srEstado.actual = "maqueta"; nitida("maqueta");
  ponerBotones([["sr.edificio", verEdificio, true], ["sr.volversala", volverALaSala]]);
}
async function acercarUrbanizacion() {
  nota(null); ponerBotones([]);
  await tramo("t12_urb", "urbmaqueta");
  if (!srEl.hidden) maquetaUrbanizacion();
}
// ----- maqueta → edificio → dron → despiece → planta -----
async function verEdificio() {
  ponerBotones([]);
  cadenaCortada = false;
  srEl.classList.add("oscuro");
  // se para en la torre para elegir planta; «Saltar» lleva hasta ahí
  // «edificio» y «lejos» solo eran imágenes de llegada de t5 y t6 (sin textos propios); el clip continuo acaba directo en «torre»
  const pasos = EDIFICIO_CONTINUO ? [["t5_continuo", "torre"]]
    : [["t5_edificio", "edificio"], ["t6_dron", "lejos"], ["t7_torre", "torre"]];
  for (const [i, [n, e]] of pasos.entries()) {
    if (cadenaCortada) break;
    const entero = await tramo(n, e, pasos[i + 1]?.[0]);
    if (!entero) cadenaCortada = true;
  }
  if (!srEl.hidden) elegirEnTorre();
}
async function volverAlEdificio() {
  await fundirA(nitidaUrl("torre"));
  if (srEl.hidden) return;
  limpiarSala(); srEl.classList.add("oscuro"); elegirEnTorre();
}
async function elegirEnTorre() {
  modo("torre"); quieta.src = estadoUrl("torre"); srEstado.actual = "torre"; nitida("torre");
  if (!(await elegirPlanta())) return;
  await tramo("t8_planta", "planta");
  if (srEl.hidden) return;
  mostrarPlanta();
}
const botonesPlanta = () => [["sr.volveredificio", volverAlEdificio], ["sr.volversala", volverALaSala], ["sr.volver", volverALaCasa], ["portada.contacto", aContacto, true]];
function mostrarPlanta() {
  modo("planta"); quieta.src = estadoUrl("planta");
  srEstado.actual = "planta"; srEl.classList.add("oscuro");
  nota(null); $("#srLeyenda").hidden = false;
  colocarPuntos(); capaPuntos.hidden = false; capaPuntos.offsetWidth; srEl.classList.add("en-planta"); nitida("planta");
  ponerBotones(botonesPlanta());
}

// ----- segunda maqueta: urbanización → vuelo que acaba en el plano desde arriba. Se llega con t12_urb (guion_urbanizacion.py, clic 1) -----
function maquetaUrbanizacion() {
  srEstado.actual = "urbmaqueta"; modo("urbmaqueta"); quieta.src = estadoUrl("urbmaqueta"); nitida("urbmaqueta");
  precargar(tramoUrl("t9_urbanizacion"));
  ponerBotones([["sr.urbanizacion", verUrbanizacion, true], ["sr.volversala", volverALaSala]]);
}
async function verUrbanizacion() {   // el vuelo acaba arriba: el último fotograma ya es el plano
  ponerBotones([]); srEl.classList.add("oscuro");
  await tramo("t9_urbanizacion", "urbplano");
  if (srEl.hidden) return;
  planoUrbanizacion();
}

// ----- plano desde arriba: cada casa abre las dos plantas de la villa, giradas como esa casa -----
const capaCasas = $("#srCasas"), fichaVilla = $("#srVilla");
for (const [letra] of CASAS) for (const [caja, n] of [[capaCasas, "casa"], [$("#srLetras"), "letra"]]) {
  const b = document.createElement("button"); b.className = n; b.dataset.casa = letra;
  b.addEventListener("click", () => { if (n === "casa") fichaVilla.dataset.planta = "pb"; abrirVivienda(letra); }); caja.appendChild(b);
}
function rotularCasas() {
  for (const b of $$("[data-casa]")) {
    b.setAttribute("aria-label", `${t("sr.vivienda")} ${b.dataset.casa}`);
    b.innerHTML = b.className === "casa" ? `<span>${t("sr.vivienda")}</span> ${b.dataset.casa}` : b.dataset.casa;
  }
  if (!fichaVilla.hidden) { $("#srVillaNombre").textContent = `${t("sr.vivienda")} ${fichaVilla.dataset.letra}`; ponerPlanta(fichaVilla.dataset.planta); }
}
// una planta cada vez, en grande; la flecha (o ← → y el dedo) pasa a la otra (Jacobo, 2026-12-30)
function ponerPlanta(p) {
  const nombre = (q) => t(q === "pb" ? "sr.plantabaja" : "sr.plantaalta"), otra = p === "pb" ? "pa" : "pb";
  fichaVilla.dataset.planta = p; $("#srPlantaNombre").textContent = nombre(p);
  $("#srOtraPlanta span").textContent = nombre(otra);
  for (const q of ["pb", "pa"]) $(`.villa-${q}`).inert = q !== p;
}
$("#srOtraPlanta").addEventListener("click", () => ponerPlanta(fichaVilla.dataset.planta === "pb" ? "pa" : "pb"));
{ let x0 = null;
  fichaVilla.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  fichaVilla.addEventListener("pointerup", (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > 50) ponerPlanta(d < 0 ? "pa" : "pb"); });
}
function colocarCasas() {
  const { W, H, iw, ih } = medidasPlano();
  CASAS.forEach(([, x, y], i) => {   // en vertical el plano es el mismo, con un cuarto de vuelta
    const [px, py] = o === "h" ? [x, y] : [1 - y, x], b = capaCasas.children[i];
    b.style.left = `${(W - iw) / 2 + px * iw}px`; b.style.top = `${(H - ih) / 2 + py * ih}px`;
  });
}
function planoUrbanizacion() {
  fichaVilla.hidden = true; srEl.classList.add("oscuro");
  srEstado.actual = "urbplano"; modo("urbplano"); nitida("urbplano");
  precargar(...[0, 180].flatMap((g) => ["pb", "pa"].map((p) => `media/villa_${p}_${g}.webp`)));
  rotularCasas(); capaCasas.hidden = false; nota("sr.eligevivienda");
  ponerBotones([["sr.volversala", volverALaSala], ["sr.volver", volverALaCasa]]);
}
function abrirVivienda(letra) {
  const giro = CASAS.find((c) => c[0] === letra)[3], abierta = !fichaVilla.hidden;
  fichaVilla.classList.toggle("sin-giro", !abierta);   // al abrir ya sale colocada; al cambiar de casa, gira
  if (!abierta || fichaVilla.dataset.giro !== `${giro}`) ponerPuntosVilla(giro);
  fichaVilla.dataset.giro = giro; fichaVilla.dataset.letra = letra;
  for (const b of $("#srLetras").children) b.setAttribute("aria-pressed", b.dataset.casa === letra);
  capaCasas.hidden = true; fichaVilla.hidden = false; rotularCasas();
  if (abierta) return;
  srEstado.actual = "vivienda"; srEl.classList.remove("oscuro"); nota(null);
  ponerBotones([["sr.volverplano", planoUrbanizacion, true], ["portada.contacto", aContacto]]);
}
function ponerPuntosVilla(giro) {
  for (const p of ["pb", "pa"]) $(`#srPuntos_${p}`).replaceChildren(...PUNTOS_VILLA[p][giro].map(([sitio, x, y, es360]) => {
    const b = document.createElement("button"), [es, en, mira] = ESTANCIAS[sitio];
    b.className = es360 ? "pv pv-360" : "pv"; if (es360) b.textContent = "360";
    b.setAttribute("aria-label", (idioma === "en" ? en : es) + (es360 ? " 360" : ""));
    b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`;
    b.addEventListener("click", () => abrirEstancia(es360 ? { pano: `media/villa/360_${sitio}.webp`, es, en, giro: mira } : FOTOS_VILLA.find((f) => f.sitio === sitio)));
    return b;
  }));
}
// las fotos de la villa, planta baja y luego alta: entre ellas pasan las flechas
const FOTOS_VILLA = [...PUNTOS_VILLA.pb[0], ...PUNTOS_VILLA.pa[0]].filter((p) => !p[3])
  .map(([sitio]) => ({ sitio, img: `media/villa/${sitio}.webp`, es: ESTANCIAS[sitio][0], en: ESTANCIAS[sitio][1] }));
function abrirEstancia(d) {
  fichaVilla.hidden = true; srEl.classList.add("oscuro");
  verPunto(d, FOTOS_VILLA, [["sr.volverplanta", () => {   // a la planta de la última foto vista
    if (d.img) fichaVilla.dataset.planta = PUNTOS_VILLA.pa[0].some(([sitio]) => sitio === fotos[fotoIdx].sitio) ? "pa" : "pb";
    cerrarPunto(); abrirVivienda(fichaVilla.dataset.letra); }, true], ["sr.volverplano", () => { cerrarPunto(); planoUrbanizacion(); }]]);
}

// ----- planta 5: un punto abre su render (como la galería) o su 360; «Volver a la planta» deja la planta como estaba -----
function abrirPunto(i) {
  if (!PLANTA5[i]) return;
  capaPuntos.hidden = true;
  verPunto(PLANTA5[i], PLANTA5.filter((p) => p?.img), [["sr.volverplanta", volverALaPlanta, true], ["sr.volver", volverALaCasa]]);
}
async function verPunto(d, fotosPlano, volver) {   // también lo usan los puntos de la villa
  $("#srLeyenda").hidden = true; srEstado.actual = "punto";
  if (d.img) {
    abrirFotos(fotosPlano, fotosPlano.indexOf(d));
    ponerBotones(volver); return;
  }
  try {
    pano ||= new Panorama(lienzo); pano.dprMax = sencilla() ? 1.5 : 2; pano.alTocar = () => nota(null);
    pano.alPerder = () => { lienzo.hidden = true; nota("sr.sin360"); };
    ponerBotones([]); nota("sr.cargando"); await traer(d.pano);
    lienzo.hidden = false; pano.yaw = 0; pano.pitch = -0.16;
    const puesto = pano.poner(d.pano, d.giro || 0, 0); pano.entrar(); lienzo.classList.add("visible");
    if (await puesto) nota("sr.girar");
  } catch (e) { console.error("360:", e); lienzo.hidden = true; nota("sr.sin360"); }
  ponerBotones(volver);
}
function cerrarPunto() {
  srEl.classList.remove("en-galeria"); $("#srGaleria").hidden = true;
  lienzo.classList.remove("visible"); lienzo.hidden = true; nota(null);
}
function volverALaPlanta() {
  cerrarPunto();
  srEstado.actual = "planta"; $("#srLeyenda").hidden = false; capaPuntos.hidden = false;
  ponerBotones(botonesPlanta());
}

// ----- visor de fotos: las flechas solo pasan por la lista desde la que se abrió (la galería o las fotos de ese plano) -----
let fotos = GALERIA, fotoIdx = 0;
const fotoUrl = (g) => g.img || `img/galeria/${g.src}${pequena() ? "_m" : ""}.webp`;
function abrirFotos(lista, i) {
  fotos = lista; srEl.classList.add("en-galeria"); $("#srGaleria").hidden = false;
  mostrarFoto(i, true);
}
function abrirGaleria(i) {
  abrirFotos(GALERIA, i);
  ponerBotones(srEstado.desdePagina ? [] : [["sr.volver", volverALaCasa]]);
}
function mostrarFoto(i, fundido) {
  fotoIdx = (i + fotos.length) % fotos.length;
  const g = fotos[fotoIdx], img = $("#srFoto"), src = fotoUrl(g);
  $("#srPie").textContent = g[idioma];
  $("#srCuenta").textContent = `${fotoIdx + 1} / ${fotos.length}`;
  if (img.getAttribute("src") === src) { img.alt = g[idioma]; img.classList.add("visible"); return; }
  if (fundido) img.classList.remove("visible");
  precargarImagen(src).then(() => {
    if (g !== fotos[fotoIdx]) return;   // ya se ha pasado a otra
    img.src = src; img.alt = g[idioma]; img.classList.add("visible");
  });
  new Image().src = fotoUrl(fotos[(fotoIdx + 1) % fotos.length]);
}
$("#srAnt").addEventListener("click", () => mostrarFoto(fotoIdx - 1, true));
$("#srSig").addEventListener("click", () => mostrarFoto(fotoIdx + 1, true));
{ // deslizar con el dedo
  let x0 = null;
  $("#srGaleria").addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  $("#srGaleria").addEventListener("pointerup", (e) => {
    if (x0 === null) return; const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 50) mostrarFoto(fotoIdx + (d < 0 ? 1 : -1), true);
  });
}

// ----- controles generales -----
$$("[data-abrir-showroom]").forEach((b) => b.addEventListener("click", () => (b.dataset.salaDirecta ? abrirDirecta(b.dataset.salaDirecta) : abrirShowroom())));
$("#srSalir").addEventListener("click", () => salirShowroom());
$("#srSaltar").addEventListener("click", () => saltar?.());
addEventListener("keydown", (e) => {
  if (srEl.hidden) return;
  if (e.key === "Escape" && !pasoAtras()) { if (srEl.classList.contains("completa") && !$("#srGrande").hidden) ponerTamano(false); else salirShowroom(); }
  if (!fichaVilla.hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); ponerPlanta(e.key === "ArrowRight" ? "pa" : "pb"); }
  if (!$("#srGaleria").hidden && e.key === "ArrowRight") mostrarFoto(fotoIdx + 1, true);
  if (!$("#srGaleria").hidden && e.key === "ArrowLeft") mostrarFoto(fotoIdx - 1, true);
});
sonido.preparar($("#srSonido"));

// ---------------- arranque ----------------
aplicarIdioma(idioma);

// entrar directamente en una sala: botones con data-sala-directa y enlaces index.html?sala=…
const DIRECTAS = {
  360: () => SALAS[360](), cine: () => SALAS.cine(), maqueta: () => SALAS.maqueta(),
  distribuidor: () => { distribuidor(); nitida("distribuidor"); },
  planta: mostrarPlanta, urbanizacion: maquetaUrbanizacion, urbplano: planoUrbanizacion,
};
function abrirDirecta(nombre) {
  if (!Object.hasOwn(DIRECTAS, nombre)) return;
  srEstado.desdePagina = false; srEstado.actual = nombre === "urbplano" ? nombre : "distribuidor";
  orientarShowroom(); quieta.src = estadoUrl("distribuidor");
  mostrarShowroom(); limpiarSala(); anotar(1); DIRECTAS[nombre]();
}
abrirDirecta(new URLSearchParams(location.search).get("sala"));

// «Portfolio» en el menú de las demás páginas (index.html#portfolio)
if (location.hash === "#portfolio") abrirShowroom();

// al llegar desde otra página a una sección (index.html#contacto): el desplazamiento suave se cortaba al cargar
const irAlAncla = () => { if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }); };
irAlAncla();
if (document.readyState !== "complete") addEventListener("load", irAlAncla, { once: true });

// prueba automática del recorrido (solo en local, con ?autoprueba=<puerto>)
if (new URLSearchParams(location.search).has("autoprueba")) import("./autoprueba.js?v=202612310058");
