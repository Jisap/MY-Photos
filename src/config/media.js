/**
 * Configuración de origen de medios.
 *
 * Alterna entre datos dummy (locales/mock) e ImageKit según el entorno:
 * - VITE_IMAGEKIT_URL_ENDPOINT: endpoint de ImageKit (p. ej. https://ik.imagekit.io/tu_id)
 * - VITE_USE_DUMMY_DATA: "true" fuerza dummy; "false" fuerza ImageKit; si no se define,
 *   se usa ImageKit solo cuando hay endpoint configurado.
 */

export const IMAGEKIT_URL_ENDPOINT =
  import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || "";

const useDummyEnv = import.meta.env.VITE_USE_DUMMY_DATA;

// true = usar datos/URLs dummy locales; false = usar ImageKit.
export const USE_DUMMY_DATA =
  useDummyEnv === "true"
    ? true
    : useDummyEnv === "false"
      ? false
      : !IMAGEKIT_URL_ENDPOINT;

// Indica si ImageKit está disponible (endpoint configurado y no forzado a dummy).
export const isImageKitEnabled = !USE_DUMMY_DATA && !!IMAGEKIT_URL_ENDPOINT;
