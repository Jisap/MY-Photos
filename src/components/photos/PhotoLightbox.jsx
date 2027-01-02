import { useState, useEffect, useCallback } from "react";
import {
  X,
  ChevronLeftIcon,
  ChevronRightIcon,
  StarIcon,
  InfoIcon,
  Download,
  Trash2,
  FolderPlus,
  FolderMinus,
  Calendar,
  HardDrive,
  Maximize2,
  Film,
  SparkleIcon,
} from "lucide-react";
import { Image, Video } from "@imagekit/react";
import { isImageKitEnabled, IMAGEKIT_URL_ENDPOINT } from "../../config/media";

/**
 * Lightbox para ver fotos/vídeos en pantalla completa.
 *
 * Soporta dos modos de renderizado según `isImageKitEnabled` de `src/config/media.js`
 * (`isImageKitEnabled = !USE_DUMMY_DATA && !!IMAGEKIT_URL_ENDPOINT`):
 * - ImageKit habilitado: usa `<Image>` / `<Video>` de `@imagekit/react` con
 *   `urlEndpoint={IMAGEKIT_URL_ENDPOINT}` y `src={activePhoto.url}` (ruta o URL del asset
 *   esperada por ImageKit dentro de ese endpoint).
 * - Modo dummy/local o sin endpoint: usa `<img>` / `<video>` nativos con la URL tal cual.
 *
 * Navegación e índice:
 * - Mantiene `currentIndex` como estado interno calculado SOLO al montar a partir de
 *   `currentPhoto._id` (si no lo encuentra en `photos`, cae a 0). No se recalcula en un
 *   efecto si cambian `currentPhoto` o `photos` sin remontar.
 * - Por eso las tres páginas que lo usan (`PhotosPage`, `FavoritesPage`, `AlbumDetailPage`)
 *   lo montan con `key={activePhoto?._id ?? "lightbox-closed"}`: al abrir otro medio o
 *   cerrarlo, React remonta el componente y reinicia `currentIndex` y `showInfo`.
 * - Navegación cíclica con botones (visibles si `photos.length > 1`) y flechas del teclado
 *   (`ArrowLeft`/`ArrowRight`), y cierre con `Escape` (listener en `window`). Prev/next
 *   solo cambian `currentIndex` interno: `currentPhoto` del padre sigue apuntando al medio
 *   con el que se abrió (pendiente mejora #4: sincronizar foto activa con la página padre).
 *
 * Props:
 * - photos: lista de medios para navegar prev/next (contador "X of N" sobre `photos.length`).
 * - currentPhoto: medio inicial a mostrar; si es null o el índice queda fuera de `photos`, no renderiza.
 * - onClose: cierra el lightbox (botón X o tecla Escape).
 * - onToggleFavorite(id): alterna favorito del medio activo.
 * - onTrashPhoto(id): opcional; mueve el medio activo a la papelera (botón papelera).
 * - onRemoveFromAlbum(id): opcional; quita el medio del álbum actual sin moverlo a papelera
 *   (botón `FolderMinus`, tooltip "Remove from album"). Es independiente de `onTrashPhoto`:
 *   `AlbumDetailPage` pasa ambos y se ven los dos botones; `PhotosPage` y `FavoritesPage`
 *   solo pasan `onTrashPhoto`.
 * - onAddToAlbum(photo): opcional; si se pasa, muestra el botón que llama a `onAddToAlbum(activePhoto)`
 *   con el objeto completo del medio activo.
 */
const PhotoLightbox = ({
  photos = [],
  currentPhoto,
  onClose,
  onToggleFavorite,
  onTrashPhoto,
  onRemoveFromAlbum,
  onAddToAlbum,
}) => {
  const [showInfo, setShowInfo] = useState(false); // muestra/oculta el panel de detalles
  // Índice del medio activo dentro de `photos`.
  // Se inicializa SOLO al montar: los padres (`PhotosPage`, `FavoritesPage`, `AlbumDetailPage`)
  // pasan `key={activePhoto?._id ?? "lightbox-closed"}` para remontar al abrir/cambiar de
  // foto y que el índice arranque correcto sin sincronizar estado en un effect.
  const [currentIndex, setCurrentIndex] = useState(() => {
    if (!currentPhoto) return -1;
    const idx = photos.findIndex((p) => p._id === currentPhoto._id);
    return idx >= 0 ? idx : 0;
  });

  // Navega al medio anterior (cíclico).
  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  }, [photos.length]);

  // Navega al medio siguiente (cíclico).
  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  }, [photos.length]);

  // Atajos de teclado globales mientras el lightbox está abierto.
  // Nota: se suscribe en window y se limpia al desmontar/cambiar dependencias.
  useEffect(() => {
    if (!currentPhoto) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") handlePrev();
      if (e.key === "ArrowRight") handleNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentPhoto, handlePrev, handleNext, onClose]);

  // No renderiza si no hay medio activo o el índice no es válido.
  if (!currentPhoto || currentIndex < 0 || !photos[currentIndex]) {
    return null;
  }

  // Foto/vídeo que se muestra actualmente (derivado del índice).
  const activePhoto = photos[currentIndex];

  // Determina si el medio activo es vídeo (soporta distintos orígenes de metadatos).
  const isVideo =
    activePhoto.mediaType === "video" ||
    activePhoto.format === "mp4" ||
    activePhoto.format === "mov" ||
    activePhoto.format === "webm" ||
    activePhoto.url?.endsWith(".mp4");

  // Descarga el archivo original usando `activePhoto.url` (con `<a download target="_blank">` temporal).
  // Nota: al ser URL cross-origin (CDN/ImageKit), los navegadores suelen ignorar el atributo
  // `download` y abrir el recurso en una pestaña nueva en lugar de forzar la descarga directa.
  const handleDownload = () => {
    const link = document.createElement("a");
    link.href = activePhoto.url;
    link.download = `${activePhoto.title || "photo"}.${activePhoto.format || "jpg"}`;
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Metadatos formateados para el panel de detalles.
  const formattedSize = activePhoto.size
    ? `${(activePhoto.size / (1024 * 1024)).toFixed(2)} MB`
    : "Unknown";

  const formattedDate = new Date(activePhoto.createdAt).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    },
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col select-none transition-opacity duration-200">
      {/* -------- Barra superior: título y acciones -------- */}
      <div className="h-16 px-6 bg-linear-to-b from-black/60 to-transparent flex items-center justify-between text-white shrink-0 z-20">
        <div className="flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-full transition cursor-pointer text-white"
            title="Close (Esc)"
          >
            <X className="size-5" />
          </button>
          <div>
            <h3 className="text-sm font-semibold truncate max-w-sm">
              {activePhoto.title}
            </h3>
            <p className="text-[11px] text-white/70">
              {currentIndex + 1} of {photos.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onToggleFavorite(activePhoto._id)}
            className={`p-2.5 hover:bg-white/20 rounded-full! transition cursor-pointer text-white ${activePhoto.isFavorite ? "bg-cyan-400 text-slate-900" : ""}`}
            title="Favorite"
          >
            <StarIcon
              className={`size-5 ${activePhoto.isFavorite ? "fill-white" : ""}`}
            />
          </button>

          {onAddToAlbum && (
            <button
              onClick={() => onAddToAlbum(activePhoto)}
              className="p-2.5 hover:bg-white/20 rounded-full transition cursor-pointer text-white"
              title="Add to Album"
            >
              <FolderPlus className="size-5" />
            </button>
          )}

          <button
            onClick={handleDownload}
            className="p-2.5 hover:bg-white/20 rounded-full transition cursor-pointer text-white"
            title="Download"
          >
            <Download className="size-5" />
          </button>

          <button
            onClick={() => setShowInfo((v) => !v)}
            className={`p-2.5 hover:bg-white/20 rounded-full transition cursor-pointer text-white ${showInfo ? "bg-white/30" : ""}`}
            title="Photo details"
          >
            <InfoIcon className="size-5" />
          </button>

          {onRemoveFromAlbum && (
            <button
              onClick={() => onRemoveFromAlbum(activePhoto._id)}
              className="p-2.5 hover:bg-white/20 rounded-full transition cursor-pointer text-white"
              title="Remove from album"
            >
              <FolderMinus className="size-5" />
            </button>
          )}

          {onTrashPhoto && (
            <button
              onClick={() => onTrashPhoto(activePhoto._id)}
              className="p-2.5 hover:bg-white/20 rounded-full transition cursor-pointer text-white"
              title="Move to trash"
            >
              <Trash2 className="size-5" />
            </button>
          )}
        </div>
      </div>

      {/* -------- Área central: visor y navegación -------- */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {/* Botón anterior */}
        {photos.length > 1 && (
          <button
            onClick={handlePrev}
            className="absolute p-3 bg-black/40 hover:bg-black/70 text-white rounded-full transition cursor-pointer z-10 left-4"
            title="Previous photo"
          >
            <ChevronLeftIcon className="size-6" />
          </button>
        )}

        {/* Visor de imagen o vídeo.
            Rama según: (1) si es vídeo y (2) si ImageKit está habilitado.
            - ImageKit: <Image>/<Video> aplican optimización/entrega desde el endpoint.
            - Dummy/local: <img>/<video> nativos consumen la URL directamente. */}
        <div className="size-full p-4 flex items-center justify-center">
          {isVideo ? (
            <div
              key={activePhoto._id}
              className="w-full max-w-4xl max-h-[82vh] flex items-center justify-center overflow-hidden rounded-2xl shadow-2xl bg-black"
            >
              {isImageKitEnabled ? (
                // Vídeo servido por ImageKit (requiere urlEndpoint configurado).
                <Video
                  urlEndpoint={IMAGEKIT_URL_ENDPOINT}
                  src={activePhoto.url}
                  poster={activePhoto.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="max-w-full max-h-[80vh] rounded-xl outline-none"
                />
              ) : (
                // Fallback nativo para modo dummy/local o sin endpoint.
                <video
                  src={activePhoto.url}
                  poster={activePhoto.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="max-w-full max-h-[80vh] rounded-xl outline-none"
                />
              )}
            </div>
          ) : isImageKitEnabled ? (
            // Imagen con optimización/transformaciones de ImageKit.
            <Image
              key={activePhoto._id}
              urlEndpoint={IMAGEKIT_URL_ENDPOINT}
              src={activePhoto.url}
              alt={activePhoto.title}
              className="max-w-full max-h-full object-contain rounded-lg transition-all duration-200"
            />
          ) : (
            // Imagen nativa (modo dummy/local o sin endpoint de ImageKit).
            <img
              key={activePhoto._id}
              src={activePhoto.url}
              alt={activePhoto.title}
              className="max-w-full max-h-full object-contain rounded-lg transition-all duration-200"
            />
          )}
        </div>

        {/* Botón siguiente */}
        {photos.length > 1 && (
          <button
            onClick={handleNext}
            className="absolute p-3 bg-black/40 hover:bg-black/70 text-white rounded-full transition cursor-pointer z-10 right-4"
            title="Next"
          >
            <ChevronRightIcon className="size-6" />
          </button>
        )}

        {/* Panel lateral de detalles */}
        {showInfo && (
          <aside className="absolute right-0 top-0 bottom-0 w-80 bg-white text-slate-800 p-6 overflow-y-auto transition-transform duration-200 z-30">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h4 className="text-slate-800">Media Details</h4>
              <button
                onClick={() => setShowInfo(false)}
                className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-5 pt-4 text-sm">
              <div className="flex gap-2">
                <span className="text-sm text-slate-500">Title :</span>
                <p className="text-slate-800 mt-0.5">{activePhoto.title}</p>
              </div>

              <div className="flex items-start gap-3">
                <Film className="size-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500">Media Type</span>
                  <p className="text-slate-700 text-xs mt-0.5 capitalize">
                    {activePhoto.mediaType ||
                      (isVideo ? "video" : "photo")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="size-4 text-cyan-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500">Date & Time</span>
                  <p className="text-slate-700 text-xs mt-0.5">
                    {formattedDate}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <HardDrive className="size-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500">
                    File Size & Format
                  </span>
                  <p className="text-slate-700 text-xs mt-0.5 capitalize">
                    {formattedSize} - <span>{activePhoto.format || activePhoto.mediaType}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Maximize2 className="size-4 text-cyan-500 shrink-0 mt-0.5" />
                <div>
                  <span className="text-xs text-slate-500">Dimensions</span>
                  <p className="text-slate-700 text-xs mt-0.5">
                    {activePhoto.width || 1920} x {activePhoto.height || 1080} px
                  </p>
                </div>
              </div>

              {activePhoto.objects && activePhoto.objects.length > 0 && (
                <div className="flex items-start gap-3">
                  <SparkleIcon className="size-4 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">Image Objects</p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      {activePhoto.objects.map((obj, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 border border-blue-100 bg-blue-50 text-blue-700 rounded text-xs"
                        >
                          {obj}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

export default PhotoLightbox;
