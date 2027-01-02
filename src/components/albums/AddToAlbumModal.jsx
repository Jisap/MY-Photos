import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckIcon, FolderPlusIcon, FolderHeartIcon, ImageIcon, PlusIcon, XIcon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import { fetchAlbums } from "../../services/fetch";
import { addPhotosToAlbum } from "../../services/mutations";

/**
 * Modal selector para añadir medios a un álbum existente o crear uno nuevo.
 *
 * Se monta a nivel global en `AppLayout` y se abre con `openAddToAlbum(ids)` del Outlet
 * context. Carga los álbumes cada vez que se abre (`isOpen` pasa a true) y, para cada
 * álbum, compara `album.photos` (admite objetos poblados u ObjectId/strings) con los
 * `photoIds` normalizados para indicar cuáles faltan:
 * - Todos ya presentes: badge "In album" y botón deshabilitado (no hace petición).
 * - Faltan algunos: etiqueta "+N new"; faltan todos: icono "+".
 * - Durante una adición (`addingAlbumId` con valor), se bloquean los demás envíos
 *   (botones de álbum con `disabled` y guarda en `handleCreateNew`).
 *
 * Contrato:
 * - isOpen: controla visibilidad (si es false devuelve null).
 * - photoIds: ids de los medios a añadir (acepta array o string suelto; se normalizan
 *   a strings únicos no vacíos; `idsKey` evita recargar si el padre pasa otro array con los mismos ids).
 * - onClose: cierra el modal (también se llama automáticamente tras añadir con éxito).
 * - onSelectCreateNew(normalizedIds): opcional; al pulsar "Create a new album" recibe los
 *   ids normalizados. En esta rama el modal NO se cierra por sí mismo: el padre debe cerrarlo
 *   y abrir CreateAlbumModal con esos ids (AppLayout lo hace en `handleSelectCreateNewFromAdd`).
 * - onPhotosAdded(updatedAlbum): opcional; tras añadir a un álbum existente se ejecuta en
 *   este orden: `toast.success` -> `onPhotosAdded?.(res?.album)` -> `onClose()`. Si falla,
 *   muestra `toast.error` y el modal permanece abierto.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): `fetchAlbums` lee `dummyAlbumsStore` y
 *   `addPhotosToAlbum` añade fotos de `DUMMY_MEDIA` al álbum en `dummyAlbumsStore` sin
 *   duplicar, con latencia simulada.
 * - Real (USE_DUMMY_DATA = false): GET /api/albums y POST /api/albums/:id/photos.
 */
const AddToAlbumModal = ({
  isOpen,
  photoIds,
  onClose,
  onSelectCreateNew,
  onPhotosAdded,
}) => {
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addingAlbumId, setAddingAlbumId] = useState(null); // id del álbum en curso (evita doble envío)

  // Normaliza la entrada a array de strings únicos no vacíos (contrato del backend).
  // La clave serializada evita relanzar la carga si el padre pasa un array nuevo con los mismos ids.
  const idsKey = useMemo(() => {
    const list = Array.isArray(photoIds) ? photoIds : photoIds ? [photoIds] : [];
    return [...new Set(list.filter(Boolean).map(String))].join(",");
  }, [photoIds]);

  const normalizedPhotoIds = useMemo(
    () => (idsKey ? idsKey.split(",") : []),
    [idsKey],
  );

  // Carga los álbumes del usuario al abrir el modal.
  // `cancelledRef` evita aplicar estado si el modal se cierra antes de resolver.
  const loadAlbums = useCallback(async ({ cancelledRef } = {}) => {
    setLoading(true);
    try {
      const data = await fetchAlbums();
      if (cancelledRef?.current) return;
      setAlbums(data?.albums || []);
    } catch (error) {
      console.error(error);
      if (!cancelledRef?.current) {
        setAlbums([]);
        toast.error(error?.response?.data?.message || "Unable to load albums.");
      }
    } finally {
      if (!cancelledRef?.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const cancelledRef = { current: false };
    const timer = setTimeout(() => {
      setAddingAlbumId(null);
      loadAlbums({ cancelledRef });
    }, 0);

    return () => {
      cancelledRef.current = true;
      clearTimeout(timer);
    };
  }, [isOpen, loadAlbums]);

  if (!isOpen) {
    return null;
  }

  // Añade los medios seleccionados al álbum elegido (el backend fusiona sin duplicar).
  const handleSelectAlbum = async (album) => {
    if (addingAlbumId || normalizedPhotoIds.length === 0) return;

    setAddingAlbumId(album._id);
    try {
      const res = await addPhotosToAlbum(album._id, normalizedPhotoIds);
      toast.success(res?.message || "Photos added to album.");
      onPhotosAdded?.(res?.album);
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to add photos.");
    } finally {
      setAddingAlbumId(null);
    }
  };

  const handleCreateNew = () => {
    if (addingAlbumId) return;
    onSelectCreateNew?.(normalizedPhotoIds);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
        {/* -------- Header -------- */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderPlusIcon className="size-5 text-cyan-600" />
            <div>
              <h3 className="font-medium text-slate-800 text-base">Add to Album</h3>
              <p className="text-xs text-slate-500">
                {normalizedPhotoIds.length} {normalizedPhotoIds.length === 1 ? "item" : "items"} selected
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={!!addingAlbumId}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Close"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* -------- Opción de crear álbum nuevo -------- */}
        <div className="px-5 pt-4">
          <button
            type="button"
            onClick={handleCreateNew}
            disabled={!!addingAlbumId || normalizedPhotoIds.length === 0}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-dashed border-cyan-300 bg-cyan-50/50 hover:bg-cyan-50 text-cyan-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="size-10 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center shrink-0">
              <PlusIcon className="size-5" />
            </span>
            <span className="text-left">
              <span className="block text-sm font-semibold">New Album</span>
              <span className="block text-xs text-cyan-600/80">
                Create a new album with {normalizedPhotoIds.length === 1 ? "this item" : "these items"}
              </span>
            </span>
          </button>
        </div>

        {/* -------- Lista de álbumes existentes -------- */}
        <div className="p-5 overflow-y-auto flex-1 space-y-2">
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <TailSpin
                height={36}
                width={36}
                color="#0891B2"
                ariaLabel="loading"
              />
            </div>
          ) : albums.length === 0 ? (
            <div className="text-center py-10 text-slate-400 space-y-2">
              <div className="mx-auto mb-3 size-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <FolderHeartIcon className="size-6" />
              </div>
              <p className="font-medium text-sm text-slate-600">No albums yet</p>
              <p className="text-xs">
                Create a new album above to add your selected photos.
              </p>
            </div>
          ) : (
            albums.map((album) => {
              const photos = Array.isArray(album.photos) ? album.photos : [];
              const firstPhoto = photos[0];
              const coverUrl =
                firstPhoto && typeof firstPhoto === "object"
                  ? firstPhoto.thumbnailUrl || firstPhoto.url
                  : null;

              // Ids ya presentes en el álbum (sirven objetos poblados u ObjectId/string).
              const existingIds = new Set(
                photos
                  .map((p) => (p && typeof p === "object" ? p._id : p))
                  .filter(Boolean)
                  .map(String),
              );
              const missingCount = normalizedPhotoIds.filter(
                (id) => !existingIds.has(id),
              ).length;
              const allInAlbum = normalizedPhotoIds.length > 0 && missingCount === 0;
              const isAddingThis = addingAlbumId === album._id;
              const disabled = !!addingAlbumId || allInAlbum || normalizedPhotoIds.length === 0;

              return (
                <button
                  key={album._id}
                  type="button"
                  onClick={() => handleSelectAlbum(album)}
                  disabled={disabled}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition ${
                    allInAlbum
                      ? "border-slate-100 bg-slate-50/70 cursor-default"
                      : "border-slate-200/80 hover:border-cyan-300 hover:bg-cyan-50/30 cursor-pointer"
                  } disabled:opacity-70`}
                >
                  {/* Portada o placeholder */}
                  <div className="size-11 rounded-lg bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-slate-300">
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={album.title}
                        className="size-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="size-5" />
                    )}
                  </div>

                  {/* Título y conteo */}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {album.title}
                    </p>
                    <p className="text-xs text-slate-400">
                      {photos.length} {photos.length === 1 ? "item" : "items"}
                    </p>
                  </div>

                  {/* Estado / feedback de la acción */}
                  <div className="shrink-0 pl-2">
                    {isAddingThis ? (
                      <TailSpin
                        height={18}
                        width={18}
                        color="#0891B2"
                        ariaLabel="adding"
                      />
                    ) : allInAlbum ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                        <CheckIcon className="size-3" />
                        In album
                      </span>
                    ) : missingCount < normalizedPhotoIds.length ? (
                      <span className="text-xs font-medium text-cyan-700">
                        +{missingCount} new
                      </span>
                    ) : (
                      <PlusIcon className="size-4 text-slate-400" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default AddToAlbumModal;
