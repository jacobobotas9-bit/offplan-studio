// Urbanización: dónde cae cada casa en el plano desde arriba (centro, 0-1) y los puntos de render y 360 de la villa tipo.
// Las seis villas son la misma, girada: arriba en el plano D, E y F (giro 0); abajo A, B y C (media vuelta).
// Recortes villa_<planta>_<giro>.webp y puntos: marca/villa/web/, que hace scripts/web/villa/recortes_web.py
export const CASAS = [["A", 0.676, 0.66, 180], ["B", 0.522, 0.66, 180], ["C", 0.328, 0.743, 180], ["D", 0.676, 0.333, 0], ["E", 0.52, 0.333, 0], ["F", 0.324, 0.257, 0]];
// [estancia, x, y, 1 si es un 360]. Cada punto abre media/villa/<estancia>.webp o media/villa/360_<estancia>.webp
export const PUNTOS_VILLA = {"pb": {"0": [["salon", 0.2689, 0.6381], ["cocina", 0.5195, 0.6454], ["comedor", 0.4638, 0.6512], ["invitados", 0.1532, 0.7387], ["porche", 0.3398, 0.4305], ["comedor-salon", 0.3557, 0.583, 1]], "180": [["salon", 0.7237, 0.3542], ["cocina", 0.4756, 0.347], ["comedor", 0.5307, 0.3413], ["invitados", 0.836, 0.2563], ["porche", 0.6551, 0.5607], ["comedor-salon", 0.6381, 0.4084, 1]]},
  "pa": {"0": [["suite", 0.2438, 0.3649], ["bano_suite", 0.2361, 0.6333], ["dormitorio2", 0.5365, 0.4579], ["suite", 0.235, 0.4439, 1]], "180": [["suite", 0.7652, 0.6214], ["bano_suite", 0.7681, 0.3529], ["dormitorio2", 0.4703, 0.5277], ["suite", 0.7726, 0.5417, 1]]}};
// [es, en, hacia dónde mira su 360 al abrirse, en grados]
export const ESTANCIAS = { salon: ["Salón", "Living room"], cocina: ["Cocina", "Kitchen"], comedor: ["Comedor", "Dining area"], invitados: ["Dormitorio de invitados", "Guest bedroom"],
  porche: ["Porche y piscina", "Porch and pool"], suite: ["Suite", "Master bedroom", 70], bano_suite: ["Baño de la suite", "Master bathroom"], dormitorio2: ["Dormitorio 2", "Bedroom 2"],
  "comedor-salon": ["Comedor y salón", "Dining and living area", 72] };
