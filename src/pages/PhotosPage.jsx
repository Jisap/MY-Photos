import { useEffect, useState } from "react";
import { DUMMY_MEDIA } from "../assets/assets";
import { useOutletContext } from "react-router-dom";
import { FilmIcon, ImageIcon, Upload } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import PhotoGrid from "../components/photos/PhotoGrid";
import PhotoLightbox from "../components/photos/PhotoLightbox";
import { USE_DUMMY_DATA } from "../config/media";
import BulkSelectionBar from "../components/photos/BulkSelectionBar";

/**
 * Página principal de fotos y vídeos.
 *
 * Responsabilidades:
 * - Cargar y mostrar medios (fotos/vídeos) según búsqueda y filtro de tipo.
 * - Gestionar selección múltiple y la foto activa del lightbox.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): carga DUMMY_MEDIA con una latencia simulada.
 *   No requiere backend ni endpoint de ImageKit.
 * - Real (USE_DUMMY_DATA = false): aquí debe ir el fetch a la API/ImageKit usando
 *   `searchQuery` y `filterType`. El renderizado de imágenes/vídeos ya alterna
 *   entre nativo e ImageKit mediante MediaImage/PhotoLightbox + la config.
 */
const PhotosPage = () => {
  // Contexto expuesto por AppLayout (Outlet): búsqueda y acciones compartidas.
  const { searchQuery, onOpenUpload, openCreateAlbum } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // lista de fotos/vídeos a mostrar
  const [loading, setLoading] = useState(true); // controla el estado de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [filterType, setFilterType] = useState("all"); // filtro activo: "all" | "image" | "video"
  const [activePhoto, setActivePhoto] = useState(null); // elemento abierto en el lightbox (UI pendiente)

  // Efecto de carga/recarga: se ejecuta al montar y cuando cambia búsqueda o filtro.
  // `cancelled` evita aplicar estado si el efecto se limpia antes de resolver (cambio rápido de filtros).
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        if (USE_DUMMY_DATA) {
          // Modo dummy: simula latencia y usa el array local DUMMY_MEDIA.
          await new Promise((resolve) => setTimeout(resolve, 1000));
          if (!cancelled) setPhotos(DUMMY_MEDIA);
          return;
        }

        // Modo real (ImageKit/API): punto único para integrar el backend.
        // Usa `searchQuery` y `filterType` para pedir los medios filtrados.
        // Importante: asignar solo si el efecto sigue vigente (!cancelled).
        // Ejemplo futuro:
        // const res = await api.get('/media', { params: { q: searchQuery, type: filterType } });
        // if (!cancelled) setPhotos(res.data.media);
        if (!cancelled) setPhotos([]);
      } catch (error) {
        console.error(error);
        if (!cancelled) setPhotos([]);
      } finally {
        // Apaga el loading salvo que el efecto ya se haya descartado.
        if (!cancelled) setLoading(false);
      }
    };

    load();
    // Limpieza: marca el efecto como cancelado para ignorar respuestas tardías.
    return () => {
      cancelled = true;
    };
  }, [searchQuery, filterType]);

  // Alterna la selección de una foto por id (la añade o la quita de selectedIds).
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) // si el id ya estaba seleccionado...
        ? prev.filter((item) => item !== id) // ...lo quita
        : [...prev, id], // ...si no, lo añade
    );
  };

  // --- Acciones (stubs): pendientes de conectar con la API real ---
  // Alterna el favorito de un medio. Debe devolver { media } con el estado actualizado.
  const toggleFavorite = async (id) => {
    console.log(id);
  };

  // Mueve un medio a la papelera (stub local: lo quita de la lista y cierra el lightbox si estaba abierto).
  const handleTrash = async (id) => {
    console.log(id);
    setPhotos((prev) => prev.filter((p) => p._id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    setActivePhoto((prev) => (prev && prev._id === id ? null : prev));
  };

  // Marca como favoritos los medios seleccionados (acción masiva).
  const handleBulkFavorite = async () => {
    console.log(selectedIds);
  };

  // Mueve a la papelera los medios seleccionados (acción masiva).
  const handleBulkTrash = async () => {
    console.log(selectedIds);
  };

  // Alterna favorito y sincroniza el resultado en la lista local y en el lightbox activo.
  // Nota: si `toggleFavorite` (API) no devuelve respuesta (stub), se alterna localmente.
  const updateFavorite = async (id) => {
    try {
      const res = await toggleFavorite(id);
      // Usa el valor de la API si existe; si no, invierte el favorito localmente.
      const current = photos.find((p) => p._id === id);
      const nextFavorite = res?.media?.isFavorite ?? !current?.isFavorite;

      // Refleja el nuevo estado de favorito en la grilla.
      setPhotos((prev) =>
        prev.map((p) => (p._id === id ? { ...p, isFavorite: nextFavorite } : p)),
      );

      // Si la foto actual del lightbox es la misma, también la actualiza.
      setActivePhoto((prev) =>
        prev && prev._id === id ? { ...prev, isFavorite: nextFavorite } : prev,
      );
    } catch (error) {
      console.error(error);
    }
  };

  // TODO (WIP): conectar con la API/flujo real de álbumes y acciones masivas.
  void openCreateAlbum;
  void handleBulkFavorite;
  void handleBulkTrash;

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
        // Estado de carga
        <div className="flex justify-center items-center py-20">
          <TailSpin
            height={40}
            width={40}
            color="#0891B2"
            ariaLabel="loading"
          />
        </div>
      ) : photos.length === 0 ? (
        // Estado vacío: mensaje distinto si hay búsqueda activa + CTA para subir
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
        // Contenido principal: grilla de medios (lightbox y barra de selección pendientes)
        <>
          <PhotoGrid
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleFavorite={updateFavorite}
            onSelectPhoto={(photo) => setActivePhoto(photo)}
          />
          {/* TODO: PhotoLightbox (usar activePhoto) */}

          {/* TODO: BulkSelectionBar (acciones masivas sobre selectedIds) */}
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
          openCreateAlbum?.(photo._id);
        }}
      />

      <BulkSelectionBar
        count={selectedIds.length}
        onClear={() => setSelectedIds([])}
        onFavorite={handleBulkFavorite}
        onAddToAlbum={() => openCreateAlbum?.(selectedIds)}
        onTrash={handleBulkTrash}
      />
    </div>
  );
};

export default PhotosPage;
