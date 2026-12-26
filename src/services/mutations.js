import { DUMMY_MEDIA } from "../assets/assets";
import { USE_DUMMY_DATA } from "../config/media";
import { dummyAlbumsStore } from "../data/dummyAlbumsStore";
import { dummyMediaStore } from "../data/dummyMediaStore";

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

/**
 * Actualiza el estado de papelera de un medio (contrato usado por TrashPage).
 *
 * @param {string} id - _id del medio.
 * @param {boolean} restore - true => restaura el medio (isTrash = false);
 *                            false => lo envía a la papelera (isTrash = true).
 * @returns {Promise<{ media: object }>} medio actualizado.
 *
 * - Dummy/local (USE_DUMMY_DATA = true): muta `dummyMediaStore` (compartido con
 *   fetchTrash / emptyTrash / deleteMediaPermanent) y devuelve una copia del medio.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar la mutación real.
 */
export const updateMediaTrash = async (id, restore = true) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 250));

    const target = dummyMediaStore.media.find((m) => m._id === id);
    if (!target) throw new Error("Media not found");

    target.isTrash = !restore;
    target.trashedAt = restore ? null : new Date().toISOString();
    target.updatedAt = new Date().toISOString();

    return { media: { ...target } };
  }

  // Modo real (API): reemplazar por la mutación real.
  // const res = await api.patch(`/media/${id}/trash`, { isTrash: !restore });
  // return res.data; // { media: {...} }
  throw new Error("updateMediaTrash API not implemented");
};

/**
 * Elimina permanentemente un medio (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): lo quita de `dummyMediaStore`.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar la mutación real
 *   (incluye borrar el archivo en ImageKit si corresponde).
 */
export const deleteMediaPermanent = async (id) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    dummyMediaStore.media = dummyMediaStore.media.filter((m) => m._id !== id);
    return { success: true };
  }

  // Modo real (API): reemplazar por la mutación real.
  // await api.delete(`/media/${id}`);
  throw new Error("deleteMediaPermanent API not implemented");
};

/**
 * Vacía la papelera (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): elimina del store todos los medios con isTrash.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar la mutación real.
 */
export const emptyTrash = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    dummyMediaStore.media = dummyMediaStore.media.filter((m) => !m.isTrash);
    return { success: true };
  }

  // Modo real (API): reemplazar por la mutación real.
  // await api.delete('/media/trash');
  throw new Error("emptyTrash API not implemented");
};
