import { useEffect, useState } from "react";
import { MopIcon, PlayIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";
import PageHeader from "../components/PageHeader";
import ConfirmPopup from "../components/ConfirmPopup";
import MediaImage from "../components/photos/MediaImage";
import { fetchTrash } from "../services/fetch";
import {
  deleteMediaPermanent,
  emptyTrash,
  updateMediaTrash,
} from "../services/mutations";

/**
 * Página de papelera.
 *
 * Responsabilidades:
 * - Cargar y mostrar los medios marcados como eliminados (fotos y vídeos).
 * - Permitir restaurar un medio a la librería o borrarlo permanentemente.
 * - Confirmar y ejecutar el borrado permanente de un medio o de toda la papelera.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): `fetchTrash` y las mutations operan sobre
 *   `dummyMediaStore` (base de datos en memoria clonada de DUMMY_MEDIA) con latencia
 *   simulada. Los cambios persisten mientras dure la sesión.
 * - Real (USE_DUMMY_DATA = false): los puntos únicos de integración están en
 *   `src/services/fetch.js` y `src/services/mutations.js`, sin tocar esta página.
 */
const TrashPage = () => {
  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]);                    // medios en papelera a renderizar
  const [loading, setLoading] = useState(true);                // controla el indicador de carga
  const [confirmAction, setConfirmAction] = useState(null);    // acción pendiente de confirmar: { type: "empty" } | { type: "delete", id }
  const [confirmLoading, setConfirmLoading] = useState(false); // evita acciones duplicadas mientras se confirma
  const [restoringIds, setRestoringIds] = useState([]);        // ids que se están restaurando en este momento

  // Carga de la papelera según el modo de datos (dummy/API vía fetchTrash).
  // `cancelled` evita aplicar estado si el componente se desmonta antes de resolver.
  useEffect(() => {
    let cancelled = false;

    const loadTrash = async () => {
      setLoading(true);
      try {
        const data = await fetchTrash();
        if (!cancelled) setPhotos(data.media || []);
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setPhotos([]);
          toast.error(error?.response?.data?.message || "Unable to load trash.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTrash();
    // Limpieza: ignora respuestas tardías si se desmonta/cambia el efecto.
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Acciones ---
  // Abre la confirmación para vaciar la papelera solo si hay elementos.
  const handleEmptyTrash = () => {
    if (photos.length === 0) {
      return;
    }

    setConfirmAction({ type: "empty" });
  };

  // Restaura un medio: `updateMediaTrash(id, true)` quita isTrash en el store/API.
  // Se sincroniza la grilla local sin recargar; en modo real la mutación es el punto único.
  const handleRestore = async (id) => {
    if (restoringIds.includes(id)) return;

    setRestoringIds((prev) => [...prev, id]);
    try {
      const res = await updateMediaTrash(id, true);
      setPhotos((prev) => prev.filter((p) => p._id !== id));
      toast.success(res?.message || "Media restored to your library.");
      // Notifica a Sidebar/PhotosPage para que refresquen contadores y listado.
      window.dispatchEvent(new Event("media-uploaded"));
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || "Unable to restore media.");
    } finally {
      setRestoringIds((prev) => prev.filter((rid) => rid !== id));
    }
  };

  // Abre la confirmación de borrado permanente para el medio seleccionado.
  const handleDeletePermanent = (id) => {
    setConfirmAction({ type: "delete", id });
  };

  // Ejecuta la acción confirmada (vaciar papelera o borrar un medio) y actualiza
  // el estado local sin necesidad de refetch. El popup se cierra solo si hay éxito.
  const handleConfirm = async () => {
    if (!confirmAction || confirmLoading) {
      return;
    }

    const { type, id } = confirmAction;
    setConfirmLoading(true);

    try {
      if (type === "empty") {
        const res = await emptyTrash();
        setPhotos([]);
        toast.success(res?.message || "Trash emptied.");
      } else if (type === "delete") {
        const res = await deleteMediaPermanent(id);
        setPhotos((prev) => prev.filter((p) => p._id !== id));
        toast.success(res?.message || "Item permanently deleted.");
      }

      window.dispatchEvent(new Event("media-uploaded"));
      setConfirmAction(null);
    } catch (error) {
      console.error(error);
      toast.error(
        error?.response?.data?.message ||
        (type === "empty"
          ? "Unable to empty trash."
          : "Unable to permanently delete this item."),
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Header: título, contador y acción de vaciar papelera -------- */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        {/* Lado izquierdo: icono, título, contador y descripción */}
        <PageHeader
          icon={Trash2Icon}
          title="Trash"
          count={photos.length}
          description="Items in trash can be restored or permanently removed"
        />

        {/* Lado derecho: CTA para vaciar la papelera (abre confirmación) */}
        {photos.length > 0 && (
          <button
            onClick={handleEmptyTrash}
            className="flex items-center px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium rounded-full transition cursor-pointer"
          >
            <MopIcon className="size-4 mr-2" />
            <span>Clear Trash</span>
          </button>
        )}
      </div>

      {/* -------- Contenido: carga / vacío / grilla de medios en papelera -------- */}
      {loading ? (
        // Estado de carga mientras se obtienen los medios de la papelera.
        <div className="flex justify-center items-center py-20">
          <TailSpin
            height={40}
            width={40}
            color="#0891B2"
            ariaLabel="loading"
          />
        </div>
      ) : photos.length === 0 ? (
        // Estado vacío: no hay medios esperando restauración o borrado permanente.
        <div className="text-center py-20 px-4 xl:mt-40 bg-white rounded-3xl border border-slate-200/80 max-w-lg mx-auto">
          <h3 className="text-lg font-medium text-slate-800">Trash is empty</h3>

          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Deleted photos and videos will be safely stored here before
            permanent removal.
          </p>
        </div>
      ) : (
        // Grilla de tarjetas: miniatura, badge de vídeo y acciones por medio.
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {photos.map((photo) => {
            // Detecta vídeo por tipo, formato o extensión de la URL (igual que PhotoCard).
            const isVideo =
              photo.mediaType === "video" ||
              photo.format === "mp4" ||
              photo.format === "mov" ||
              photo.format === "webm" ||
              photo.url?.endsWith(".mp4");

            return (
              <div
                key={photo._id}
                className="group relative rounded-2xl overflow-hidden bg-white border border-slate-200 flex flex-col"
              >
                <div className="aspect-square relative overflow-hidden bg-slate-100">
                  {/* MediaImage centraliza la alternancia nativo/ImageKit según src/config/media.js */}
                  <MediaImage
                    src={photo.thumbnailUrl || photo.url}
                    alt={photo.title}
                    loading="lazy"
                    className="size-full object-cover"
                  />

                  {/* Badge de vídeo solo para medios de tipo video */}
                  {isVideo && (
                    <div className="absolute bottom-2 right-2 flex items-center gap-1 px-1.5 py-0.5 bg-black/70 backdrop-blur-xs text-white rounded text-[10px] font-medium pointer-events-none">
                      <PlayIcon className="size-2.5 fill-white" />
                      <span>Video</span>
                    </div>
                  )}
                </div>

                {/* Pie: título del medio y acciones rápidas (restaurar / borrar) */}
                <div className="p-2.5 flex items-center justify-between bg-white border-t border-slate-100">
                  <span className="truncate text-xs text-slate-700" title={photo.title}>
                    {photo.title}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* Restaura el medio a la librería sin confirmación (es reversible) */}
                    <button
                      onClick={() => handleRestore(photo._id)}
                      disabled={restoringIds.includes(photo._id)}
                      className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Restore to library"
                    >
                      <RotateCcwIcon className="size-3.5" />
                    </button>

                    {/* Borrado permanente: requiere confirmación porque no se puede deshacer */}
                    <button
                      onClick={() => handleDeletePermanent(photo._id)}
                      className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition cursor-pointer"
                      title="Delete permanently"
                    >
                      <Trash2Icon className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Popup de confirmación: vacía la papelera o borra un medio (dummy o API según USE_DUMMY_DATA) */}
      {confirmAction && (
        <ConfirmPopup
          title={
            confirmAction.type === "empty"
              ? "Clear Trash?"
              : "Delete Permanently?"
          }
          description={
            confirmAction.type === "empty" ? (
              <>
                Are you sure you want to permanently delete all{" "}
                <strong>{photos.length}</strong> items in trash? This cannot be
                undone.
              </>
            ) : (
              "Are you sure you want to permanently delete this item? This cannot be undone."
            )
          }
          confirmText={confirmAction.type === "empty" ? "Clear Trash" : "Delete"}
          loading={confirmLoading}
          onClose={() => !confirmLoading && setConfirmAction(null)}
          onConfirm={handleConfirm}
        />
      )}
    </div>
  );
};

export default TrashPage;
