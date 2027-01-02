import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom';
import { SearchXIcon } from 'lucide-react';
import { TailSpin } from 'react-loader-spinner';
import toast from 'react-hot-toast';
import PhotoGrid from '../components/photos/PhotoGrid';
import PhotoLightbox from '../components/photos/PhotoLightbox';
import BulkSelectionBar from '../components/photos/BulkSelectionBar';
import { useDebounce } from '../hooks/useDebounce';
import { showTrashUndoToast } from '../utils/trashToast';
import { fetchPhotos } from '../services/fetch';
import { toggleFavorite, updateMediaTrash } from '../services/mutations';

/**
 * Página de favoritos (medios con `isFavorite: true` y fuera de papelera).
 *
 * - Carga favoritos (`favorite: true`) filtrados además por la búsqueda de Navbar con
 *   debounce de 350 ms (`appliedQuery`). Se protege con bandera `cancelled` contra
 *   respuestas tardías y mantiene la grilla montada (atenuada) mientras recarga.
 * - Al quitar el favorito de un medio (`toggleFavorite` -> `isFavorite: false`) desaparece
 *   de la grilla; al mandarlo a papelera también, con toast de Undo para restaurarlo.
 * - Incluye selección múltiple con acciones en lote (quitar de favoritos idempotente,
 *   añadir a álbum mediante `openAddToAlbum` del Outlet context y papelera con Undo),
 *   más lightbox con papelera y añadir a álbum.
 *
 * - Dummy/local (USE_DUMMY_DATA = true): los servicios leen/escriben los datos/store local.
 * - Real (USE_DUMMY_DATA = false): GET /api/media?favorite=true (&q=...) + mutations reales.
 */
const FavoritesPage = () => {

  // searchQuery lo controla la Navbar y se comparte vía Outlet context (AppLayout).
  const { searchQuery, clearSearch, openAddToAlbum } = useOutletContext();

  // Debounce de búsqueda (350 ms): evita lanzar GET /api/media?favorite=true por tecla.
  const debouncedSearch = useDebounce(searchQuery, 350);
  const appliedQuery = debouncedSearch.trim();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // favoritos visibles en la grilla
  const [loading, setLoading] = useState(true); // estado de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [activePhoto, setActivePhoto] = useState(null); // medio abierto en el lightbox
  const [bulkLoading, setBulkLoading] = useState(false); // acción masiva en curso

  // Carga favoritos al montar y cuando cambia `appliedQuery` (búsqueda ya con debounce y trim).
  // Filtra localmente por `isFavorite && !isTrash` por seguridad y conserva en `selectedIds`
  // solo los ids que siguen presentes en los nuevos resultados. `cancelled` evita aplicar
  // respuestas tardías si cambia la búsqueda o se desmonta antes de resolver.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const params = { favorite: true };
        if (appliedQuery) params.q = appliedQuery;
        const data = await fetchPhotos(params);
        if (cancelled) return;
        const items = (data?.media || []).filter((p) => p.isFavorite && !p.isTrash);
        setPhotos(items);
        setSelectedIds((prev) => prev.filter((id) => items.some((p) => p._id === id)));
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setPhotos([]);
          toast.error(error?.response?.data?.message || "Unable to load favorites.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [appliedQuery])

  // Alterna la selección múltiple de una foto por id.
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Quita un medio de la grilla y de la selección, y cierra el lightbox SOLO si el medio
  // quitado era el que estaba abierto (`activePhoto._id === id`).
  // Nota: si el lightbox sigue abierto mostrando otro medio, su `currentIndex` interno puede
  // quedar desfasado respecto a `photos` al encogerse la lista (pendiente mejora #4).
  const removeFromView = (id) => {
    setPhotos((prev) => prev.filter((p) => p._id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    setActivePhoto((prev) => (prev && prev._id === id ? null : prev));
  };

  // Alterna favorito. En esta página, al dejar de ser favorito desaparece de la vista.
  const updateFavorite = async (id) => {
    try {
      const res = await toggleFavorite(id);
      const nextFavorite = res?.media?.isFavorite;
      if (nextFavorite === false) {
        removeFromView(id);
      } else if (typeof nextFavorite === "boolean") {
        setPhotos((prev) => prev.map((p) => (p._id === id ? { ...p, isFavorite: nextFavorite } : p)));
        setActivePhoto((prev) =>
          prev && prev._id === id ? { ...prev, isFavorite: nextFavorite } : prev,
        );
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to update favorite.");
    }
  };

  // Mueve a papelera (`updateMediaTrash(id, false)` -> `isTrash: true`, sin cambiar `isFavorite`)
  // y lo quita de la vista. Ofrece Undo (`updateMediaTrash(id, true)`): al restaurarse sigue
  // siendo favorito, por eso tiene sentido reinsertarlo directamente en esta grilla.
  const handleTrash = async (id) => {
    const removedIndex = photos.findIndex((p) => p._id === id);
    const removedItem = removedIndex >= 0 ? photos[removedIndex] : null;

    try {
      const res = await updateMediaTrash(id, false);
      removeFromView(id);
      window.dispatchEvent(new Event("media-uploaded"));

      if (removedItem) {
        showTrashUndoToast({
          message: res?.message || "Moved to trash.",
          onUndo: async () => {
            try {
              await updateMediaTrash(id, true);
              const restored = { ...removedItem, isTrash: false, trashedAt: null };
              setPhotos((prev) => {
                if (prev.some((p) => p._id === id)) return prev;
                const next = [...prev];
                next.splice(Math.min(Math.max(removedIndex, 0), next.length), 0, restored);
                return next;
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

  // Quita de favoritos todos los seleccionados de forma idempotente: solo llama a
  // toggleFavorite (que alterna el estado, no lo fija a false) sobre los que siguen
  // siendo favoritos. Son documentos Media distintos, por lo que Promise.allSettled
  // en paralelo es seguro. Conserva en la selección únicamente los que fallaron.
  const handleBulkRemoveFavorite = async () => {
    if (bulkLoading || selectedIds.length === 0) return;

    const ids = [...selectedIds];
    const selectedSet = new Set(ids);
    const toUnfavorite = photos
      .filter((p) => selectedSet.has(p._id) && p.isFavorite)
      .map((p) => p._id);

    setBulkLoading(true);
    try {
      const results = await Promise.allSettled(toUnfavorite.map((id) => toggleFavorite(id)));
      const removedIds = new Set();
      let failedCount = 0;

      toUnfavorite.forEach((id, i) => {
        if (results[i].status === "fulfilled") {
          const value = results[i].value?.media?.isFavorite;
          // Si la respuesta no trae isFavorite, asumimos que el toggle lo quitó.
          if (value !== true) removedIds.add(id);
        } else {
          failedCount += 1;
        }
      });

      if (removedIds.size > 0) {
        setPhotos((prev) => prev.filter((p) => !removedIds.has(p._id)));
        setActivePhoto((prev) => (prev && removedIds.has(prev._id) ? null : prev));
        toast.success(`Removed ${removedIds.size} item(s) from favorites.`);
      }
      if (failedCount > 0) {
        toast.error("Some items could not be removed from favorites.");
      }
      // Conserva seleccionados solo los que fallaron para permitir reintentar.
      setSelectedIds((prev) => prev.filter((id) => !removedIds.has(id)));
    } finally {
      setBulkLoading(false);
    }
  };

  // Mueve a la papelera todos los medios seleccionados (acción masiva) con opción Undo.
  const handleBulkTrash = async () => {
    if (bulkLoading || selectedIds.length === 0) return;

    const ids = [...selectedIds];
    const originalById = new Map(photos.map((p, index) => [p._id, { item: p, index }]));

    setBulkLoading(true);
    try {
      const results = await Promise.allSettled(ids.map((id) => updateMediaTrash(id, false)));
      const okIds = new Set(ids.filter((_, i) => results[i].status === "fulfilled"));

      if (okIds.size > 0) {
        setPhotos((prev) => prev.filter((p) => !okIds.has(p._id)));
        setActivePhoto((prev) => (prev && okIds.has(prev._id) ? null : prev));
        window.dispatchEvent(new Event("media-uploaded"));

        const entries = [...okIds]
          .map((id) => originalById.get(id))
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
              setPhotos((prev) => {
                const next = [...prev];
                for (const { item, index } of entries) {
                  if (!restoredIds.has(item._id) || next.some((p) => p._id === item._id)) continue;
                  next.splice(Math.min(Math.max(index, 0), next.length), 0, {
                    ...item,
                    isTrash: false,
                    trashedAt: null,
                  });
                }
                return next;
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
      setSelectedIds((prev) => prev.filter((id) => !okIds.has(id)));
    } finally {
      setBulkLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        <div>
          <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
            Favorites
            {photos.length > 0 && (
              <span className="text-sm font-medium text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {photos.length}
              </span>
            )}
          </h2>

          <p className="text-xs text-slate-500 mt-0.5">
            Your starred photos and videos for quick access
          </p>
        </div>
      </div>

      {/* Loader grande solo si no hay fotos cargadas; si ya había resultados y recarga
          por búsqueda, mantiene la grilla atenuada. Estado vacío según haya `appliedQuery` o no. */}
      {loading && photos.length === 0 ? (
        <div className="flex justify-center items-center py-20">
          <TailSpin
            height={40}
            width={40}
            color="#0891B2"
            ariaLabel="loading"
          />
        </div>
      ) : photos.length === 0 ? (
        <div className="text-center py-20 px-4 xl:mt-40 bg-white rounded-3xl border border-slate-200/80 max-w-lg mx-auto">
          {appliedQuery ? (
            <>
              <SearchXIcon className="size-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-slate-800">
                No matching favorites
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                None of your favorites match &lsquo;{appliedQuery}&rsquo;. Try another keyword or clear your search.
              </p>
              <button
                onClick={() => clearSearch?.()}
                className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
              >
                <span>Clear search</span>
              </button>
            </>
          ) : (
            <>
              <h3 className="text-lg font-medium text-slate-800">
                No favorites yet
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Click the star icon on any photo or video in your collection to add
                it to your favorites.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <div
            className={`transition-opacity duration-200 ${
              loading ? "opacity-60 pointer-events-none" : "opacity-100"
            }`}
          >
            <PhotoGrid
              photos={photos}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onSelectPhoto={(photo) => setActivePhoto(photo)}
              onToggleFavorite={updateFavorite}
              onTrashPhoto={handleTrash}
            />
          </div>

          {/* La key remonta el lightbox al abrir/cerrar o cambiar de foto para
              reiniciar su índice interno (se calcula solo al montar). */}
          <PhotoLightbox
            key={activePhoto?._id ?? "lightbox-closed"}
            photos={photos}
            currentPhoto={activePhoto}
            onClose={() => setActivePhoto(null)}
            onToggleFavorite={updateFavorite}
            onTrashPhoto={handleTrash}
            onAddToAlbum={(photo) => openAddToAlbum?.(photo._id)}
          />
        </>
      )}

      {/* Barra de acciones masivas sobre los favoritos seleccionados */}
      <BulkSelectionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onFavorite={handleBulkRemoveFavorite}
        favoriteLabel="Remove from favorites"
        favoriteAction="remove"
        onAddToAlbum={() => openAddToAlbum?.(selectedIds)}
        onTrash={handleBulkTrash}
        loading={bulkLoading}
      />
    </div>

  )
}

export default FavoritesPage
