import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FilmIcon, ImageIcon, SearchXIcon, Upload } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import PhotoGrid from "../components/photos/PhotoGrid";
import PhotoLightbox from "../components/photos/PhotoLightbox";
import BulkSelectionBar from "../components/photos/BulkSelectionBar";
import { useDebounce } from "../hooks/useDebounce";
import { showTrashUndoToast } from "../utils/trashToast";
import { fetchPhotos } from "../services/fetch";
import { toggleFavorite, updateMediaTrash } from "../services/mutations";

/**
 * Página principal de fotos y vídeos.
 *
 * Responsabilidades:
 * - Cargar y mostrar medios no archivados en papelera (`isTrash: false` en real) según
 *   búsqueda de Navbar con debounce de 350 ms (`appliedQuery`) y filtro `filterType`
 *   ("all" | "image" | "video").
 * - Mostrar estados vacíos diferenciados (búsqueda sin resultados, filtro sin resultados
 *   o biblioteca totalmente vacía) con botones para limpiar búsqueda/filtros o subir.
 * - Gestionar selección múltiple y acciones en lote (favorito idempotente, añadir a álbum
 *   y papelera con Undo), favoritos individuales, papelera individual con Undo (toast
 *   con botón "Undo" que restaura y reinserta en su posición) y lightbox.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): los servicios leen del store/datos locales.
 * - Real (USE_DUMMY_DATA = false): los servicios llaman a la API (/api/media...).
 */
const PhotosPage = () => {
  // Contexto expuesto por AppLayout (Outlet): búsqueda y acciones compartidas.
  const { searchQuery, clearSearch, onOpenUpload, openAddToAlbum } = useOutletContext();

  // Debounce de búsqueda (350 ms): el input de Navbar responde al instante pero
  // solo se consulta a la API cuando el usuario deja de escribir. Se recorta con
  // trim() para que añadir espacios al final no dispare peticiones redundantes.
  const debouncedSearch = useDebounce(searchQuery, 350);
  const appliedQuery = debouncedSearch.trim();
  const isTypingSearch = searchQuery.trim() !== appliedQuery;

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]);               // lista de fotos/vídeos a mostrar
  const [loading, setLoading] = useState(true);           // controla el estado de carga
  const [selectedIds, setSelectedIds] = useState([]);     // ids marcados para selección múltiple
  const [filterType, setFilterType] = useState("all");    // filtro activo: "all" | "image" | "video"
  const [activePhoto, setActivePhoto] = useState(null);   // elemento abierto en el lightbox
  const [bulkLoading, setBulkLoading] = useState(false);  // acción masiva en curso

  // Carga/recarga de medios. `silent` evita parpadear el loader en refrescos automáticos.
  const loadPhotos = useCallback(
    async ({ silent = false, cancelledRef } = {}) => {
      if (!silent) setLoading(true);
      try {
        const params = {};
        if (appliedQuery) params.q = appliedQuery;
        if (filterType !== "all") params.type = filterType;

        const data = await fetchPhotos(params);
        if (cancelledRef?.current) return;
        setPhotos(data?.media || []);
      } catch (error) {
        console.error(error);
        if (!cancelledRef?.current) {
          setPhotos([]);
          toast.error(
            error?.response?.data?.message || "Unable to load your media.",
          );
        }
      } finally {
        if (!silent && !cancelledRef?.current) setLoading(false);
      }
    },
    [appliedQuery, filterType],
  );

  // Efecto de carga: se ejecuta al montar y cuando cambia la búsqueda ya con debounce
  // (`appliedQuery`) o el filtro de tipo (`filterType`), vía `loadPhotos` (deps de useCallback).
  // El `setTimeout(..., 0)` evita setState síncrono en el cuerpo del efecto y `cancelledRef`
  // descarta respuestas tardías cuando el efecto se limpia antes de resolver la petición.
  useEffect(() => {
    const cancelledRef = { current: false };
    const timer = setTimeout(() => loadPhotos({ cancelledRef }), 0);
    return () => {
      cancelledRef.current = true;
      clearTimeout(timer);
    };
  }, [loadPhotos]);

  // Recarga silenciosa (sin activar `loading`) al recibir `"media-uploaded"`, evento
  // global emitido tras subidas (AppLayout) y también tras papelera/restauraciones
  // desde esta u otras vistas. La limpieza del listener evita duplicados al cambiar deps.
  useEffect(() => {
    const handleUploaded = () => loadPhotos({ silent: true });
    window.addEventListener("media-uploaded", handleUploaded);
    return () => window.removeEventListener("media-uploaded", handleUploaded);
  }, [loadPhotos]);

  // Alterna la selección de una foto por id (la añade o la quita de selectedIds).
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Alterna favorito y sincroniza el resultado en la lista local y en el lightbox activo.
  const updateFavorite = async (id) => {
    try {
      const res = await toggleFavorite(id);
      const nextFavorite = res?.media?.isFavorite;
      setPhotos((prev) =>
        prev.map((p) =>
          p._id === id ? { ...p, isFavorite: nextFavorite ?? !p.isFavorite } : p,
        ),
      );
      setActivePhoto((prev) =>
        prev && prev._id === id
          ? { ...prev, isFavorite: nextFavorite ?? !prev.isFavorite }
          : prev,
      );
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to update favorite.");
    }
  };

  // Mueve un medio a la papelera (restore=false), lo quita de la vista y ofrece
  // un toast con botón Undo que lo restaura sin tener que ir a Trash.
  const handleTrash = async (id) => {
    const removedIndex = photos.findIndex((p) => p._id === id);
    const removedItem = removedIndex >= 0 ? photos[removedIndex] : null;

    try {
      const res = await updateMediaTrash(id, false);
      setPhotos((prev) => prev.filter((p) => p._id !== id));
      setSelectedIds((prev) => prev.filter((sid) => sid !== id));
      setActivePhoto((prev) => (prev && prev._id === id ? null : prev));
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

  // Marca como favoritos los medios seleccionados (acción masiva; el botón usa favoriteAction="add" por defecto).
  // La API de favorito alterna el estado (no fija true): para que "Favorite" sea
  // idempotente solo alternamos los que aún no son favoritos y los que ya lo son
  // los conservamos. Reflejamos en la UI el `isFavorite` real devuelto por la API.
  const handleBulkFavorite = async () => {
    const ids = [...selectedIds];
    if (bulkLoading || ids.length === 0) return;

    const selectedSet = new Set(ids);
    const toToggle = photos
      .filter((p) => selectedSet.has(p._id) && !p.isFavorite)
      .map((p) => p._id);

    const nextFavoriteById = new Map(
      photos
        .filter((p) => selectedSet.has(p._id) && p.isFavorite)
        .map((p) => [p._id, true]),
    );

    setBulkLoading(true);
    let results;
    try {
      results = await Promise.allSettled(toToggle.map((id) => toggleFavorite(id)));
    } finally {
      setBulkLoading(false);
    }
    let failedCount = 0;

    toToggle.forEach((id, i) => {
      if (results[i].status === "fulfilled") {
        const value = results[i].value?.media?.isFavorite;
        nextFavoriteById.set(id, typeof value === "boolean" ? value : true);
      } else {
        failedCount += 1;
      }
    });

    if (nextFavoriteById.size > 0) {
      setPhotos((prev) =>
        prev.map((p) =>
          nextFavoriteById.has(p._id)
            ? { ...p, isFavorite: nextFavoriteById.get(p._id) }
            : p,
        ),
      );
      setActivePhoto((prev) =>
        prev && nextFavoriteById.has(prev._id)
          ? { ...prev, isFavorite: nextFavoriteById.get(prev._id) }
          : prev,
      );
      toast.success(`Favorited ${ids.length - failedCount} item(s).`);
    }
    if (failedCount > 0) {
      toast.error("Some items could not be updated.");
    }
    setSelectedIds([]);
  };

  // Mueve a la papelera los medios seleccionados (acción masiva) con opción Undo.
  const handleBulkTrash = async () => {
    const ids = [...selectedIds];
    if (bulkLoading || ids.length === 0) return;

    // Guarda posición y objeto original para poder reinsertarlos en su sitio al deshacer.
    const originalById = new Map(photos.map((p, index) => [p._id, { item: p, index }]));

    setBulkLoading(true);
    let results;
    try {
      results = await Promise.allSettled(ids.map((id) => updateMediaTrash(id, false)));
    } finally {
      setBulkLoading(false);
    }
    const okIds = new Set(ids.filter((_, i) => results[i].status === "fulfilled"));
    if (okIds.size) {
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
    setSelectedIds([]);
  };

  // Limpia búsqueda y filtro de tipo (acción de los estados vacíos).
  const handleResetFilters = () => {
    clearSearch?.();
    setFilterType("all");
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Header: título, contador y filtros -------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        {/* Lado izquierdo: título y descripción */}
        <div>
          <h2 className="flex items-center gap-2">
            <span>Photos & Videos</span>
            {photos.length > 0 && (
              <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {photos.length}
              </span>
            )}
            {(loading || isTypingSearch) && (
              <TailSpin height={14} width={14} color="#0891B2" ariaLabel="searching" />
            )}
          </h2>

          <p className="text-xs text-slate-500 mt-0.5">
            All your preserved photos and videos, automatically organized by
            date
          </p>
        </div>

        {/* Lado derecho: filtros por tipo (disparan refetch al cambiar filterType) */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-full text-xs font-medium text-slate-600">
            <button
              onClick={() => setFilterType("all")}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${filterType === "all"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              All
            </button>

            <button
              onClick={() => setFilterType("image")}
              className={`flex items-center gap-1 px-3 py-1 rounded-full transition cursor-pointer ${filterType === "image"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              <ImageIcon className="size-3" />
              <span>Photos</span>
            </button>

            <button
              onClick={() => setFilterType("video")}
              className={`flex items-center gap-1 px-3 py-1 rounded-full transition cursor-pointer ${filterType === "video"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              <FilmIcon className="size-3" />
              <span>Videos</span>
            </button>
          </div>
        </div>
      </div>

      {/* -------- Contenido: loader (solo si no hay fotos) / búsqueda sin resultados / filtro sin resultados / biblioteca vacía / grilla -------- */}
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
              {/* Búsqueda activa sin resultados (con o sin filtro de tipo) */}
              <SearchXIcon className="size-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-lg font-medium text-slate-800">
                {filterType === "image"
                  ? "No matching photos"
                  : filterType === "video"
                    ? "No matching videos"
                    : "No matching media"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                No {filterType === "image" ? "photos" : filterType === "video" ? "videos" : "photos or videos"} found
                for &lsquo;{appliedQuery}&rsquo;. Try a different keyword or clear your search.
              </p>
              <button
                onClick={handleResetFilters}
                className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
              >
                <span>{filterType !== "all" ? "Clear search & filters" : "Clear search"}</span>
              </button>
            </>
          ) : filterType !== "all" ? (
            <>
              {/* Filtro Photos/Videos sin resultados (la biblioteca puede tener otro tipo) */}
              {filterType === "video" ? (
                <FilmIcon className="size-10 text-slate-300 mx-auto mb-3" />
              ) : (
                <ImageIcon className="size-10 text-slate-300 mx-auto mb-3" />
              )}
              <h3 className="text-lg font-medium text-slate-800">
                {filterType === "video" ? "No videos in your library" : "No photos in your library"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                {filterType === "video"
                  ? "You haven't uploaded any videos yet. Switch to All to see your other media or upload a video."
                  : "You haven't uploaded any photos yet. Switch to All to see your other media or upload photos."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={() => setFilterType("all")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-full transition cursor-pointer"
                >
                  <span>Show all media</span>
                </button>
                <button
                  onClick={onOpenUpload}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
                >
                  <Upload className="size-4" />
                  <span>Upload Media</span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Biblioteca totalmente vacía (sin búsqueda ni filtro de tipo) */}
              <h3 className="text-lg font-medium text-slate-800">
                Your media library is empty
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Upload high quality photos and videos from your computer.
              </p>
              <button
                onClick={onOpenUpload}
                className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
              >
                <Upload className="size-4" />
                <span>Upload Media Now</span>
              </button>
            </>
          )}
        </div>
      ) : (
        /* Mientras se refresca por búsqueda/filtro mantenemos la grilla montada
           atenuada para evitar saltos de scroll y parpadeos de spinner. */
        <div
          className={`transition-opacity duration-200 ${loading ? "opacity-60 pointer-events-none" : "opacity-100"
            }`}
        >
          <PhotoGrid
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleFavorite={updateFavorite}
            onSelectPhoto={(photo) => setActivePhoto(photo)}
            onTrashPhoto={handleTrash}
          />
        </div>
      )}

      {/* Lightbox: se remonta (key) al cambiar la foto activa para reiniciar el índice interno */}
      <PhotoLightbox
        key={activePhoto?._id ?? "lightbox-closed"}
        photos={photos}
        currentPhoto={activePhoto}
        onClose={() => setActivePhoto(null)}
        onToggleFavorite={updateFavorite}
        onTrashPhoto={handleTrash}
        onAddToAlbum={(photo) => {
          openAddToAlbum?.(photo._id);
        }}
      />

      <BulkSelectionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onFavorite={handleBulkFavorite}
        onAddToAlbum={() => openAddToAlbum?.(selectedIds)}
        onTrash={handleBulkTrash}
        loading={bulkLoading}
      />
    </div>
  );
};

export default PhotosPage;
