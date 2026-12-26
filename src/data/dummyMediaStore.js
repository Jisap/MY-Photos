import { DUMMY_MEDIA } from "../assets/assets";

// Clona medios (y sus etiquetas) para evitar mutar los datos importados compartidos.
const cloneMedia = (media) =>
  media.map((m) => ({
    ...m,
    objects: Array.isArray(m.objects) ? [...m.objects] : m.objects,
  }));

/**
 * "Base de datos" en memoria para medios en modo dummy (usada por TrashPage).
 *
 * - Se clona DUMMY_MEDIA para no mutar el array importado (compartido por PhotosPage,
 *   FavoritesPage, DUMMY_ALBUM_DETAIL, etc.).
 * - Vive fuera de los componentes para que los cambios (papelera, borrado permanente)
 *   persistan al navegar entre rutas. Se reinicia al recargar el navegador.
 * - Se inicializan los últimos 2 elementos como "en papelera" para poder probar
 *   TrashPage sin backend, igual que FavoritesPage precarga algunos favoritos.
 * - Cuando se unifiquen las páginas de medios, este store puede compartirse con
 *   PhotosPage y FavoritesPage como fuente única de verdad en modo dummy.
 */
const initialMedia = cloneMedia(DUMMY_MEDIA).map((m, index) =>
  index >= DUMMY_MEDIA.length - 2
    ? { ...m, isTrash: true, trashedAt: new Date().toISOString() }
    : m,
);

export const dummyMediaStore = {
  media: initialMedia,
};

export { cloneMedia };
