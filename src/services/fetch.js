import { DUMMY_MEDIA } from "../assets/assets";
import { USE_DUMMY_DATA } from "../config/media";
import { cloneMedia, dummyMediaStore } from "../data/dummyMediaStore";

/**
 * Servicio de lectura de medios (contrato usado por AddPhotosModal y futuras vistas).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): devuelve una copia de DUMMY_MEDIA con
 *   latencia simulada para que los estados de carga de la UI sean visibles.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar el GET real de la API.
 *   Debe devolver la misma forma `{ media: [...] }` que consumen los componentes.
 */
export const fetchPhotos = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { media: DUMMY_MEDIA.map((m) => ({ ...m })) };
  }

  // Modo real (API): reemplazar por el fetch real.
  // const res = await api.get('/media');
  // return res.data; // { media: [...] }
  throw new Error("fetchPhotos API not implemented");
};

/**
 * Obtiene los medios que están en la papelera (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): lee `dummyMediaStore` (base de datos en
 *   memoria) con latencia simulada y devuelve copias de los medios con isTrash.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar el GET real de la API.
 *   Debe devolver la misma forma `{ media: [...] }` que consume TrashPage.
 */
export const fetchTrash = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return {
      media: cloneMedia(dummyMediaStore.media.filter((m) => m.isTrash)),
    };
  }

  // Modo real (API): reemplazar por el fetch real.
  // const res = await api.get('/media/trash');
  // return res.data; // { media: [...] }
  throw new Error("fetchTrash API not implemented");
};
