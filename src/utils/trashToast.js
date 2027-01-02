import { createElement } from "react";
import toast from "react-hot-toast";
import TrashUndoToast from "../components/TrashUndoToast";

/**
 * Muestra un toast personalizado con botón "Undo" al mover medios a la papelera.
 *
 * Centraliza la configuración de `toast.custom` para que PhotosPage, FavoritesPage
 * y AlbumDetailPage compartan el mismo diseño, duración y comportamiento.
 *
 * @param {Object} options
 * @param {string} options.message - Mensaje principal (p. ej. "Moved to trash.").
 * @param {() => Promise<boolean>} options.onUndo - Callback que restaura los medios
 *   mediante `updateMediaTrash(id, true)` y actualiza el estado local de la página.
 *   Devuelve `true` para cerrar el toast (restauración completa o parcial: en las páginas,
 *   si solo fallan algunos en lote, se reinsertan los restaurados, se muestra un
 *   `toast.error` avisando del fallo parcial y aun así se devuelve `true`). Devuelve `false`
 *   para mantener el toast abierto y reactivar el botón para reintentar (cuando no se
 *   restauró ninguno, tras mostrar su propio `toast.error`).
 * @param {number} [options.duration=6000] - Tiempo visible del toast en ms.
 */
export const showTrashUndoToast = ({ message, onUndo, duration = 6000 }) => {
  toast.custom(
    (t) =>
      createElement(TrashUndoToast, {
        toastId: t.id,
        message,
        onUndo,
      }),
    {
      duration,
      style: { fontFamily: "inherit", padding: 0, background: "transparent", boxShadow: "none" },
    },
  );
};
