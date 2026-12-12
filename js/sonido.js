// Sonido preparado (skill web-fluida § 8). Hoy la web va en silencio: MUSICA = null y el botón no se ve.
// Para añadir música: poner aquí la ruta de una pista (p. ej. "media/musica.m4a") y listo.
export const MUSICA = null;

let ctx, ganancia, audio;

export function preparar(boton) {
  if (!MUSICA) return;
  boton.hidden = false;
  boton.setAttribute("aria-pressed", "false");
  boton.addEventListener("click", () => alternar(boton)); // el AudioContext nace dentro del gesto
}

async function alternar(boton) {
  if (!ctx) {
    ctx = new AudioContext();
    audio = new Audio(MUSICA); audio.loop = true; audio.crossOrigin = "anonymous";
    ganancia = ctx.createGain(); ganancia.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(ganancia).connect(ctx.destination);
  }
  const encender = boton.getAttribute("aria-pressed") !== "true";
  if (encender) {
    await ctx.resume(); await audio.play().catch(() => {});
    ganancia.gain.setTargetAtTime(0.6, ctx.currentTime, 0.4);
  } else {
    ganancia.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
  }
  boton.setAttribute("aria-pressed", String(encender));
  localStorage.setItem("sonido", encender ? "1" : "0"); // se recuerda, pero nunca arranca solo
}

// Para bajar la música en el 360 o subirla al salir.
export function volumen(v) { if (ganancia) ganancia.gain.setTargetAtTime(v, ctx.currentTime, 0.4); }
