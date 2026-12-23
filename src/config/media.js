/**
 * Configuración central del origen de medios (dummy/local vs ImageKit).
 *
 * Objetivo: poder desarrollar con datos mock locales y, cuando esté listo,
 * cambiar a ImageKit sin tocar los componentes de UI.
 *
 * Variables de entorno (Vite expone solo las que empiezan con VITE_):
 * - VITE_IMAGEKIT_URL_ENDPOINT: URL base del endpoint de ImageKit
 *   (ej. "https://ik.imagekit.io/tu_imagekit_id"). Es necesaria para que
 *   los componentes <Image>/<Video> de @imagekit/react resuelvan el recurso.
 * - VITE_USE_DUMMY_DATA: controla el modo de forma explícita.
 *     "true"  -> fuerza modo dummy (usa DUMMY_MEDIA y URLs locales/nativas).
 *     "false" -> fuerza modo real (ImageKit/API); requiere endpoint/config real.
 *     vacío / no definida -> modo AUTOMÁTICO (ver abajo).
 *
 * Precedencia (modo automático): si hay endpoint configurado se asume ImageKit;
 * si NO hay endpoint, se cae a dummy para que la app funcione en local.
 *
 * Implicaciones:
 * - Este módulo se evalúa al cargar la app (import.meta.env es estático en Vite).
 *   Cambiar el .env requiere reiniciar el servidor de desarrollo / recompilar.
 * - Los componentes leen estos valores para decidir qué renderizar (nativo vs ImageKit).
 */

// Endpoint de ImageKit. Vacío ("") cuando no está configurado.
export const IMAGEKIT_URL_ENDPOINT =
  import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT || "";

// Valor crudo de la bandera de dummy (string "true"/"false" o undefined).
const useDummyEnv = import.meta.env.VITE_USE_DUMMY_DATA;

// USE_DUMMY_DATA = true  -> la app usa datos/URLs dummy locales.
// USE_DUMMY_DATA = false -> la app usa el modo real (ImageKit/API).
export const USE_DUMMY_DATA =
  useDummyEnv === "true"
    ? true // forzado a dummy
    : useDummyEnv === "false"
      ? false // forzado a real
      : !IMAGEKIT_URL_ENDPOINT; // automático: sin endpoint => dummy

// Conveniencia: ImageKit está "activo" solo cuando NO estamos en dummy y hay endpoint.
// Úsalo para decidir si renderizar componentes de @imagekit/react o elementos nativos.
export const isImageKitEnabled = !USE_DUMMY_DATA && !!IMAGEKIT_URL_ENDPOINT;
