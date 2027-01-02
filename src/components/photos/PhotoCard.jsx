import { CheckIcon, PlayIcon, StarIcon, Trash2Icon, XIcon } from "lucide-react";
import { useState } from "react";
import { TailSpin } from "react-loader-spinner";
import MediaImage from "./MediaImage";

/**
 * Tarjeta de miniatura para una foto o vídeo.
 *
 * Renderizado de la imagen:
 * - Usa <MediaImage>, que alterna automáticamente entre <Image> de ImageKit y <img> nativo
 *   según la configuración en src/config/media.js (dummy/local vs ImageKit).
 * - Por eso este componente no importa ImageKit directamente: la decisión queda centralizada.
 *
 * Props:
 * - photo: medio a renderizar ({ _id, url, thumbnailUrl, title, mediaType, format, isFavorite }).
 * - isSelected: indica si el medio está seleccionado (checkbox marcado y siempre visible).
 * Callbacks (PhotoCard les pasa el evento de click y hace `stopPropagation` en los
 * botones de acción; PhotoGrid los envuelve para invocarlos con `photo._id`):
 * - onToggleSelect: alterna la selección (botón checkbox; visible al hover o si está seleccionado).
 * - onToggleFavorite: alterna el estado de favorito (siempre visible si ya es favorito;
 *   si no lo es, solo aparece al pasar el cursor sobre la tarjeta).
 * - onClick: abre el medio (p. ej. lightbox) al hacer click en cualquier parte de la tarjeta.
 * - onRemoveFromAlbum: opcional; si se pasa, muestra el botón (icono X, siempre visible)
 *   para quitar el medio del álbum actual SIN enviarlo a papelera.
 * - onTrashPhoto: opcional; si se pasa, muestra el botón (icono papelera, siempre visible)
 *   para mover el medio a la papelera (borrado lógico, independiente de `onRemoveFromAlbum`).
 */
const PhotoCard = ({
  photo,
  isSelected,
  onToggleSelect,
  onToggleFavorite,
  onClick,
  onRemoveFromAlbum,
  onTrashPhoto,
}) => {
  // Controla el placeholder de carga hasta que la miniatura termina de cargar.
  const [imgLoaded, setImgLoaded] = useState(false);

  // Detecta si el medio es vídeo (por tipo, formato o extensión de la URL).
  const isVideo =
    photo.mediaType === "video" ||
    photo.format === "mp4" ||
    photo.format === "mov" ||
    photo.format === "webm" ||
    photo.url?.endsWith(".mp4");

  return (
    <div
      onClick={onClick}
      className="group relative rounded-2xl overflow-hidden cursor-pointer select-none bg-slate-100 border border-slate-200/70 hover:border-cyan-300 transition-transform duration-200 ease-out"
    >
      {/* Contenedor de la miniatura (relación 4:3) */}
      <div className="aspect-4/3 w-full relative overflow-hidden bg-slate-100">
        {/* Spinner visible mientras la imagen no ha cargado */}
        {!imgLoaded && (
          <div className="absolute inset-0 bg-slate-200/80 flex items-center justify-center">
            <TailSpin
              height={28}
              width={28}
              color="#0891B2"
              ariaLabel="loading"
            />
          </div>
        )}

        {/* Miniatura (usa thumbnailUrl si existe; si no, la url original). Alterna nativo/ImageKit según config. */}
        <MediaImage
          src={photo.thumbnailUrl || photo.url}
          alt={photo.title}
          loading="lazy"
          onLoad={() => setImgLoaded(true)}
          className={`size-full object-cover transition-transform duration-300 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"
            }`}
        />

        {/* Badge de vídeo (solo para medios de tipo video) */}
        {isVideo && (
          <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-0.5 bg-black/70 backdrop-blur-xs text-white rounded-full text-[10px] font-medium pointer-events-none group-hover:opacity-0 transition-opacity">
            <PlayIcon
              className="size-2.5
             fill-white"
            />

            <span>Video</span>
          </div>
        )}

        {/* Overlay de gradiente al hacer hover (mejora contraste de controles) */}
        <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

        {/* Botón de selección múltiple (esquina superior izquierda) */}
        <button
          onClick={(e) => {
            e.stopPropagation(); // evita abrir el lightbox al seleccionar
            onToggleSelect(e);
          }}
          className={`absolute top-2.5 left-2.5 size-6 rounded-full! flex items-center justify-center transition-all cursor-pointer z-10 ${isSelected
            ? "bg-cyan-600 text-white scale-105"
            : "bg-white/80 backdrop-blur-xs text-transparent group-hover:text-slate-400 group-hover:bg-white hover:scale-110 opacity-0 group-hover:opacity-100"
            }`}
        >
          <CheckIcon className={`size-3.5 ${isSelected ? "stroke-3" : ""}`} />
        </button>

        {/* Acciones rápidas (esquina superior derecha): quitar de álbum / papelera / favorito */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10">
          {/* Quitar del álbum (solo se muestra si el padre provee la acción; siempre visible para distinguirlo de borrar) */}
          {onRemoveFromAlbum && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onRemoveFromAlbum(e);
              }}
              className="p-1.5 rounded-full! transition-all cursor-pointer bg-white/85 backdrop-blur-xs text-slate-600 hover:text-red-600! hover:bg-white shadow-xs"
              title="Remove from album"
            >
              <XIcon className="size-3.5" />
            </button>
          )}

          {/* Mover a papelera (borrado lógico; siempre visible para que el borrado esté claro en cualquier dispositivo) */}
          {onTrashPhoto && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onTrashPhoto(e);
              }}
              className="p-1.5 rounded-full! transition-all cursor-pointer bg-white/85 backdrop-blur-xs text-slate-600 hover:text-red-600 hover:bg-white shadow-xs"
              title="Move to trash"
            >
              <Trash2Icon className="size-3.5" />
            </button>
          )}

          {/* Alternar favorito (siempre visible si isFavorite; solo al hover si no lo es) */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(e);
            }}
            className={
              photo.isFavorite
                ? "p-1.5 rounded-full! transition-all cursor-pointer bg-white text-cyan-500 scale-100 opacity-100"
                : "p-1.5 rounded-full! transition-all cursor-pointer bg-white/80 backdrop-blur-xs text-slate-600 hover:text-cyan-500 hover:bg-white opacity-0 group-hover:opacity-100"
            }
            title={
              photo.isFavorite ? "Remove from favorites" : "Add to favorites"
            }
          >
            <StarIcon
              className={`size-3.5 ${photo.isFavorite ? "fill-cyan-400 stroke-cyan-500" : ""}`}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PhotoCard;
