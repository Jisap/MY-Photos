import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { FilmIcon, ImageIcon, Upload } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import PhotoGrid from "../components/photos/PhotoGrid";
import PhotoLightbox from "../components/photos/PhotoLightbox";
import BulkSelectionBar from "../components/photos/BulkSelectionBar";
import { fetchPhotos } from "../services/fetch";
import { toggleFavorite, updateMediaTrash } from "../services/mutations";

/**
 * Página principal de fotos y vídeos.
 *
 * Responsabilidades:
 * - Cargar y mostrar medios (fotos/vídeos) según búsqueda y filtro de tipo.
 * - Gestionar selección múltiple, favoritos, papelera y el lightbox.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): los servicios leen del store/datos locales.
 * - Real (USE_DUMMY_DATA = false): los servicios llaman a la API (/api/media...).
 */
const PhotosPage = () => {
  // Contexto expuesto por AppLayout (Outlet): búsqueda y acciones compartidas.
  const { searchQuery, onOpenUpload, openAddToAlbum } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // lista de fotos/vídeos a mostrar
  const [loading, setLoading] = useState(true); // controla el estado de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [filterType, setFilterType] = useState("all"); // filtro activo: "all" | "image" | "video"
  const [activePhoto, setActivePhoto] = useState(null); // elemento abierto en el lightbox
  const [bulkLoading, setBulkLoading] = useState(false); // acción masiva en curso

  // Carga/recarga de medios. `silent` evita parpadear el loader en refrescos automáticos.
  const loadPhotos = useCallback(
    async ({ silent = false, cancelledRef } = {}) => {
      if (!silent) setLoading(true);
      try {
        const params = {};
        if (searchQuery) params.q = searchQuery;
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
    [searchQuery, filterType],
  );

  // Efecto de carga: se ejecuta al montar y cuando cambia búsqueda o filtro.
  // `cancelledRef` evita aplicar estado si el efecto se limpia antes de resolver.
  useEffect(() => {
    const cancelledRef = { current: false };
    const timer = setTimeout(() => loadPhotos({ cancelledRef }), 0);
    return () => {
      cancelledRef.current = true;
      clearTimeout(timer);
    };
  }, [loadPhotos]);

  // Recarga cuando se completa una subida (evento global emitido por AppLayout).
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

  // Mueve un medio a la papelera (restore=false) y lo quita de la vista.
  const handleTrash = async (id) => {
    try {
      await updateMediaTrash(id, false);
      setPhotos((prev) => prev.filter((p) => p._id !== id));
      setSelectedIds((prev) => prev.filter((sid) => sid !== id));
      setActivePhoto((prev) => (prev && prev._id === id ? null : prev));
      toast.success("Moved to trash.");
      window.dispatchEvent(new Event("media-uploaded"));
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to move to trash.");
    }
  };

  // Marca como favoritos los medios seleccionados (acción masiva).
  // La API de favorito AL TERNA el estado (no fija true): para que "Favorite" sea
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

  // Mueve a la papelera los medios seleccionados (acción masiva).
  const handleBulkTrash = async () => {
    const ids = [...selectedIds];
    if (bulkLoading || ids.length === 0) return;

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
      toast.success(`Moved ${okIds.size} item(s) to trash.`);
      window.dispatchEvent(new Event("media-uploaded"));
    }
    if (okIds.size !== ids.length) {
      toast.error("Some items could not be moved to trash.");
    }
    setSelectedIds([]);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Header: título, contador y filtros -------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        {/* Lado izquierdo: título y descripción */}
        <div>
          <h2>
            Photos & Videos
            {photos.length > 0 && (
              <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {photos.length}
              </span>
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

      {/* -------- Contenido: carga / vacío / grilla -------- */}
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
            {searchQuery ? "No Matching Media" : "Your media library is empty"}
          </h3>

          <p>
            {searchQuery
              ? `No media found for '${searchQuery}'. Try a different keyword.`
              : "Upload high quality photos and videos from your computer."}
          </p>

          <button
            onClick={onOpenUpload}
            className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
          >
            <Upload className="size-4" />

            <span>Upload Media Now</span>
          </button>
        </div>
      ) : (
        <>
          <PhotoGrid
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleFavorite={updateFavorite}
            onSelectPhoto={(photo) => setActivePhoto(photo)}
            onTrashPhoto={handleTrash}
          />
        </>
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
