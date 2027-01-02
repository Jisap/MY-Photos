import { DUMMY_MEDIA } from "../assets/assets";
import api from "../config/api";
import { USE_DUMMY_DATA } from "../config/media";
import { cloneAlbums, dummyAlbumsStore } from "../data/dummyAlbumsStore";
import { cloneMedia, dummyMediaStore } from "../data/dummyMediaStore";

/**
 * Servicio de lectura de medios (contrato usado por Photos/Favorites/AddPhotosModal).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): filtra una copia de DUMMY_MEDIA en memoria.
 * - Real (USE_DUMMY_DATA = false): GET /api/media (soporta filtros q, type, favorite).
 *   Devuelve la misma forma `{ media: [...] }` que consumen los componentes.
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
