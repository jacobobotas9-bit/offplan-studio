// Puntos de la planta 5 de la torre (la planta que sale en el despiece). Uno por punto, en el mismo orden que PUNTOS de app.js:
// primero los 7 de render y luego los 4 de 360 (cámaras reales de piso_p5.blend con scripts/web/piso_p5/puntos_web.py).
// Mientras un punto tenga null, es solo una muestra y no se pulsa. Cuando estén los renders y los 360 del piso, se rellena aquí
// y nada más (app.js no se toca):
//   render: { img: "media/planta5/salon.webp", es: "Salón", en: "Living room" }       (imagen de 1920 o más de ancho)
//   360:    { pano: "media/planta5/salon_360.webp", es: "Salón", en: "Living room", giro: 0 }   (equirectangular 2:1, 4096 × 2048)
// En cuanto haya un punto relleno, la leyenda cambia a «Pulsa un punto para ver su render o su 360».
export const PLANTA5 = [
  { img: "media/planta5/cocina.webp", es: "Cocina", en: "Kitchen" }, // render 1 · R1b
  { img: "media/planta5/salon.webp", es: "Salón", en: "Living room" }, // render 2 · R2
  { img: "media/planta5/suite.webp", es: "Suite", en: "Master bedroom" }, // render 3 · R3
  { img: "media/planta5/bano.webp", es: "Baño", en: "Bathroom" }, // render 4 · R4
  { img: "media/planta5/dormitorio.webp", es: "Dormitorio", en: "Bedroom" }, // render 5 · R5
  { img: "media/planta5/terraza.webp", es: "Terraza", en: "Terrace" }, // render 6 · R6
  { img: "media/planta5/galeria.webp", es: "Galería", en: "Gallery" }, // render 7 · R7
  null, // 360 1
  null, // 360 2
  null, // 360 3
  null, // 360 4
];
