import { useEffect, useMemo, useState } from "react";
import { CheckCircle2Icon, FilmIcon, ImageIcon, X } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import { DUMMY_MEDIA } from "../../assets/assets";
import { USE_DUMMY_DATA } from "../../config/media";

/**
 * Modal para agregar fotos/vídeos existentes de la librería a un álbum.
 *
 * Modos de datos:
 * - Dummy (USE_DUMMY_DATA = true): carga DUMMY_MEDIA como librería disponible.
 * - Real (USE_DUMMY_DATA = false): punto único para integrar el fetch de medios.
 *
 * ⚠ IMPORTANTE (datos dummy actuales):
 * - El álbum de ejemplo (DUMMY_ALBUM_DETAIL) ya contiene TODAS las fotos de DUMMY_MEDIA.
 * - Por eso es NORMAL que este modal muestre "No photos available to add" al abrirlo
 *   por primera vez: no hay medios fuera del álbum para seleccionar.
 * - Para probar el flujo dummy: quita una foto del álbum y vuelve a abrir "Add Photos".
 *
 * Props:
 * - isOpen: controla visibilidad.
 * - onClose: cierra el modal.
 * - onAdd(photoIds): callback con los ids seleccionados a agregar.
 * - existingPhotoIds: ids que ya están en el álbum (se excluyen de la lista).
 * - loading: deshabilita acciones mientras se confirma.
 */
const AddPhotosToAlbumModal = ({
  isOpen,
  onClose,
  onAdd,
  existingPhotoIds = [],
  loading = false,
}) => {
  const [media, setMedia] = useState([]);
  const [fetching, setFetching] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  // Carga candidatos al abrir el modal.
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const load = async () => {
      setFetching(true);
      setSelectedIds([]);
      try {
        if (USE_DUMMY_DATA) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          if (!cancelled) setMedia(DUMMY_MEDIA.map((m) => ({ ...m })));
          return;
        }

        // Modo real (API): reemplazar por el fetch real de la librería.
        // const res = await api.get('/media');
        // if (!cancelled) setMedia(res.data.media);
        if (!cancelled) setMedia([]);
      } catch (error) {
        console.error(error);
        if (!cancelled) setMedia([]);
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Excluye medios que ya pertenecen al álbum.
  const availableMedia = useMemo(() => {
    const existing = new Set(existingPhotoIds);
    return media.filter((m) => !existing.has(m._id));
  }, [media, existingPhotoIds]);

  if (!isOpen) return null;

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleClose = () => {
    if (loading) return;
    setSelectedIds([]);
    onClose();
  };

  const handleAdd = () => {
    if (selectedIds.length === 0 || loading) return;
    onAdd(selectedIds);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-medium text-slate-800 text-base">Add photos to album</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select photos or videos from your library.
            </p>
          </div>
          <button
            onClick={handleClose}
            disabled={loading}
            className="p-1.5 cursor-pointer text-slate-400 hover:text-slate-600 disabled:opacity-60"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto min-h-55">
          {fetching ? (
            <div className="flex justify-center items-center py-16">
              <TailSpin height={36} width={36} color="#0891B2" ariaLabel="loading" />
            </div>
          ) : availableMedia.length === 0 ? (
            <div className="text-center py-14">
              <div className="mx-auto mb-3 size-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                <ImageIcon className="size-6" />
              </div>
              <p className="text-sm text-slate-700 font-medium">No photos available to add</p>
              <p className="text-xs text-slate-500 mt-1">
                All your library photos are already in this album, or your library is empty.
              </p>
              {/* ⚠ Aviso visible para el caso dummy actual (álbum de ejemplo con toda la librería). */}
              {USE_DUMMY_DATA && (
                <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-4 inline-block">
                  <strong>Dummy data:</strong> el álbum de ejemplo ya incluye todas las fotos de
                  DUMMY_MEDIA. Quita una foto del álbum y vuelve a abrir este modal para probar
                  cómo se agregan.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {availableMedia.map((item) => {
                const isSelected = selectedIds.includes(item._id);
                const isVideo = item.mediaType === "video" || item.format === "mp4";
                const thumb = item.thumbnailUrl || item.url;
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => toggleSelect(item._id)}
                    className={`relative aspect-square rounded-xl overflow-hidden border text-left cursor-pointer transition ${
                      isSelected
                        ? "border-cyan-500 ring-2 ring-cyan-200"
                        : "border-slate-200 hover:border-cyan-300"
                    }`}
                    title={item.title}
                  >
                    {thumb ? (
                      <img src={thumb} alt={item.title} className="size-full object-cover" />
                    ) : (
                      <div className="size-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <ImageIcon className="size-6" />
                      </div>
                    )}

                    {isVideo && (
                      <div className="absolute bottom-1 left-1 px-1.5 py-0.5 bg-black/65 rounded text-[10px] text-white flex items-center gap-1">
                        <FilmIcon className="size-3" />
                        <span>Video</span>
                      </div>
                    )}

                    <span
                      className={`absolute top-1.5 right-1.5 size-5 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "bg-cyan-600 border-cyan-600 text-white"
                          : "bg-white/80 border-slate-300 text-transparent"
                      }`}
                    >
                      <CheckCircle2Icon className="size-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {selectedIds.length > 0 ? `${selectedIds.length} selected` : "No items selected"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-200/60 rounded-full font-medium transition cursor-pointer disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={loading || selectedIds.length === 0}
              className="min-w-24 flex items-center justify-center gap-2 px-5 py-2 bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white text-sm font-semibold rounded-full transition cursor-pointer"
            >
              {loading ? <TailSpin height={18} width={18} color="#FFFFFF" /> : "Add to album"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddPhotosToAlbumModal;
