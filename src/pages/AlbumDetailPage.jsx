import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Plus, Trash2 } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import PhotoGrid from "../components/photos/PhotoGrid";
import PhotoLightbox from "../components/photos/PhotoLightbox";
import BulkSelectionBar from "../components/photos/BulkSelectionBar";
import ConfirmPopup from "../components/ConfirmPopup";
import AddPhotosModal from "../components/albums/AddPhotosModal";
import { showTrashUndoToast } from "../utils/trashToast";
import { fetchAlbum } from "../services/fetch";
import { deleteAlbum, removePhotoFromAlbum, toggleFavorite, updateMediaTrash } from "../services/mutations";

/**
 * Página de detalle de un álbum.
 *
 * Responsabilidades:
 * - Cargar y mostrar un álbum por id de URL (`/albums/:id`) con sus metadatos y fotos
 *   (en real el servidor solo puebla fotos con `isTrash: false`).
 * - Agregar fotos/vídeos existentes de la librería al álbum (AddPhotosModal) y abrir el
 *   selector global "Add to album" (`openAddToAlbum` del Outlet context) desde la barra
 *   de selección múltiple o desde el lightbox.
 * - Quitar un medio del álbum (botón X / "Remove from album", sin borrarlo), enviarlo a
 *   papelera (con toast Undo que lo reinserta en el álbum) y alternar su favorito.
 * - Selección múltiple con acciones en lote: quitar del álbum (secuencial), añadir a otro
 *   álbum y mover a papelera (paralelo con `Promise.allSettled` y Undo). No hay favorito
 *   en lote aquí.
 * - Confirmar y ejecutar el borrado del álbum (las fotos permanecen en la biblioteca).
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): los servicios usan stores en memoria.
 * - Real (USE_DUMMY_DATA = false): GET/POST/DELETE /api/albums... y PATCH /api/media/:id/...
 */

const AlbumDetailPage = () => {
  // Id del álbum leído de la URL (/albums/:id).
  const { id } = useParams();
  const navigate = useNavigate();
  // Selector global "Add to album" (álbum existente o nuevo) expuesto por AppLayout vía Outlet context.
  const { openAddToAlbum } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [album, setAlbum] = useState(null); // álbum actual (con sus fotos)
  const [loading, setLoading] = useState(true); // indicador de carga inicial
  const [selectedIds, setSelectedIds] = useState([]); // ids seleccionados en la grilla
  const [activePhoto, setActivePhoto] = useState(null); // foto abierta en el lightbox
  const [bulkLoading, setBulkLoading] = useState(false); // acción masiva en curso
  const [isAddPhotosModalOpen, setIsAddPhotosModalOpen] = useState(false); // controla el modal de agregar fotos
  const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false); // confirmación de borrado
  const [deleteLoading, setDeleteLoading] = useState(false); // evita borrados duplicados

  // Carga el álbum actual. Si falla (no existe / error API), vuelve a la lista.
  const loadAlbum = useCallback(async () => {
    try {
      const data = await fetchAlbum(id);
      setAlbum(data.album);
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to load album.");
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

  // Quita un medio del álbum (sin borrarlo de la biblioteca), lo saca de la selección
  // y cierra el lightbox únicamente si el medio quitado era el que estaba abierto.
  const handleRemoveFromAlbum = async (photoId) => {
    if (!album) return;

    try {
      const res = await removePhotoFromAlbum(album._id, photoId);
      // El backend puede devolver el álbum actualizado; si no, lo actualizamos localmente.
      if (res?.album) {
        setAlbum(res.album);
      } else {
        setAlbum((prev) =>
          prev ? { ...prev, photos: (prev.photos || []).filter((p) => p._id !== photoId) } : prev,
        );
      }
      setSelectedIds((prev) => prev.filter((i) => i !== photoId));
      setActivePhoto((prev) => (prev && prev._id === photoId ? null : prev));
      toast.success("Photo removed from album.");
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to remove photo.");
    }
  };

  // Envía un medio a la papelera y lo quita del estado local del álbum (con Undo).
  // Nota: el servidor oculta los isTrash al poblar `photos` en peticiones futuras, pero
  // no hace `$pull` en el documento del álbum; por eso al restaurar (`isTrash: false`)
  // reaparece en el álbum tanto en memoria como al recargar desde el servidor.
  const handleTrashMedia = async (photoId) => {
    if (!album) return;

    const currentPhotos = album.photos || [];
    const removedIndex = currentPhotos.findIndex((p) => p._id === photoId);
    const removedItem = removedIndex >= 0 ? currentPhotos[removedIndex] : null;

    try {
      const res = await updateMediaTrash(photoId, false);
      setAlbum((prev) =>
        prev
          ? { ...prev, photos: (prev.photos || []).filter((p) => p._id !== photoId) }
          : prev,
      );
      setSelectedIds((prev) => prev.filter((i) => i !== photoId));
      setActivePhoto((prev) => (prev && prev._id === photoId ? null : prev));
      // Avisa al Sidebar (y vistas suscritas) para refrescar contadores/estadísticas.
      window.dispatchEvent(new Event("media-uploaded"));

      if (removedItem) {
        showTrashUndoToast({
          message: res?.message || "Moved to trash.",
          onUndo: async () => {
            try {
              await updateMediaTrash(photoId, true);
              const restored = { ...removedItem, isTrash: false, trashedAt: null };
              setAlbum((prev) => {
                if (!prev) return prev;
                const list = prev.photos || [];
                if (list.some((p) => p._id === photoId)) return prev;
                const next = [...list];
                next.splice(Math.min(Math.max(removedIndex, 0), next.length), 0, restored);
                return { ...prev, photos: next };
              });
              window.dispatchEvent(new Event("media-uploaded"));
              return true;
            } catch (error) {
              console.error(error);
              toast.error(error?.response?.data?.message || "Unable to restore item.");
              return false;
            }
          },
        });
      } else {
        toast.success(res?.message || "Moved to trash.");
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to move to trash.");
    }
  };

  // Alterna favorito y refleja el cambio en la grilla del álbum.
  const updateFavorite = async (photoId) => {
    try {
      const res = await toggleFavorite(photoId);
      const nextFavorite = res?.media?.isFavorite;

      setAlbum((prev) =>
        prev
          ? {
            ...prev,
            photos: (prev.photos || []).map((p) =>
              p._id === photoId ? { ...p, isFavorite: nextFavorite ?? !p.isFavorite } : p,
            ),
          }
          : prev,
      );
      // Mantiene coherente el lightbox si está mostrando esa foto.
      setActivePhoto((prev) =>
        prev && prev._id === photoId
          ? { ...prev, isFavorite: nextFavorite ?? !prev.isFavorite }
          : prev,
      );
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to update favorite.");
    }
  };

  // Abre la confirmación de borrado del álbum.
  const handleDeleteAlbum = () => {
    if (!album) return;
    setIsDeletePopupOpen(true);
  };

  // Confirma el borrado del álbum (las fotos NO se borran de la biblioteca) y vuelve al listado.
  const handleConfirmDelete = async () => {
    if (!album) return;
    try {
      setDeleteLoading(true);
      await deleteAlbum(album._id);
      toast.success("Album deleted.");
      navigate("/albums");
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to delete album.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Quita en lote las fotos seleccionadas del álbum (sin borrarlas de la biblioteca).
  // IMPORTANTE: se ejecutan de forma SECUENCIAL (no Promise.all en paralelo) porque
  // removePhotosFromAlbum en el servidor lee `album.photos`, filtra y hace `album.save()`:
  // peticiones paralelas sobre el mismo álbum se pisarían y perderían cambios.
  const handleBulkRemoveFromAlbum = async () => {
    if (!album || bulkLoading || selectedIds.length === 0) return;

    const ids = [...selectedIds];
    const removedIds = new Set();
    let failedCount = 0;

    setBulkLoading(true);
    try {
      for (const photoId of ids) {
        try {
          await removePhotoFromAlbum(album._id, photoId);
          removedIds.add(photoId);
        } catch (error) {
          console.error(error);
          failedCount += 1;
        }
      }

      if (removedIds.size > 0) {
        setAlbum((prev) =>
          prev
            ? { ...prev, photos: (prev.photos || []).filter((p) => !removedIds.has(p._id)) }
            : prev,
        );
        setActivePhoto((prev) => (prev && removedIds.has(prev._id) ? null : prev));
        toast.success(`Removed ${removedIds.size} item(s) from album.`);
      }
      if (failedCount > 0) {
        toast.error("Some items could not be removed from the album.");
      }
      // Mantiene seleccionados únicamente los que fallaron para poder reintentar.
      setSelectedIds((prev) => prev.filter((itemId) => !removedIds.has(itemId)));
    } finally {
      setBulkLoading(false);
    }
  };

  // Mueve a la papelera los medios seleccionados del álbum (acción masiva) con opción Undo.
  // Cada llamada toca un documento Media distinto: Promise.allSettled es seguro aquí
  // (a diferencia de quitar del álbum, no se pisan `album.photos` entre peticiones).
  // Al deshacer (`updateMediaTrash(id, true)` en paralelo) reinserta en `album.photos` en su
  // índice original los restaurados y cierra el toast si al menos uno se restauró.
  const handleBulkTrash = async () => {
    if (!album || bulkLoading || selectedIds.length === 0) return;

    const ids = [...selectedIds];
    const originalById = new Map(
      (album.photos || []).map((p, index) => [p._id, { item: p, index }]),
    );

    setBulkLoading(true);
    try {
      const results = await Promise.allSettled(ids.map((photoId) => updateMediaTrash(photoId, false)));
      const okIds = new Set(ids.filter((_, i) => results[i].status === "fulfilled"));

      if (okIds.size > 0) {
        setAlbum((prev) =>
          prev
            ? { ...prev, photos: (prev.photos || []).filter((p) => !okIds.has(p._id)) }
            : prev,
        );
        setActivePhoto((prev) => (prev && okIds.has(prev._id) ? null : prev));
        // Avisa al Sidebar y a cualquier vista montada suscrita a "media-uploaded"
        // (esta página no escucha ese evento; PhotosPage recargará al montarla al volver).
        window.dispatchEvent(new Event("media-uploaded"));

        const entries = [...okIds]
          .map((photoId) => originalById.get(photoId))
          .filter(Boolean)
          .sort((a, b) => a.index - b.index);

        showTrashUndoToast({
          message: `Moved ${okIds.size} item(s) to trash.`,
          onUndo: async () => {
            const restoreIds = [...okIds];
            const undoResults = await Promise.allSettled(
              restoreIds.map((itemId) => updateMediaTrash(itemId, true)),
            );
            const restoredIds = new Set(
              restoreIds.filter((_, i) => undoResults[i].status === "fulfilled"),
            );

            if (restoredIds.size > 0) {
              setAlbum((prev) => {
                if (!prev) return prev;
                const next = [...(prev.photos || [])];
                for (const { item, index } of entries) {
                  if (!restoredIds.has(item._id) || next.some((p) => p._id === item._id)) continue;
                  next.splice(Math.min(Math.max(index, 0), next.length), 0, {
                    ...item,
                    isTrash: false,
                    trashedAt: null,
                  });
                }
                return { ...prev, photos: next };
              });
              window.dispatchEvent(new Event("media-uploaded"));
            }

            if (restoredIds.size === 0) {
              toast.error("Unable to restore items.");
              return false;
            }
            if (restoredIds.size < restoreIds.length) {
              toast.error("Some items could not be restored.");
            }
            return true;
          },
        });
      }
      if (okIds.size !== ids.length) {
        toast.error("Some items could not be moved to trash.");
      }
      setSelectedIds((prev) => prev.filter((itemId) => !okIds.has(itemId)));
    } finally {
      setBulkLoading(false);
    }
  };

  // IDs ya presentes en el álbum (el modal los excluye para evitar duplicados).
  const existingPhotoIds = useMemo(
    () => (album?.photos ? album.photos.map((p) => p._id) : []),
    [album],
  );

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
          onTrashPhoto={handleTrashMedia}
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

      {/* Lightbox: key={activePhoto?._id ?? "lightbox-closed"} lo remonta al abrir otra foto
          (o cerrarlo), reiniciando su índice interno. Recibe AMBAS acciones por separado:
          quitar del álbum y mover a papelera, además de añadir a otro álbum (`openAddToAlbum`). */}
      <PhotoLightbox
        key={activePhoto?._id ?? "lightbox-closed"}
        photos={album.photos || []}
        currentPhoto={activePhoto}
        onClose={() => setActivePhoto(null)}
        onToggleFavorite={updateFavorite}
        onRemoveFromAlbum={(photoId) => {
          // Quitar del álbum (no va a papelera); handleRemoveFromAlbum ya limpia activePhoto si coincide.
          handleRemoveFromAlbum(photoId);
          setActivePhoto(null);
        }}
        onTrashPhoto={(photoId) => {
          // Borrado lógico (isTrash=true): se oculta del álbum y de la biblioteca, pero la
          // referencia sigue en el álbum en servidor y se puede deshacer desde el toast Undo.
          handleTrashMedia(photoId);
          setActivePhoto(null);
        }}
        onAddToAlbum={(photo) => openAddToAlbum?.(photo._id)}
      />

      {/* Add Photos Modal: el modal gestiona la carga/selección y devuelve el
          álbum actualizado vía onPhotosAdded. */}
      <AddPhotosModal
        isOpen={isAddPhotosModalOpen}
        albumId={album._id}
        existingPhotoIds={existingPhotoIds}
        onClose={() => setIsAddPhotosModalOpen(false)}
        onPhotosAdded={(updatedAlbum) => {
          setAlbum(updatedAlbum);
        }}
      />

      {/* Confirmación de borrado del álbum */}
      {isDeletePopupOpen && (
        <ConfirmPopup
          title="Delete Album"
          description={
            <>
              Are you sure you want to delete the album <strong>{album.title}</strong>? Photos
              inside will remain safe in your library.
            </>
          }
          confirmText="Delete"
          closeText="Cancel"
          loading={deleteLoading}
          onClose={() => setIsDeletePopupOpen(false)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {/* Barra de acciones masivas: quitar del álbum, añadir a otro álbum o papelera */}
      <BulkSelectionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onRemoveFromAlbum={handleBulkRemoveFromAlbum}
        onAddToAlbum={() => openAddToAlbum?.(selectedIds)}
        addToAlbumLabel="Add to album"
        onTrash={handleBulkTrash}
        loading={bulkLoading}
      />
    </div>
  );
};

export default AlbumDetailPage;
