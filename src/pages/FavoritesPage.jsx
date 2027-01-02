import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom';
import { TailSpin } from 'react-loader-spinner';
import toast from 'react-hot-toast';
import PhotoGrid from '../components/photos/PhotoGrid';
import PhotoLightbox from '../components/photos/PhotoLightbox';
import BulkSelectionBar from '../components/photos/BulkSelectionBar';
import { fetchPhotos } from '../services/fetch';
import { toggleFavorite, updateMediaTrash } from '../services/mutations';

/**
 * Página de favoritos.
 *
 * - Dummy/local (USE_DUMMY_DATA = true): los servicios leen/escriben el store local.
 * - Real (USE_DUMMY_DATA = false): GET /api/media?favorite=true + mutations reales.
 */
const FavoritesPage = () => {

  // searchQuery lo controla la Navbar y se comparte vía Outlet context (AppLayout).
  const { searchQuery, openAddToAlbum } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // favoritos visibles en la grilla
  const [loading, setLoading] = useState(true); // estado de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [activePhoto, setActivePhoto] = useState(null); // medio abierto en el lightbox
  const [bulkLoading, setBulkLoading] = useState(false); // acción masiva en curso

  // Carga favoritos (y reacciona a la búsqueda). `cancelled` evita aplicar respuestas tardías.
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const params = { favorite: true };
        if (searchQuery) params.q = searchQuery;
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
  }, [searchQuery])

  // Alterna la selección múltiple de una foto por id.
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Sincroniza la UI tras quitar un medio: lo elimina de la grilla y de la
  // selección, y cierra el lightbox (el lightbox navega internamente y puede
  // quedar desincronizado respecto a activePhoto).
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

  // Mueve a papelera y quita de favoritos en la UI.
  const handleTrash = async (id) => {
    try {
      await updateMediaTrash(id, false);
      removeFromView(id);
      toast.success("Moved to trash.");
      window.dispatchEvent(new Event("media-uploaded"));
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to move to trash.");
    }
  };

  // Quita de favoritos todos los seleccionados de forma idempotente: solo llama a
  // toggleFavorite (que AL TERNA) sobre los que siguen siendo favoritos. Son documentos
  // Media distintos, por lo que Promise.allSettled en paralelo es seguro.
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

  // Mueve a la papelera todos los medios seleccionados (acción masiva).
  const handleBulkTrash = async () => {
    if (bulkLoading || selectedIds.length === 0) return;

    const ids = [...selectedIds];
    setBulkLoading(true);
    try {
      const results = await Promise.allSettled(ids.map((id) => updateMediaTrash(id, false)));
      const okIds = new Set(ids.filter((_, i) => results[i].status === "fulfilled"));

      if (okIds.size > 0) {
        setPhotos((prev) => prev.filter((p) => !okIds.has(p._id)));
        setActivePhoto((prev) => (prev && okIds.has(prev._id) ? null : prev));
        toast.success(`Moved ${okIds.size} item(s) to trash.`);
        window.dispatchEvent(new Event("media-uploaded"));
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

      {loading ? (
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
          <h3 className="text-lg font-medium text-slate-800">
            No favorites yet
          </h3>

          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Click the star icon on any photo or video in your collection to add
            it to your favorites.
          </p>
        </div>
      ) : (
        <>
          <PhotoGrid
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onSelectPhoto={(photo) => setActivePhoto(photo)}
            onToggleFavorite={updateFavorite}
            onTrashPhoto={handleTrash}
          />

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
