import { useState } from "react";
import { Trash2Icon, XIcon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import toast from "react-hot-toast";

/**
 * Contenido visual del toast de papelera con botón "Undo".
 *
 * Componente puramente presentacional: la lógica de restauración se inyecta en
 * `onUndo` desde la página (que conoce dónde y en qué posición reinsertar el medio).
 *
 * Props:
 * - toastId: id del toast (`t.id` de react-hot-toast) para poder cerrarlo al deshacer.
 * - message: texto principal (p. ej. "Moved to trash.").
 * - onUndo: función async que restaura los medios y devuelve `true` para cerrar el toast
 *   (éxito total o parcial en lote; el callback muestra `toast.error` si hubo fallos
 *   parciales). Si devuelve `false` (ninguno restaurado), el toast permanece abierto y
 *   reactiva el botón para reintentar.
 */
const TrashUndoToast = ({ toastId, message, onUndo }) => {
  const [undoing, setUndoing] = useState(false);

  const handleUndo = async () => {
    if (undoing) return;
    setUndoing(true);
    try {
      const ok = await onUndo();
      if (ok) {
        toast.dismiss(toastId);
        return;
      }
    } catch {
      // `onUndo` ya gestiona y notifica sus errores esperados; por si lanza algo
      // inesperado, dejamos de mostrar el spinner y permitimos reintentar.
    }
    setUndoing(false);
  };

  return (
    <div className="pointer-events-auto flex items-center gap-3 bg-white border border-slate-200 shadow-lg rounded-xl px-4 py-3 min-w-[280px] max-w-md font-sans">
      <Trash2Icon className="size-4 text-slate-500 shrink-0" />
      <span className="text-sm text-slate-800 flex-1">{message}</span>

      <button
        type="button"
        onClick={handleUndo}
        disabled={undoing}
        className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
      >
        {undoing && <TailSpin height={12} width={12} color="#0E7490" ariaLabel="undoing" />}
        <span>{undoing ? "Undoing..." : "Undo"}</span>
      </button>

      <button
        type="button"
        onClick={() => toast.dismiss(toastId)}
        className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer shrink-0"
        title="Dismiss"
      >
        <XIcon className="size-3.5" />
      </button>
    </div>
  );
};

export default TrashUndoToast;
