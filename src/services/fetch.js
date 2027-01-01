import { DUMMY_MEDIA } from "../assets/assets";
import api from "../config/api";
import { USE_DUMMY_DATA } from "../config/media";
import { cloneMedia, dummyMediaStore } from "../data/dummyMediaStore";

/**
 * Servicio de lectura de medios (contrato usado por AddPhotosModal y futuras vistas).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): devuelve una copia de DUMMY_MEDIA con
 *   latencia simulada para que los estados de carga de la UI sean visibles.
 * - Real (USE_DUMMY_DATA = false): GET /api/media (soporta filtros q, type, favorite).
 *   Devuelve la misma forma `{ media: [...] }` que consumen los componentes.
 */
export const fetchPhotos = async (params = {}) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { media: DUMMY_MEDIA.map((m) => ({ ...m })) };
  }

  const { data } = await api.get("/api/media", { params });
  return data; // { success, count, media }
};

/**
 * Obtiene los medios que están en la papelera (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): lee `dummyMediaStore` (base de datos en
 *   memoria) con latencia simulada y devuelve copias de los medios con isTrash.
 * - Real (USE_DUMMY_DATA = false): GET /api/media/trash.
 *   Devuelve la misma forma `{ media: [...] }` que consume TrashPage.
 */
export const fetchTrash = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return {
      media: cloneMedia(dummyMediaStore.media.filter((m) => m.isTrash)),
    };
  }

  const { data } = await api.get("/api/media/trash");
  return data; // { success, count, media }
};

/* -------- Fetch Stats -------- */
/**
 * Obtiene contadores del usuario (fotos, vídeos, favoritos, bytes, álbumes).
 * - Dummy: devuelve null para que la UI conserve sus valores por defecto.
 * - Real: GET /api/media/stats.
 */
export const fetchStats = async () => {
  if (USE_DUMMY_DATA) {
    return null;
  }

  const { data } = await api.get("/api/media/stats");
  return data; // { success, stats: { mediaCount, imageCount, ... } }
};
