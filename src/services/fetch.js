import { DUMMY_MEDIA } from "../assets/assets";
import api from "../config/api";
import { USE_DUMMY_DATA } from "../config/media";
import { cloneAlbums, dummyAlbumsStore } from "../data/dummyAlbumsStore";
import { cloneMedia, dummyMediaStore } from "../data/dummyMediaStore";

/**
 * Servicio de lectura de medios (usado por PhotosPage, FavoritesPage y AddPhotosModal).
 *
 * @param {Object} [params] - Filtros opcionales:
 *   - q {string}: texto de búsqueda (backend: regex sobre título/objetos ya escapada en servidor).
 *   - type {"all"|"image"|"video"}: filtro por tipo ("all" o ausente = sin filtro de tipo).
 *   - favorite {boolean|"true"}: si es true/"true", solo favoritos.
 * @returns {Promise<{ media: Array }>} objeto que incluye `media` (los componentes consumen `data.media`).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): filtra en memoria el array estático `DUMMY_MEDIA`
 *   por `favorite` (`isFavorite`), `type` (`mediaType`) y `q` (título u objetos), y devuelve
 *   solo `{ media }` (sin `counts`). Nota: al leer `DUMMY_MEDIA` directo (no `dummyMediaStore`),
 *   en dummy no excluye los medios marcados `isTrash` por `updateMediaTrash`.
 * - Real (USE_DUMMY_DATA = false): GET /api/media con `params` y devuelve `data` completo:
 *   `{ success, message, counts: { totalMedia, totalImages, totalVideos }, media }`
 *   (el servidor filtra siempre `isTrash: false`).
 */
export const fetchPhotos = async (params = {}) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    let media = DUMMY_MEDIA.map((m) => ({ ...m }));
    if (params.favorite === true || params.favorite === "true") {
      media = media.filter((m) => m.isFavorite);
    }
    if (params.type && params.type !== "all") {
      // DUMMY_MEDIA usa `mediaType` ("image" | "video"), igual que el backend real.
      media = media.filter((m) => (m.mediaType || m.type) === params.type);
    }
    if (params.q) {
      const q = String(params.q).toLowerCase();
      media = media.filter(
        (m) =>
          m.title?.toLowerCase().includes(q) ||
          m.objects?.some((obj) => obj.toLowerCase().includes(q)),
      );
    }
    return { media };
  }

  const { data } = await api.get("/api/media", { params });
  return data; // { success, message, counts: { totalMedia, totalImages, totalVideos }, media }
};

/**
 * Obtiene los medios que están en la papelera (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): lee `dummyMediaStore` (base de datos en
 *   memoria) con latencia simulada y devuelve copias de los medios con isTrash
 *   (forma `{ media: [...] }`, sin `counts`).
 * - Real (USE_DUMMY_DATA = false): GET /api/media/trash. Devuelve `data` completo
 *   que consume TrashPage (`media` además ordenado por `trashedAt` descendente).
 */
export const fetchTrash = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return {
      media: cloneMedia(dummyMediaStore.media.filter((m) => m.isTrash)),
    };
  }

  const { data } = await api.get("/api/media/trash");
  return data; // { success, message, counts: { totalTrash, totalImages, totalVideos }, media }
};

/* -------- Fetch Stats -------- */
/**
 * Obtiene contadores del usuario sobre medios fuera de papelera (fotos, vídeos, favoritos, bytes, álbumes).
 * - Dummy: devuelve null (en modo dummy `Sidebar` no llama a este servicio: usa `DUMMY_STATS`
 *   directamente; si un llamador recibiera null debería conservar su estado previo).
 * - Real: GET /api/media/stats. Devuelve `data` directamente con los contadores
 *   en el nivel raíz (sin clave `stats`).
 */
export const fetchStats = async () => {
  if (USE_DUMMY_DATA) {
    return null;
  }

  const { data } = await api.get("/api/media/stats");
  return data; // { success, message, mediaCount, imageCount, videoCount, favoriteCount, totalBytes, albumCount }
};

/* -------- Albums -------- */
/** Lista los álbumes del usuario. Real: GET /api/albums */
export const fetchAlbums = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { albums: cloneAlbums(dummyAlbumsStore.albums) };
  }

  const { data } = await api.get("/api/albums");
  return data; // { success, count, albums }
};

/** Obtiene un álbum por id (con photos populadas). Real: GET /api/albums/:id */
export const fetchAlbum = async (albumId) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const found = dummyAlbumsStore.albums.find((a) => a._id === albumId);
    if (!found) throw new Error("Album not found");
    return {
      album: {
        ...found,
        photos: Array.isArray(found.photos)
          ? found.photos.map((p) => ({ ...p }))
          : [],
      },
    };
  }

  const { data } = await api.get(`/api/albums/${albumId}`);
  return data; // { success, album }
};
