// La descripción de la página, en el idioma elegido: el español está en content y el inglés en data-en.
export function descripcion(idioma) {
  const m = document.querySelector('meta[name="description"]'); if (!m) return;
  m.dataset.es ??= m.content; m.content = idioma === "en" ? m.dataset.en ?? m.dataset.es : m.dataset.es;
}
