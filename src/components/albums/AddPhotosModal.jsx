import { useEffect, useState } from "react";
import { fetchPhotos } from "../../services/fetch";
import { addPhotosToAlbum } from "../../services/mutations";
import { CheckIcon, ImageIcon, PlayIcon, XIcon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import { USE_DUMMY_DATA } from "../../config/media";

/**
 * Modal para agregar fotos/vídeos existentes de la librería a un álbum.
 *
 * Contrato:
 * - isOpen: controla visibilidad (si es false devuelve null). Carga la librería cada vez
 *   que se abre (o cambia `existingPhotoIds` estando abierto).
 * - albumId: id del álbum al que se agregan fotos.
 * - existingPhotoIds: ids ya presentes en el álbum (se excluyen de la lista disponible;
 *   el servidor además fusiona sin duplicar en el array del álbum).
 * - onClose: cierra el modal. Tras agregar con éxito se invoca automáticamente y también
 *   se limpia `selectedIds` (si falla, muestra `toast.error` y permanece abierto).
 * - onPhotosAdded(updatedAlbum): callback invocado con el álbum actualizado (`res.album`)
 *   justo antes de limpiar selección y cerrar.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): `fetchPhotos` filtra el array estático `DUMMY_MEDIA`
 *   y `addPhotosToAlbum` actualiza `dummyAlbumsStore` (buscando fotos en `DUMMY_MEDIA`),
 *   ambos con latencia simulada.
 * - Real (USE_DUMMY_DATA = false): GET /api/media (sin filtros) y POST /api/albums/:id/photos
 *   a través de `src/services/fetch.js` y `src/services/mutations.js`.
 *
 * ⚠ IMPORTANTE (datos dummy actuales):
 * - `DUMMY_ALBUMS_DATA` contiene un único álbum de ejemplo cuyo `photos` incluye TODAS
 *   las fotos de DUMMY_MEDIA (11 de 11), clonado en `dummyAlbumsStore`.
 * - Por eso es NORMAL que este modal muestre "No additional photos available" mientras
 *   ese álbum siga teniendo todas las fotos: no quedan medios fuera del álbum.
 * - Esto NO significa que el botón/modal esté roto.
 * - Para probar el flujo dummy: quita una foto del álbum y vuelve a abrir "Add Photos".
 */
const AddPhotosModal = ({
  isOpen,
  albumId,
  existingPhotoIds,
  onClose,
  onPhotosAdded,
}) => {
  const [availablePhotos, setAvailablePhotos] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Carga la librería al abrir y excluye las fotos que ya están en el álbum.
  // `cancelled` evita aplicar estado si el modal se cierra antes de resolver.
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const fetchLibrary = async () => {
      setLoading(true);
      try {
        const res = await fetchPhotos();
        if (cancelled) return;
        const existingSet = new Set(existingPhotoIds);
        const notInAlbum = (res.media || []).filter((p) => !existingSet.has(p._id));
        setAvailablePhotos(notInAlbum);
      } catch (error) {
        console.error(error);
        if (!cancelled) setAvailablePhotos([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchLibrary();
    return () => {
      cancelled = true;
    };
  }, [isOpen, existingPhotoIds]);

  if (!isOpen) {
    return null;
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  };

  const handleAdd = async () => {
    if (selectedIds.length === 0) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await addPhotosToAlbum(albumId, selectedIds);
      toast.success(res?.message || "Photos added.");
      onPhotosAdded(res.album);
      setSelectedIds([]);
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to add photos.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setSelectedIds([]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* -------- Header -------- */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h3 className="font-medium text-slate-800 text-base">
              Add Photos to Album
            </h3>
          </div>

          <button
            onClick={handleClose}
            disabled={submitting}
            className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition cursor-pointer disabled:opacity-60"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <TailSpin
                height={40}
                width={40}
                color="#0891B2"
                ariaLabel="loading"
              />
            </div>
          ) : availablePhotos.length === 0 ? (
            <div className="text-center py-16 text-slate-400 space-y-2">
              <div className="mx-auto mb-3 size-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <ImageIcon className="size-6" />
              </div>
              <p className="font-medium text-sm text-slate-600">
                No additional photos available
              </p>

              <p className="text-xs">
                All your photos are already in this album, or upload more photos
                first.
              </p>

              {/* ⚠ Aviso visible para el caso dummy actual (álbum de ejemplo con toda la librería). */}
              {USE_DUMMY_DATA && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-4 inline-block">
                  <strong>Dummy data:</strong> el álbum de ejemplo ya incluye
                  todas las fotos de DUMMY_MEDIA. Quita una foto del álbum y
                  vuelve a abrir este modal para probar cómo se agregan.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {availablePhotos.map((photo) => {
                const isSelected = selectedIds.includes(photo._id);
                const isVideo =
                  photo.mediaType === "video" ||
                  photo.format === "mp4" ||
                  photo.format === "mov" ||
                  photo.format === "webm" ||
                  photo.url?.endsWith(".mp4");

                return (
                  <div
                    key={photo._id}
                    onClick={() => toggleSelect(photo._id)}
                    className={`relative aspect-square rounded-2xl overflow-hidden cursor-pointer border-2 transition-all group ${
                      isSelected
                        ? "border-cyan-600"
                        : "border-transparent hover:border-slate-300"
                    }`}
                  >
                    <img
                      src={photo.thumbnailUrl || photo.url}
                      alt={photo.title}
                      className="size-full object-cover"
                    />

                    {isVideo && (
                      <div className="absolute bottom-2 left-2 flex items-center gap-1 px-1.5 py-0.5 bg-black/70 backdrop-blur-xs text-white rounded text-[10px] font-medium pointer-events-none">
                        <PlayIcon className="size-2.5 fill-white" />
                        <span>Video</span>
                      </div>
                    )}

                    <div
                      className={`absolute top-2 right-2 size-6 rounded-full flex items-center justify-center transition-all ${
                        isSelected
                          ? "bg-cyan-600 text-white scale-100"
                          : "bg-black/40 text-transparent group-hover:text-white group-hover:bg-black/60"
                      }`}
                    >
                      <CheckIcon className="size-3.5 stroke-3" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <span>{selectedIds.length} item(s) selected</span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClose}
              disabled={submitting}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200/60 rounded-full font-medium transition cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              onClick={handleAdd}
              disabled={submitting || selectedIds.length === 0}
              className="flex items-center gap-2 px-6 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-sm font-semibold rounded-full transition cursor-pointer"
            >
              {submitting ? (
                <TailSpin
                  height={18}
                  width={18}
                  color="#FFFFFF"
                  ariaLabel="submitting"
                />
              ) : (
                `Add Selected (${selectedIds.length})`
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddPhotosModal;
