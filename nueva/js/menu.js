// Menú del móvil, el mismo en todas las páginas: se cierra al elegir, con Esc, al pulsar fuera y al salir de él con el tabulador.
export function montarMenu(t) {
  const barra = document.querySelector("#barra"), boton = document.querySelector("#menuBoton"), menu = document.querySelector("#menu");
  const poner = (abierto) => {
    barra.classList.toggle("abierta", abierto); boton.setAttribute("aria-expanded", String(abierto));
    boton.dataset.t = abierto ? "nav.cerrar" : "nav.menu"; boton.textContent = t(boton.dataset.t);
  };
  const abierto = () => barra.classList.contains("abierta");
  boton.addEventListener("click", () => poner(!abierto()));
  menu.addEventListener("click", (e) => { if (e.target.closest("a, button")) poner(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && abierto()) { poner(false); boton.focus(); } });
  document.addEventListener("click", (e) => { if (abierto() && !barra.contains(e.target)) poner(false); });
  barra.addEventListener("focusout", (e) => { if (abierto() && e.relatedTarget && !barra.contains(e.relatedTarget)) poner(false); });
}
