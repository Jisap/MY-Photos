import { DUMMY_MEDIA } from "../assets/assets";
import { USE_DUMMY_DATA } from "../config/media";
import { dummyAlbumsStore } from "../data/dummyAlbumsStore";

/**
 * Mutación para agregar fotos existentes a un álbum.
 *
 * Contrato (usado por AddPhotosModal):
 * - (albumId, photoIds) => Promise<{ album }>
 *
 * - Dummy/local (USE_DUMMY_DATA = true): actualiza `dummyAlbumsStore` (compartido con
 *   AlbumsPage / AlbumDetailPage) sin duplicar fotos ya presentes y devuelve una copia
 *   del álbum actualizado.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar la mutación real.
 */
export const addPhotosToAlbum = async (albumId, photoIds) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 350));

    const target = dummyAlbumsStore.albums.find((a) => a._id === albumId);
    if (!target) throw new Error("Album not found");

    const existing = new Set((target.photos || []).map((p) => p._id));
    const toAdd = DUMMY_MEDIA.filter(
      (m) => photoIds.includes(m._id) && !existing.has(m._id),
    ).map((m) => ({ ...m }));

    target.photos = [...(target.photos || []), ...toAdd];

    // Copia para no exponer referencias del store al estado de React.
    return {
      album: {
        ...target,
        photos: target.photos.map((p) => ({ ...p })),
      },
    };
  }

  // Modo real (API): reemplazar por la mutación real.
  // const res = await api.post(`/albums/${albumId}/photos`, { photoIds });
  // return res.data; // { album: {...} }
  throw new Error("addPhotosToAlbum API not implemented");
};
