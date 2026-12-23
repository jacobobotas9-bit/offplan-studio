// Sala de vídeos cinemáticos: una entrada por película, en el orden de la tira. media/cine/<src>.mp4, <src>_t.webp
// (miniatura 264×164) y <src>_p.webp (cartel mientras carga). Las cuatro son de Unreal (películas A, B, C y D),
// comprimidas con libx264 crf 20 y tope de 6 Mbit/s.
export const CINE = [
  { src: "casa_fuera", es: "La casa del acantilado", en: "The cliff house", obra: "34 s" },
  { src: "casa_dentro", es: "La casa por dentro", en: "Inside the house", obra: "26 s" },
  { src: "torre_fuera", es: "La torre de noche", en: "The tower at night", obra: "32 s" },
  { src: "torre_dentro", es: "La torre por dentro", en: "Inside the tower", obra: "23 s" },
];
