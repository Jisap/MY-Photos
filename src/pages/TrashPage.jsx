import { useEffect, useState } from "react";
import { MopIcon, RotateCcwIcon, Trash2Icon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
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
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): `fetchTrash` y las mutations operan sobre
 *   `dummyMediaStore` (base de datos en memoria clonada de DUMMY_MEDIA) con latencia
 *   simulada. Los cambios persisten mientras dure la sesión.
 * - Real (USE_DUMMY_DATA = false): los puntos únicos de integración están en
 *   `src/services/fetch.js` y `src/services/mutations.js`, sin tocar esta página.
 */
const TrashPage = () => {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Carga la papelera al montar. `cancelled` evita aplicar estado si el
  // componente se desmonta antes de resolver la latencia simulada / la API.
  useEffect(() => {
    let cancelled = false;

    const loadTrash = async () => {
      setLoading(true);
      try {
        const data = await fetchTrash();
        if (!cancelled) setPhotos(data.media || []);
      } catch (error) {
        console.error(error);
        if (!cancelled) setPhotos([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTrash();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEmptyTrash = () => {
    if (photos.length === 0) {
      return;
    }

    setConfirmAction({ type: "empty" });
  };

  const handleRestore = async (id) => {
    try {
      await updateMediaTrash(id, true);
      setPhotos((prev) => prev.filter((p) => p._id !== id));
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeletePermanent = (id) => {
    setConfirmAction({ type: "delete", id });
  };

  const handleConfirm = async () => {
    if (!confirmAction) {
      return;
    }

    setConfirmLoading(true);

    try {
      if (confirmAction.type === "empty") {
        await emptyTrash();
        setPhotos([]);
      } else if (confirmAction.type === "delete") {
        await deleteMediaPermanent(confirmAction.id);
        setPhotos((prev) => prev.filter((p) => p._id !== confirmAction.id));
      }

      setConfirmAction(null);
    } catch (error) {
      console.error(error);
    } finally {
      setConfirmLoading(false);
    }
  };

  const targetPhoto =
    confirmAction?.type === "delete"
      ? photos.find((p) => p._id === confirmAction.id)
      : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
          <Trash2Icon className="size-6 text-cyan-500" />
          Trash
          {photos.length > 0 && (
            <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {photos.length}
            </span>
          )}
        </h2>

        <p className="text-xs text-slate-500 mt-0.5">
          Items in trash can be restored or permanently removed
        </p>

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
          <h3 className="text-lg font-medium text-slate-800">Trash is empty</h3>

          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Items you remove from your library will appear here, where you can
            restore them or delete them permanently.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {photos.map((photo) => (
            <div
              key={photo._id}
              className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden flex flex-col"
            >
              <div className="aspect-4/3 bg-slate-100 overflow-hidden">
                <MediaImage
                  src={photo.thumbnailUrl || photo.url}
                  alt={photo.title}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </div>

              <div className="p-3 space-y-2">
                <p className="text-xs text-slate-700 truncate" title={photo.title}>
                  {photo.title}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleRestore(photo._id)}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-xs font-medium rounded-full transition cursor-pointer"
                    title="Restore"
                  >
                    <RotateCcwIcon className="size-3.5" />
                    <span>Restore</span>
                  </button>

                  <button
                    onClick={() => handleDeletePermanent(photo._id)}
                    className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-full transition cursor-pointer"
                    title="Delete permanently"
                  >
                    <Trash2Icon className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirmación para vaciar la papelera o borrar un medio (dummy o API según USE_DUMMY_DATA) */}
      {confirmAction && (
        <ConfirmPopup
          onClose={() => !confirmLoading && setConfirmAction(null)}
          onConfirm={handleConfirm}
          loading={confirmLoading}
          title={
            confirmAction.type === "empty"
              ? "Clear Trash?"
              : "Delete Permanently?"
          }
          description={
            confirmAction.type === "empty" ? (
              <>
                Are you sure you want to permanently delete all{" "}
                <strong>{photos.length}</strong> items in trash? This action
                cannot be undone.
              </>
            ) : (
              <>
                Are you sure you want to permanently delete{" "}
                <strong>{targetPhoto?.title || "this item"}</strong>? This action
                cannot be undone.
              </>
            )
          }
          confirmText={confirmAction.type === "empty" ? "Clear Trash" : "Delete"}
          closeText="Cancel"
        />
      )}
    </div>
  );
};

export default TrashPage;
