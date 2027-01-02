import {
  CheckSquareIcon,
  FolderMinusIcon,
  FolderPlusIcon,
  StarIcon,
  StarOffIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { TailSpin } from "react-loader-spinner";

/**
 * Barra flotante de acciones masivas para la selección de medios.
 *
 * Se muestra solo cuando hay elementos seleccionados (`count > 0`).
 * Es un componente presentacional/controlado: no conoce los ids seleccionados,
 * solo recibe la cantidad y callbacks; el padre define la acción real (p. ej.
 * usando `selectedIds`). Cada acción es opcional: solo se renderiza su botón si
 * se pasa el callback correspondiente (retrocompatible con PhotosPage).
 *
 * Props:
 * - count: número de elementos seleccionados.
 * - onClear: limpia la selección.
 * - onFavorite: opcional; acción de favorito en lote (marcar o quitar según `favoriteAction`).
 * - favoriteLabel: texto del botón de favorito (por defecto "Favorite").
 * - favoriteAction: "add" (icono estrella) | "remove" (icono estrella tachada).
 * - onAddToAlbum: opcional; abre el flujo para agregar la selección a un álbum.
 * - addToAlbumLabel: texto del botón de añadir a álbum.
 * - onRemoveFromAlbum: opcional; quita la selección del álbum actual (sin borrarla).
 * - removeFromAlbumLabel: texto del botón de quitar del álbum.
 * - onTrash: opcional; mueve la selección a la papelera.
 * - loading: deshabilita los botones mientras hay una acción en lote en curso.
 */
const BulkSelectionBar = ({
  count,
  onClear,
  onFavorite,
  favoriteLabel = "Favorite",
  favoriteAction = "add",
  onAddToAlbum,
  addToAlbumLabel = "Add to album",
  onRemoveFromAlbum,
  removeFromAlbumLabel = "Remove from album",
  onTrash,
  loading = false,
}) => {
  // Sin selección no se muestra la barra.
  if (count === 0) {
    return null;
  }

  const FavoriteIcon = favoriteAction === "remove" ? StarOffIcon : StarIcon;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg rounded-full px-4 sm:px-5 py-3 flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-slate-800 transition-all duration-200 select-none">
      {/* Contador de selección + botón para limpiar */}
      <div className="flex items-center gap-2 border-r border-slate-200 pr-3">
        <button
          onClick={onClear}
          disabled={loading}
          className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          title="Clear Selection"
        >
          <XIcon className="size-3.5" />
        </button>

        <span className="text-sm font-medium text-cyan-600 flex items-center gap-1.5 whitespace-nowrap">
          {loading ? (
            <TailSpin height={14} width={14} color="#0891B2" ariaLabel="loading" />
          ) : (
            <CheckSquareIcon className="size-3.5" />
          )}
          {count} selected
        </span>
      </div>

      {/* Acciones masivas sobre la selección actual */}
      <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
        {onFavorite && (
          <button
            onClick={onFavorite}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-slate-100 text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FavoriteIcon className="size-3.5 text-slate-500" />
            <span className="hidden sm:inline">{favoriteLabel}</span>
          </button>
        )}

        {onAddToAlbum && (
          <button
            onClick={onAddToAlbum}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-slate-100 text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FolderPlusIcon className="size-3.5 text-slate-500" />
            <span className="hidden sm:inline">{addToAlbumLabel}</span>
          </button>
        )}

        {onRemoveFromAlbum && (
          <button
            onClick={onRemoveFromAlbum}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-slate-100 text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FolderMinusIcon className="size-3.5 text-slate-500" />
            <span className="hidden sm:inline">{removeFromAlbumLabel}</span>
          </button>
        )}

        {onTrash && (
          <button
            onClick={onTrash}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-red-50 text-xs font-medium text-red-600 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2Icon className="size-3.5" />
            <span className="hidden sm:inline">Move to trash</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default BulkSelectionBar;
