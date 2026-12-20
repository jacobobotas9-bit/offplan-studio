// Off-Plan Studio · web y portfolio interactivo (esqueleto, paso 4 del PLAN).
// La película de tramos sigue la skill web-fluida: imagen quieta debajo, dos <video> que se alternan,
// arranque cuando el primer fotograma está en pantalla, precarga con fetch → blob y plan B si no arranca.
import { TEXTOS, GALERIA } from "./textos.js?v=202612202214";
import { TOURS } from "./tours360.js?v=202612202214";
import { Panorama, traer } from "./panorama.js?v=202612202214";
import * as sonido from "./sonido.js?v=202612202214";
import { PLANTA5 } from "./planta5.js?v=202612202214";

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
function aplicarIdioma(l) {
  idioma = l; guardar(l);
  document.documentElement.lang = l;
  $$("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  $$("[data-t-ph]").forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  $("#idioma").textContent = l === "es" ? "EN" : "ES";
  $("#idioma").setAttribute("aria-label", l === "es" ? "Switch to English" : "Cambiar a español");
  pintarRejilla();
  if (srEstado.nota) $("#srNota").textContent = t(srEstado.nota);
  if (srEstado.botones) ponerBotones(srEstado.botones);
  if (!$("#srGaleria").hidden) mostrarFoto(galeriaIdx, false);
  if (!$("#srTours").hidden) pintarTira();
  if (!$("#srPlantas").hidden) colocarPlantas();
}
$("#idioma").addEventListener("click", () => aplicarIdioma(idioma === "es" ? "en" : "es"));

// ---------------- barra y menú ----------------
const barra = $("#barra");
const alScroll = () => barra.classList.toggle("solida", scrollY > 24);
addEventListener("scroll", alScroll, { passive: true }); alScroll();
$("#menuBoton").addEventListener("click", () => {
  const abierto = barra.classList.toggle("abierta");
  $("#menuBoton").setAttribute("aria-expanded", String(abierto));
  $("#menuBoton").textContent = t(abierto ? "nav.cerrar" : "nav.menu");
});
$$("#menu a, #menu button").forEach((a) => a.addEventListener("click", () => {
  barra.classList.remove("abierta"); $("#menuBoton").setAttribute("aria-expanded", "false"); $("#menuBoton").textContent = t("nav.menu");
}));

// ---------------- portada ----------------
const portadaVideo = $("#portadaVideo");
const pantallaGrande = () => innerWidth * devicePixelRatio > 2000 && !ahorroDatos();
// Móvil en vertical (2026-12-12): cada tramo y su imagen de llegada van en vertical (_v) cuando ya están hechos con la casa
// v10 (VERTICAL_HECHO); los demás, en horizontal, enteros y sin recortar (franjas arriba y abajo), con un aviso de girar el móvil.
const VERTICAL_HECHO = new Set(["portada", "t1_entrada", "distribuidor", "t4_maqueta", "maqueta", "t3_360", "sala360"]);
// el clip continuo y la torre existen en vertical (720×1280); sus imágenes e_torre_v también
if (EDIFICIO_CONTINUO) ["t5_continuo", "torre", "t8_planta", "planta"].forEach((n) => VERTICAL_HECHO.add(n));
const oDe = (n) => (orientacion() === "v" && VERTICAL_HECHO.has(n) ? "v" : "h");
function ponerPortada() {
  const o = oDe("portada");
  if (portadaVideo.dataset.o === o) return;
  portadaVideo.dataset.o = o;
  // la portada es el primer fotograma del vuelo: al pulsar, la cámara arranca desde ahí
  portadaVideo.poster = `media/e_portada_${o}_hd.webp`;
  if (o === "h" && pantallaGrande()) { const i = new Image(); i.src = "media/e_portada_h_4k.webp"; i.decode().then(() => { if (portadaVideo.dataset.o === "h") portadaVideo.poster = i.src; }).catch(() => {}); }
}
ponerPortada();
matchMedia("(orientation: portrait)").addEventListener("change", () => { ponerPortada(); if (!srEl.hidden) orientarShowroom(); });

// ---------------- galería de la página ----------------
const pequena = () => innerWidth < 900;
function pintarRejilla() {
  const r = $("#rejilla"); r.textContent = "";
  GALERIA.forEach((g, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<img src="img/galeria/${g.src}_m.webp" alt="" loading="lazy" decoding="async"><span></span>`;
    b.querySelector("img").alt = g[idioma]; b.querySelector("span").textContent = g[idioma];
    b.addEventListener("click", () => abrirShowroom({ galeria: i }));
    r.appendChild(b);
  });
}

// ---------------- formulario (sin conectar a ningún correo) ----------------
$("#formulario").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.currentTarget, aviso = $("#formAviso");
  const ok = f.nombre.value.trim() && f.mensaje.value.trim() && f.privacidad.checked;
  aviso.textContent = t(ok ? "form.gracias" : "form.falta");
  if (ok) f.reset();
});

// ================= SHOWROOM =================
const srEl = $("#showroom"), quieta = $("#srQuieta"), velo = $("#srVelo"), lienzo = $("#sr360");
const videos = [$("#srA"), $("#srB")];
let libre = 0;
const srEstado = { nota: null, botones: null, desdePagina: false };
let o = "h";
// Escritorio con ratón (prueba 2026-12-20, Jacobo): tras pulsar el botón, el tramo no se reproduce solo, avanza con la rueda
// (y retrocede si se sube). Versión con un fotograma clave en cada fotograma (_h_rueda.mp4) para que el salto sea instantáneo.
const RUEDA_TRAMOS = new Set(["t1_entrada"]);
const conRueda = (n) => RUEDA_TRAMOS.has(n) && oDe(n) === "h" && matchMedia("(hover: hover) and (pointer: fine)").matches;
const tramoUrl = (n) => (conRueda(n) ? `media/${n}_h_rueda.mp4` : `media/${n}_${oDe(n)}.mp4`);
const estadoUrl = (n) => `media/e_${n}_${oDe(n)}.webp`;

videos.forEach((v) => { v.muted = v.defaultMuted = true; v.playsInline = true; v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); });

// precarga: fetch → blob → objectURL, uno detrás de otro
const blobs = new Map();
let colaPrecarga = Promise.resolve();
function precargar(...urls) {
  if (ahorroDatos()) return;
  for (const u of urls) {
    if (blobs.has(u)) continue;
    const p = (colaPrecarga = colaPrecarga.then(() => fetch(u).then((r) => (r.ok ? r.blob() : null))
      .then((b) => { if (b) bajados.set(u, URL.createObjectURL(b)); }).catch(() => {})));
    blobs.set(u, p);
  }
}
const bajados = new Map();   // los que ya están enteros; si uno va a medias, el vídeo se ve mientras baja
const urlLista = (u) => bajados.get(u) || u;

function precargarImagen(url) { const i = new Image(); i.src = url; return i.decode().catch(() => {}); }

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
// la rueda (o las flechas) mueven una meta y el vídeo la sigue suavizado; al llegar al final, el tramo acaba
function conLaRueda(v, acabado, acabar) {
  const pista = $("#srRueda"); pista.hidden = false; pista.classList.remove("ida");
  const PX = 2600;                                   // píxeles de rueda para el tramo entero (unos 26 golpes de rueda)
  const dur = () => v.duration || 8;
  let meta = 0, raf = 0;
  const mover = (px) => {
    meta = Math.max(0, Math.min(dur(), meta + px * dur() / PX));
    if (meta > 0.1) pista.classList.add("ida");
    if (!raf) raf = requestAnimationFrame(paso);
  };
  const paso = () => {
    raf = 0;
    const d = meta - v.currentTime;
    if (Math.abs(d) < 0.02) { if (meta >= dur() - 0.05) { v.currentTime = dur(); acabar(); } return; }
    if (!v.seeking) v.currentTime += d * 0.16;
    raf = requestAnimationFrame(paso);
  };
  const alRodar = (e) => { e.preventDefault(); mover(e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1)); };
  const TECLAS = { ArrowDown: 120, PageDown: 600, " ": 600, ArrowUp: -120, PageUp: -600 };
  const alTeclear = (e) => { if (e.key in TECLAS) { e.preventDefault(); mover(TECLAS[e.key]); } };
  addEventListener("wheel", alRodar, { passive: false }); addEventListener("keydown", alTeclear);
  acabado.then(() => {
    removeEventListener("wheel", alRodar); removeEventListener("keydown", alTeclear);
    cancelAnimationFrame(raf); pista.hidden = true;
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

function ponerBotones(lista) {
  srEstado.botones = lista;
  const caja = $("#srBotones"); caja.textContent = "";
  for (const [clave, accion, principal] of lista) {
    const b = document.createElement("button"); b.textContent = t(clave);
    if (principal) b.classList.add("principal");
    b.addEventListener("click", accion); caja.appendChild(b);
  }
}
function nota(clave) { $("#srLeyenda").hidden = true; srEstado.nota = clave; $("#srNota").textContent = clave ? t(clave) : ""; }
function limpiarSala() {
  elegida?.(false); $("#srPuertas").hidden = true; $("#srGaleria").hidden = true; $("#srAnt").hidden = $("#srSig").hidden = false; $("#srTours").hidden = true; tour = null; if (pano) { pano.pedido++; pano.entrada = (pano.entrada || 0) + 1; }
  animPan++; panX = 0.5; quieta.style.objectPosition = "";
  srEl.classList.remove("en-galeria", "oscuro", "en-planta"); capaPuntos.hidden = true;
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
addEventListener("resize", () => { if (!srEl.hidden) { colocarPuertas(); colocarPuntos(); colocarPlantas(); } });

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
  const p = document.createElement(puntoActivo(i) ? "button" : "i");
  p.className = g === null ? "punto punto-360" : "punto"; p.style.setProperty("--i", i);
  if (g === null) p.textContent = "360"; else p.style.setProperty("--g", `${g}deg`);
  if (puntoActivo(i)) { p.classList.add("activo"); p.addEventListener("click", () => abrirPunto(i)); }
  capaPuntos.appendChild(p);
});
if (hayPuntosActivos) { capaPuntos.removeAttribute("aria-hidden"); $("#srLeyenda [data-t='ley.aviso']").dataset.t = "ley.pulsa"; }
function colocarPuntos() {
  const { W, H, iw, ih } = medidasPlano(), [kx, ky] = LENTE[o], A = ACERCA[o];
  [...capaPuntos.children].forEach((p, i) => {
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
  colocarPuertas(); colocarPuntos(); colocarPlantas();
}
function orientarShowroom() {
  const e = srEstado.actual;   // «galeria» y «punto» (render o 360 de la planta 5) no tienen imagen de llegada
  modo(e === "punto" ? "planta" : e || "portada");
  if (e && e !== "galeria" && e !== "punto") quieta.src = estadoUrl(e);
}

async function abrirShowroom({ galeria } = {}) {
  srEstado.actual = galeria === undefined ? null : "galeria"; orientarShowroom();   // la galería sigue en horizontal
  srEl.hidden = false; document.body.classList.add("en-showroom");
  limpiarSala();
  srEstado.desdePagina = galeria !== undefined;
  if (srEstado.desdePagina) { quieta.removeAttribute("src"); abrirGaleria(galeria); return; }
  srEstado.actual = "portada";
  quieta.src = estadoUrl("portada");
  precargar(tramoUrl("t1_entrada"));
  await tramo("t1_entrada", "distribuidor");
  if (!srEl.hidden) { distribuidor(); nitida("distribuidor"); }
}

function salirShowroom() {
  saltar?.(); cadenaCortada = true;
  videos.forEach((v) => { v.pause(); v.classList.remove("visible"); });
  srEl.hidden = true; document.body.classList.remove("en-showroom");
  limpiarSala(); $("#srSaltar").hidden = true;
}

function distribuidor() {
  srEstado.actual = "distribuidor"; modo("distribuidor");
  limpiarSala();
  $("#srPuertas").hidden = false;
  colocarPuertas();
  nota(o === "v" ? "sr.elige_v" : "sr.elige");
  // en el móvil en vertical la casa se ve pequeña: las placas no caben sobre las puertas y van como botones debajo
  if (srEl.classList.contains("apaisado")) ponerBotones($$(".sr-puerta:not(:disabled)").map((b) => [b.querySelector("span").dataset.t, () => entrarSala(b.dataset.sala)]));
  if (o === "v") ensenarPuertas();
  precargar(tramoUrl("t3_360"), tramoUrl("t4_maqueta"));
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
  async maqueta() {
    // con el clip continuo se precarga solo ese en lugar de t5, t6 y t7
    precargar(...(EDIFICIO_CONTINUO ? [tramoUrl("t5_continuo")] : [tramoUrl("t5_edificio"), tramoUrl("t6_dron"), tramoUrl("t7_torre")]), tramoUrl("t8_planta"));
    await tramo("t4_maqueta", "maqueta");
    if (srEl.hidden) return;
    srEstado.actual = "maqueta"; nitida("maqueta");
    ponerBotones([["sr.edificio", verEdificio, true], ["sr.volver", volverALaCasa]]);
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
  if (srEl.hidden) return;
  modo("torre"); quieta.src = estadoUrl("torre"); srEstado.actual = "torre"; nitida("torre");
  if (!(await elegirPlanta())) return;
  await tramo("t8_planta", "planta");
  if (srEl.hidden) return;
  mostrarPlanta();
}
function mostrarPlanta() {
  modo("planta"); quieta.src = estadoUrl("planta");
  srEstado.actual = "planta"; srEl.classList.add("oscuro");
  nota(null); $("#srLeyenda").hidden = false;
  colocarPuntos(); capaPuntos.hidden = false; capaPuntos.offsetWidth; srEl.classList.add("en-planta"); nitida("planta");
  ponerBotones([["sr.volver", volverALaCasa], ["portada.contacto", () => { salirShowroom(); location.hash = "#contacto"; }, true]]);
}

// ----- planta 5: un punto abre su render (como la galería) o su 360; «Volver a la planta» deja la planta como estaba -----
async function abrirPunto(i) {
  const d = PLANTA5[i]; if (!d) return;
  capaPuntos.hidden = true; $("#srLeyenda").hidden = true; srEstado.actual = "punto";
  const volver = [["sr.volverplanta", volverALaPlanta, true], ["sr.volver", volverALaCasa]];
  if (d.img) {
    srEl.classList.add("en-galeria"); $("#srGaleria").hidden = false; $("#srAnt").hidden = $("#srSig").hidden = true;
    const img = $("#srFoto"); img.classList.remove("visible"); $("#srPie").textContent = d[idioma] || ""; $("#srCuenta").textContent = "";
    const n = new Image(); n.src = d.img; await n.decode().catch(() => {});
    img.src = d.img; img.alt = d[idioma] || ""; img.classList.add("visible");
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
function volverALaPlanta() {
  srEl.classList.remove("en-galeria"); $("#srGaleria").hidden = true; $("#srAnt").hidden = $("#srSig").hidden = false;
  lienzo.classList.remove("visible"); lienzo.hidden = true; nota(null);
  srEstado.actual = "planta"; $("#srLeyenda").hidden = false; capaPuntos.hidden = false;
  ponerBotones([["sr.volver", volverALaCasa], ["portada.contacto", () => { salirShowroom(); location.hash = "#contacto"; }, true]]);
}

// ----- galería (álbum y página) -----
let galeriaIdx = 0;
function abrirGaleria(i) {
  srEl.classList.add("en-galeria");
  $("#srGaleria").hidden = false;
  mostrarFoto(i, true);
  ponerBotones(srEstado.desdePagina ? [] : [["sr.volver", volverALaCasa]]);
}
function mostrarFoto(i, fundido) {
  galeriaIdx = (i + GALERIA.length) % GALERIA.length;
  const g = GALERIA[galeriaIdx], img = $("#srFoto");
  const src = `img/galeria/${g.src}${pequena() ? "_m" : ""}.webp`;
  $("#srPie").textContent = g[idioma];
  $("#srCuenta").textContent = `${galeriaIdx + 1} / ${GALERIA.length}`;
  if (img.getAttribute("src") === src) return;
  if (fundido) img.classList.remove("visible");
  const n = new Image(); n.src = src;
  n.decode().catch(() => {}).then(() => { img.src = src; img.alt = g[idioma]; img.classList.add("visible"); });
  const sig = GALERIA[(galeriaIdx + 1) % GALERIA.length];
  new Image().src = `img/galeria/${sig.src}${pequena() ? "_m" : ""}.webp`;
}
$("#srAnt").addEventListener("click", () => mostrarFoto(galeriaIdx - 1, true));
$("#srSig").addEventListener("click", () => mostrarFoto(galeriaIdx + 1, true));
{ // deslizar con el dedo
  let x0 = null;
  $("#srGaleria").addEventListener("pointerdown", (e) => { x0 = e.clientX; });
  $("#srGaleria").addEventListener("pointerup", (e) => {
    if (x0 === null) return; const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 50) mostrarFoto(galeriaIdx + (d < 0 ? 1 : -1), true);
  });
}

// ----- controles generales -----
$$("[data-abrir-showroom]").forEach((b) => b.addEventListener("click", () => abrirShowroom()));
$("#srSalir").addEventListener("click", salirShowroom);
$("#srSaltar").addEventListener("click", () => saltar?.());
addEventListener("keydown", (e) => {
  if (srEl.hidden) return;
  if (e.key === "Escape") salirShowroom();
  if (!$("#srGaleria").hidden && e.key === "ArrowRight") mostrarFoto(galeriaIdx + 1, true);
  if (!$("#srGaleria").hidden && e.key === "ArrowLeft") mostrarFoto(galeriaIdx - 1, true);
});
sonido.preparar($("#srSonido"));

// ---------------- arranque ----------------
aplicarIdioma(idioma);
addEventListener("load", () => {
  // con la portada en marcha, se baja ya el primer tramo (no con ahorro de datos)
  (window.requestIdleCallback || setTimeout)(() => { precargar(tramoUrl("t1_entrada")); });
});

// ?sala=planta abre directamente la planta 5 con sus puntos (para probar planta5.js sin hacer el recorrido)
if (new URLSearchParams(location.search).get("sala") === "planta") {
  orientarShowroom(); srEl.hidden = false; document.body.classList.add("en-showroom"); limpiarSala(); mostrarPlanta();
}
// ?sala=distribuidor abre el portfolio directamente en la casa (para enlazar o hacer capturas)
if (new URLSearchParams(location.search).get("sala") === "distribuidor") {
  abrirShowroom();
  const corta = () => (saltar ? saltar() : setTimeout(corta, 30));
  corta();
}

// prueba automática del recorrido (solo en local, con ?autoprueba=<puerto>)
if (new URLSearchParams(location.search).has("autoprueba")) import("./autoprueba.js?v=202612202214");
