import { DUMMY_MEDIA } from "../assets/assets";
import api from "../config/api";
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
 * - Real (USE_DUMMY_DATA = false): POST /api/albums/:id/photos { photoIds }.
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

  const { data } = await api.post(`/api/albums/${albumId}/photos`, { photoIds });
  return data; // { success, message, album }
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
 * - Real (USE_DUMMY_DATA = false): PATCH /api/media/:id/trash { restore }.
 */
export const updateMediaTrash = async (id, restore = false) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 250));

    const target = dummyMediaStore.media.find((m) => m._id === id);
    if (!target) throw new Error("Media not found");

    target.isTrash = !restore;
    target.trashedAt = restore ? null : new Date().toISOString();
    target.updatedAt = new Date().toISOString();

    return { media: { ...target } };
  }

  const { data } = await api.patch(`/api/media/${id}/trash`, { restore });
  return data; // { success, message, media }
};

/**
 * Elimina permanentemente un medio (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): lo quita de `dummyMediaStore`.
 * - Real (USE_DUMMY_DATA = false): DELETE /api/media/:id (solo si está en papelera).
 */
export const deleteMediaPermanent = async (id) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    dummyMediaStore.media = dummyMediaStore.media.filter((m) => m._id !== id);
    return { success: true };
  }

  const { data } = await api.delete(`/api/media/${id}`);
  return data; // { success, message }
};

/**
 * Vacía la papelera (contrato usado por TrashPage).
 *
 * - Dummy/local (USE_DUMMY_DATA = true): elimina del store todos los medios con isTrash.
 * - Real (USE_DUMMY_DATA = false): DELETE /api/media/trash/empty.
 */
export const emptyTrash = async () => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    dummyMediaStore.media = dummyMediaStore.media.filter((m) => !m.isTrash);
    return { success: true };
  }

  const { data } = await api.delete("/api/media/trash/empty");
  return data; // { success, message }
};

/* -------- Toggle Favorite -------- */
/**
 * Alterna el estado de favorito de un medio.
 * - Dummy: actualiza el store en memoria.
 * - Real: PATCH /api/media/:id/favorite.
 */
export const toggleFavorite = async (id) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const target = dummyMediaStore.media.find((m) => m._id === id);
    if (!target) throw new Error("Media not found");
    target.isFavorite = !target.isFavorite;
    return { media: { ...target } };
  }

  const { data } = await api.patch(`/api/media/${id}/favorite`);
  return data; // { success, message, media }
};

/* -------- Upload Media -------- */
/**
 * Sube uno o varios archivos (campo multipart "media", máx. 20).
 * - Dummy: no soportado (usar modo real para subir).
 * - Real: POST /api/media/upload (multipart/form-data).
 */
export const uploadMedia = async (formData) => {
  if (USE_DUMMY_DATA) {
    throw new Error("uploadMedia no está disponible en modo dummy");
  }

  const { data } = await api.post("/api/media/upload", formData);
  return data; // { success, message, media }
};

/* -------- Create Album -------- */
/**
 * Crea un álbum. payload: { title, description?, photoIds? }
 * - Real: POST /api/albums.
 */
export const createAlbum = async (payload) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const album = {
      _id: `album-${Date.now()}`,
      title: payload.title,
      description: payload.description || "",
      photos: (payload.photoIds || [])
        .map((id) => DUMMY_MEDIA.find((m) => m._id === id))
        .filter(Boolean)
        .map((m) => ({ ...m })),
      createdAt: new Date().toISOString(),
    };
    dummyAlbumsStore.albums.unshift(album);
    return { album: { ...album, photos: album.photos.map((p) => ({ ...p })) } };
  }

  const { data } = await api.post("/api/albums", payload);
  return data; // { success, message, album }
};

/* -------- Delete Album -------- */
/** Elimina un álbum (no borra los medios). Real: DELETE /api/albums/:id */
export const deleteAlbum = async (id) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    dummyAlbumsStore.albums = dummyAlbumsStore.albums.filter((a) => a._id !== id);
    return { success: true };
  }

  const { data } = await api.delete(`/api/albums/${id}`);
  return data; // { success, message }
};

/* -------- Remove Photo From Album -------- */
/** Quita una foto de un álbum. Real: DELETE /api/albums/:id/photos/:photoId */
export const removePhotoFromAlbum = async (albumId, photoId) => {
  if (USE_DUMMY_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const target = dummyAlbumsStore.albums.find((a) => a._id === albumId);
    if (!target) throw new Error("Album not found");
    target.photos = (target.photos || []).filter((p) => p._id !== photoId);
    return { album: { ...target, photos: target.photos.map((p) => ({ ...p })) } };
  }

  const { data } = await api.delete(`/api/albums/${albumId}/photos/${photoId}`);
  return data; // { success, message, album }
};

// import api from "../api/axios";
// import API_ROUTES from "../api/api_route";
// import toast from "react-hot-toast";

/* -------- Login User -------- */
// export const loginUser = async (payload) => {
//   try {
//     const { data } = await api.post(API_ROUTES.AUTH.LOGIN, payload);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to login.");
//       console.error("Login User Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || error?.message);
//     console.error("Login User Error:", error);

//     throw error;
//   }
// };

/* -------- Register User -------- */
// export const registerUser = async (payload) => {
//   try {
//     const { data } = await api.post(API_ROUTES.AUTH.REGISTER, payload);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to create your account.");
//       console.error("Register User Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || error?.message);
//     console.error("Register User Error:", error);

//     throw error;
//   }
// };

// /* -------- Toggle Favorite -------- */
// export const toggleFavorite = async (id) => {
//   try {
//     const { data } = await api.patch(API_ROUTES.MEDIA.FAVORITE(id));

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to update favorite.");
//       console.error("Toggle Favorite Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || error?.message);
//     console.error("Toggle Favorite Error:", error);

//     throw error;
//   }
// };

/* -------- Update Media Trash Status -------- */
// export const updateMediaTrash = async (id, restore = false) => {
//   try {
//     const { data } = await api.patch(API_ROUTES.MEDIA.TRASH(id), {
//       restore,
//     });

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to update media trash status.");
//       console.error("Update Media Trash Status Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(
//       error?.response?.data?.message || "Unable to update media trash status.",
//     );
//     console.error("Update Media Trash Status Error:", error);

//     throw error;
//   }
// };

/* -------- Upload Media -------- */
// export const uploadMedia = async (formData) => {
//   try {
//     const { data } = await api.post(API_ROUTES.MEDIA.UPLOAD, formData);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to upload media.");
//       console.error("Upload Media Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || "Unable to upload media.");
//     console.error("Upload Media Error:", error);

//     throw error;
//   }
// };

// /* -------- Create Album -------- */
// export const createAlbum = async (payload) => {
//   try {
//     const { data } = await api.post(API_ROUTES.ALBUM.BASE, payload);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to create album.");
//       console.error("Create Album Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || "Unable to create album.");
//     console.error("Create Album Error:", error);

//     throw error;
//   }
// };

/* -------- Delete Album -------- */
// export const deleteAlbum = async (id) => {
//   try {
//     const { data } = await api.delete(`${API_ROUTES.ALBUM.BASE}/${id}`);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to delete album.");
//       console.error("Delete Album Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || "Unable to delete album.");
//     console.error("Delete Album Error:", error);

//     throw error;
//   }
// };

/* -------- Empty Trash -------- */
// export const emptyTrash = async () => {
//   try {
//     const { data } = await api.delete(API_ROUTES.MEDIA.EMPTY_TRASH);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to empty trash.");
//       console.error("Empty Trash Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(error?.response?.data?.message || "Unable to empty trash.");
//     console.error("Empty Trash Error:", error);

//     throw error;
//   }
// };

/* -------- Permanently Delete Media -------- */
// export const deleteMediaPermanent = async (id) => {
//   try {
//     const { data } = await api.delete(`${API_ROUTES.MEDIA.BASE}/${id}`);

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to permanently delete media.");
//       console.error("Permanently Delete Media Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(
//       error?.response?.data?.message || "Unable to permanently delete media.",
//     );
//     console.error("Permanently Delete Media Error:", error);

//     throw error;
//   }
// };

/* -------- Remove Photo From Album -------- */
// export const removePhotoFromAlbum = async (albumId, photoId) => {
//   try {
//     const { data } = await api.delete(
//       `${API_ROUTES.ALBUM.BASE}/${albumId}/photos/${photoId}`,
//     );

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to remove photo from album.");
//       console.error("Remove Photo From Album Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(
//       error?.response?.data?.message || "Unable to remove photo from album.",
//     );
//     console.error("Remove Photo From Album Error:", error);

//     throw error;
//   }
// };

/* -------- Add Photos To Album -------- */
// export const addPhotosToAlbum = async (albumId, photoIds) => {
//   try {
//     const { data } = await api.post(
//       `${API_ROUTES.ALBUM.BASE}/${albumId}/photos`,
//       { photoIds },
//     );

//     if (data?.success) {
//       toast.success(data?.message);
//     } else {
//       toast.error(data?.message || "Unable to add photos to album.");
//       console.error("Add Photos To Album Error:", data?.message);
//     }

//     return data;
//   } catch (error) {
//     toast.error(
//       error?.response?.data?.message || "Unable to add photos to album.",
//     );
//     console.error("Add Photos To Album Error:", error);

//     throw error;
//   }
// };
