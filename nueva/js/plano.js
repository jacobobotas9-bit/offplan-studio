// «Del plano a la imagen»: plano 3D de la villa con puntos; al elegir una estancia cambia el render de al lado.
import { PUNTOS_VILLA, ESTANCIAS } from "./villa.js?v=202612302035";
const $ = (s) => document.querySelector(s);
export function montarPlano(idiomaActual) {
  const caja = $("#planoCaja"); if (!caja) return () => {};
  const dibujo = $("#planoDibujo"), puntos = $("#planoPuntos"), foto = $("#planoFoto"), rotulo = $("#planoRotulo"), lista = $("#planoLista");
  let planta = "pb", sala = "salon", turno = 0;
  const nombre = (s) => ESTANCIAS[s][idiomaActual() === "es" ? 0 : 1];
  function marcar() {
    caja.querySelectorAll("[data-sala]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.sala === sala));
    rotulo.textContent = nombre(sala); foto.alt = nombre(sala);
  }
  async function elegir(s) {
    sala = s; marcar(); const mio = ++turno;
    const nueva = new Image(); nueva.src = `media/plano/${s}.webp`;
    await nueva.decode().catch(() => {});
    if (mio !== turno) return;
    foto.src = nueva.src;
    foto.animate?.([{ opacity: .25 }, { opacity: 1 }], { duration: 320, easing: "ease-out" });
  }
  function pintar() {
    const salas = PUNTOS_VILLA[planta]["0"].filter((p) => !p[3]);
    dibujo.src = `media/plano/villa_${planta}_0.webp`; dibujo.alt = "";
    $("#planoMarco").dataset.planta = planta;
    puntos.replaceChildren(...salas.map(([s, x, y]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.sala = s; b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`; b.setAttribute("aria-label", nombre(s)); b.onclick = () => elegir(s); return b; }));
    lista.replaceChildren(...salas.map(([s]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.sala = s; b.textContent = nombre(s); b.onclick = () => elegir(s); return b; }));
    caja.querySelectorAll("[data-planta-de]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.plantaDe === planta));
    marcar();
  }
  caja.querySelectorAll("[data-planta-de]").forEach((b) => b.addEventListener("click", () => { planta = b.dataset.plantaDe; pintar(); elegir(PUNTOS_VILLA[planta]["0"][0][0]); }));
  pintar();
  return pintar;
}
