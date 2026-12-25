import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Plus, Trash2 } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import PhotoGrid from "../components/photos/PhotoGrid";
import PhotoLightbox from "../components/photos/PhotoLightbox";
import ConfirmPopup from "../components/ConfirmPopup";
import AddPhotosToAlbumModal from "../components/albums/AddPhotosToAlbumModal";
import { USE_DUMMY_DATA } from "../config/media";
import { DUMMY_MEDIA } from "../assets/assets";
import { dummyAlbumsStore } from "../data/dummyAlbumsStore";

/**
 * Página de detalle de un álbum.
 *
 * Responsabilidades:
 * - Cargar y mostrar un álbum por id (metadatos y fotos).
 * - Agregar fotos/vídeos existentes de la librería al álbum.
 * - Permitir quitar una foto del álbum y alternar su favorito.
 * - Confirmar y ejecutar el borrado del álbum.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): lee/muta `dummyAlbumsStore` (compartido con
 *   AlbumsPage) y usa DUMMY_MEDIA/localMedia simulado para favoritos.
 * - Real (USE_DUMMY_DATA = false): los puntos de integración están en
 *   `fetchAlbum`, `addPhotosToAlbum`, `removePhotoFromAlbum`, `toggleFavorite` y `deleteAlbum`.
 *
 * ⚠ IMPORTANTE (modo dummy):
 * - El álbum de ejemplo (DUMMY_ALBUM_DETAIL) se inicializa con TODAS las fotos de
 *   DUMMY_MEDIA. Por eso, al abrir "Add Photos" puede verse vacío ("No photos available")
 *   aunque el botón funcione correctamente: no hay fotos fuera del álbum para agregar.
 * - Para probar el flujo dummy: quita una foto del álbum y luego abre "Add Photos";
 *   esa foto aparecerá disponible para volver a agregarla.
 */

// "Base de datos" en memoria para favoritos en modo dummy (sesión actual).
// Se clona DUMMY_MEDIA para no mutar el array importado compartido.
const localMedia = DUMMY_MEDIA.map((media) => ({ ...media }));

// Clona un álbum (y sus fotos) para no exponer referencias del store a React state.
const cloneAlbum = (album) => ({
  ...album,
  photos: Array.isArray(album.photos) ? album.photos.map((photo) => ({ ...photo })) : [],
});

const AlbumDetailPage = () => {
  // Id del álbum leído de la URL (/albums/:id).
  const { id } = useParams();
  const navigate = useNavigate();

  // Estado de datos y de UI de la página.
  const [album, setAlbum] = useState(null); // álbum actual (con sus fotos)
  const [loading, setLoading] = useState(true); // indicador de carga inicial
  const [selectedIds, setSelectedIds] = useState([]); // ids seleccionados en la grilla
  const [activePhoto, setActivePhoto] = useState(null); // foto abierta en el lightbox
  const [isAddPhotosModalOpen, setIsAddPhotosModalOpen] = useState(false); // controla el modal de agregar fotos
  const [addLoading, setAddLoading] = useState(false); // evita confirmaciones duplicadas al agregar
  const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false); // confirmación de borrado
  const [deleteLoading, setDeleteLoading] = useState(false); // evita borrados duplicados

  // --- Acceso a datos (dummy/API) ---
  // Obtiene un álbum por id.
  const fetchAlbum = async (albumId) => {
    if (USE_DUMMY_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const found = dummyAlbumsStore.albums.find((a) => a._id === albumId);
      if (!found) throw new Error("Album not found");
      return { album: cloneAlbum(found) };
    }

    // Modo real (API): reemplazar por el fetch real.
    // const res = await api.get(`/albums/${albumId}`);
    // return res.data;
    throw new Error("fetchAlbum API not implemented");
  };

  // Quita una foto del álbum (no borra la foto de la librería).
  const removePhotoFromAlbum = async (albumId, photoId) => {
    if (USE_DUMMY_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const target = dummyAlbumsStore.albums.find((a) => a._id === albumId);
      if (target) {
        target.photos = (target.photos || []).filter((p) => p._id !== photoId);
      }
      return { success: true };
    }

    // Modo real (API): reemplazar por la mutación real.
    // await api.delete(`/albums/${albumId}/photos/${photoId}`);
    throw new Error("removePhotoFromAlbum API not implemented");
  };

  // Alterna favorito de un medio y devuelve el medio actualizado.
  const toggleFavorite = async (photoId) => {
    if (USE_DUMMY_DATA) {
      const media = localMedia.find((p) => p._id === photoId);
      if (media) media.isFavorite = !media.isFavorite;
      return { media: { ...(media || { _id: photoId, isFavorite: false }) } };
    }

    // Modo real (API): reemplazar por la mutación real.
    // const res = await api.post(`/media/${photoId}/favorite`);
    // return res.data;
    throw new Error("toggleFavorite API not implemented");
  };

  // Agrega fotos existentes al álbum (no duplica ids ya presentes).
  const addPhotosToAlbum = async (albumId, photoIds) => {
    if (USE_DUMMY_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      const target = dummyAlbumsStore.albums.find((a) => a._id === albumId);
      if (!target) throw new Error("Album not found");

      const existing = new Set((target.photos || []).map((p) => p._id));
      const toAdd = DUMMY_MEDIA.filter((m) => photoIds.includes(m._id) && !existing.has(m._id)).map(
        (m) => ({ ...m }),
      );
      target.photos = [...(target.photos || []), ...toAdd];
      return { photos: target.photos.map((p) => ({ ...p })) };
    }

    // Modo real (API): reemplazar por la mutación real.
    // const res = await api.post(`/albums/${albumId}/photos`, { photoIds });
    // return res.data;
    throw new Error("addPhotosToAlbum API not implemented");
  };

  // Elimina el álbum completo.
  const deleteAlbum = async (albumId) => {
    if (USE_DUMMY_DATA) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      dummyAlbumsStore.albums = dummyAlbumsStore.albums.filter((a) => a._id !== albumId);
      return { success: true };
    }

    // Modo real (API): reemplazar por la mutación real.
    // await api.delete(`/albums/${albumId}`);
    throw new Error("deleteAlbum API not implemented");
  };

  // Carga el álbum actual. Si falla (no existe / error API), vuelve a la lista.
  const loadAlbum = useCallback(async () => {
    try {
      const data = await fetchAlbum(id);
      setAlbum(data.album);
    } catch {
      navigate("/albums");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  // Dispara la carga al montar / cambiar de id.
  useEffect(() => {
    const timeout = setTimeout(loadAlbum, 0);
    return () => clearTimeout(timeout);
  }, [loadAlbum]);

  // Quita una foto del álbum y sincroniza selección/lightbox.
  const handleRemoveFromAlbum = async (photoId) => {
    if (!album) return;

    try {
      await removePhotoFromAlbum(album._id, photoId);

      setAlbum((prev) =>
        prev ? { ...prev, photos: prev.photos.filter((p) => p._id !== photoId) } : prev,
      );
      setSelectedIds((prev) => prev.filter((i) => i !== photoId));
      if (activePhoto?._id === photoId) setActivePhoto(null);
    } catch (error) {
      console.error(error);
    }
  };

  // Alterna favorito y refleja el cambio en la grilla del álbum.
  const updateFavorite = async (photoId) => {
    try {
      const res = await toggleFavorite(photoId);
      const updated = res.media;

      setAlbum((prev) =>
        prev
          ? {
              ...prev,
              photos: prev.photos.map((p) =>
                p._id === photoId ? { ...p, isFavorite: updated.isFavorite } : p,
              ),
            }
          : prev,
      );
      // Mantiene coherente el lightbox si está mostrando esa foto.
      setActivePhoto((prev) =>
        prev && prev._id === photoId ? { ...prev, isFavorite: updated.isFavorite } : prev,
      );
    } catch (error) {
      console.error(error);
    }
  };

  // Agrega las fotos seleccionadas al álbum y sincroniza el estado/UI.
  const handleAddPhotos = async (photoIds) => {
    if (!album || photoIds.length === 0) return;

    setAddLoading(true);
    try {
      const res = await addPhotosToAlbum(album._id, photoIds);

      if (res?.photos) {
        // La API puede devolver la lista actualizada del álbum.
        setAlbum((prev) => (prev ? { ...prev, photos: res.photos.map((p) => ({ ...p })) } : prev));
      } else if (USE_DUMMY_DATA) {
        // Fallback dummy: recarga el álbum desde el store para reflejar los cambios.
        const data = await fetchAlbum(album._id);
        setAlbum(data.album);
      }

      setIsAddPhotosModalOpen(false);
    } catch (error) {
      console.error(error);
    } finally {
      setAddLoading(false);
    }
  };

  // Abre la confirmación de borrado del álbum.
  const handleDeleteAlbum = () => {
    if (!album) return;
    setIsDeletePopupOpen(true);
  };

  // Confirma el borrado del álbum y vuelve al listado.
  const handleConfirmDelete = async () => {
    if (!album) return;
    try {
      setDeleteLoading(true);
      await deleteAlbum(album._id);
      navigate("/albums");
    } catch (error) {
      console.error(error);
    } finally {
      setDeleteLoading(false);
    }
  };

  // Estado de carga inicial.
  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <TailSpin height={40} width={40} color="#0891B2" ariaLabel="loading" />
      </div>
    );
  }

  // Si no hay álbum (redirigido), no renderiza contenido.
  if (!album) {
    return null;
  }

  // IDs ya presentes en el álbum (el modal los excluye para evitar duplicados).
  // ⚠ IMPORTANTE (dummy): DUMMY_ALBUM_DETAIL arranca con TODAS las fotos de DUMMY_MEDIA,
  // así que este array puede contener toda la librería hasta que quites alguna foto.
  const existingPhotoIds = album.photos ? album.photos.map((p) => p._id) : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Navegación: volver al listado -------- */}
      <button
        onClick={() => navigate("/albums")}
        className="flex items-center gap-2 hover:bg-slate-100 rounded-full p-2 px-4 text-slate-600 hover:text-slate-900 transition cursor-pointer"
      >
        <ArrowLeft className="size-3.5" />
        <span>Back to Albums</span>
      </button>

      {/* -------- Cabecera del álbum -------- */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Lado izquierdo: título, descripción y metadatos */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl text-slate-900 tracking-tight">
              {album.title}
            </h1>
          </div>

          {album.description && (
            <p className="text-sm text-slate-600 max-w-xl">{album.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
            <span>
              {album.photos?.length || 0} {album.photos?.length === 1 ? "photo" : "photos"}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              Created {new Date(album.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Lado derecho: acciones del álbum */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => setIsAddPhotosModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-xs font-medium rounded-full transition cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Add Photos</span>
          </button>

          <button
            onClick={handleDeleteAlbum}
            className="p-2.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-full transition cursor-pointer"
            title="Delete Album"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {/* -------- Contenido: grilla de fotos o estado vacío -------- */}
      {album.photos && album.photos.length > 0 ? (
        <PhotoGrid
          photos={album.photos}
          selectedIds={selectedIds}
          onToggleSelect={(photoId) =>
            setSelectedIds((prev) =>
              prev.includes(photoId) ? prev.filter((i) => i !== photoId) : [...prev, photoId],
            )
          }
          onToggleFavorite={updateFavorite}
          onSelectPhoto={(photo) => setActivePhoto(photo)}
          onRemoveFromAlbum={handleRemoveFromAlbum}
        />
      ) : (
        <div className="text-center py-20 px-4 bg-white rounded-3xl border border-slate-200 max-w-lg mx-auto">
          <h3 className="text-lg font-medium text-slate-800">Album is empty</h3>
          <p className="text-xs text-slate-500 mt-1">
            Add photos from your existing library to populate this album.
          </p>

          <button
            onClick={() => setIsAddPhotosModalOpen(true)}
            className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Photos to Album</span>
          </button>
        </div>
      )}

      {/* Lightbox: se remonta al cambiar de foto para reiniciar su índice interno */}
      <PhotoLightbox
        key={activePhoto?._id ?? "lightbox-closed"}
        photos={album.photos || []}
        currentPhoto={activePhoto}
        onClose={() => setActivePhoto(null)}
        onToggleFavorite={updateFavorite}
        onTrashPhoto={handleRemoveFromAlbum}
        onAddToAlbum={() => {}}
      />

      {/* Modal para agregar fotos existentes al álbum (dummy o API según USE_DUMMY_DATA) */}
      <AddPhotosToAlbumModal
        isOpen={isAddPhotosModalOpen}
        onClose={() => setIsAddPhotosModalOpen(false)}
        onAdd={handleAddPhotos}
        existingPhotoIds={existingPhotoIds}
        loading={addLoading}
      />

      {/* Confirmación de borrado del álbum (dummy o API según USE_DUMMY_DATA) */}
      {isDeletePopupOpen && (
        <ConfirmPopup
          onClose={() => setIsDeletePopupOpen(false)}
          onConfirm={handleConfirmDelete}
          loading={deleteLoading}
          title="Delete Album?"
          description={
            <>
              Are you sure you want to delete <strong>{album.title}</strong>? The photos inside
              this album will not be deleted from your library.
            </>
          }
          confirmText="Delete Album"
          closeText="Cancel"
          confirmColor="gray"
        />
      )}
    </div>
  );
};

export default AlbumDetailPage;
