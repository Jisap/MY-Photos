import { CheckCircle2Icon } from "lucide-react";
import { useMemo } from "react";
import PhotoCard from "./PhotoCard";

/**
 * Grilla de fotos/vídeos agrupada por día.
 *
 * Props:
 * - photos: array de medios a mostrar.
 * - selectedIds: ids actualmente seleccionados (estado controlado por el padre).
 * - onToggleSelect(id): alterna la selección de un medio.
 * - onToggleFavorite(id): alterna favorito de un medio.
 * - onSelectPhoto(photo): abre un medio (p. ej. en lightbox).
 * - onRemoveFromAlbum(id): opcional; quita el medio del álbum actual.
 * - onTrashPhoto(id): opcional; envía el medio a la papelera.
 */
const PhotoGrid = ({
  photos = [],
  selectedIds = [],
  onToggleSelect,
  onToggleFavorite,
  onSelectPhoto,
  onRemoveFromAlbum,
  onTrashPhoto,
}) => {
  /*
    grouped: agrupa `photos` por día para renderizar secciones separadas por fecha.

    - `groups` es un objeto índice { [label]: photo[] } que mantiene el orden de
      inserción (el mismo orden en que vienen las fotos en `photos`).
    - `today` / `yesterday` se calculan con toDateString() para comparar solo el
      día (sin hora), usando la fecha local.
    - Para cada foto:
      1. Se obtiene su fecha (`createdAt`) y su clave de día (`dateStr`).
      2. Se genera una etiqueta legible por defecto (ej. "Mon, Oct 13, 2026").
      3. Si coincide con hoy/ayer, la etiqueta se reemplaza por "Today"/"Yesterday".
      4. Se crea el array del grupo si no existe y se añade la foto.
    - Devuelve `groups`, que luego se recorre con Object.entries(grouped) en el JSX.
    - useMemo evita recalcular el agrupado en cada render; solo se rehace cuando
      cambia la referencia de `photos`.
  */
  const grouped = useMemo(() => {
    const groups = {}; // acumulador: etiqueta de fecha -> lista de fotos de ese día
    // Guardia: si `photos` llega undefined/null, se usa un array vacío para evitar errores.
    const list = Array.isArray(photos) ? photos : [];

    // Claves de comparación para detectar "hoy" y "ayer" (solo fecha, sin hora).
    const today = new Date().toDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toDateString();

    list.forEach((photo) => {
      const dateObj = new Date(photo.createdAt); // fecha real de la foto
      const dateStr = dateObj.toDateString(); // clave del día para comparar

      // Etiqueta por defecto: fecha legible (se sobreescribe si es hoy/ayer).
      let label = dateObj.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      if (dateStr === today) {
        label = "Today";
      } else if (dateStr === yesterday) {
        label = "Yesterday";
      }

      // Crea el grupo si es la primera foto de ese día y la agrega al final.
      if (!groups[label]) {
        groups[label] = [];
      }

      groups[label].push(photo);
    });

    return groups; // { "Today": [...], "Yesterday": [...], "Mon, Oct 13, 2026": [...] }
  }, [photos]);

  /*
    selectGroup: selecciona o deselecciona todas las fotos de un grupo (un día).
    - Calcula si el grupo está completo (`allSelected`: todos sus ids están en selectedIds).
    - Si está completo -> desmarca cada foto del grupo (toggle sobre las seleccionadas).
    - Si no -> marca solo las que faltan (evita togglear las ya seleccionadas).
    El estado real de selección vive en el padre; aquí solo se emite onToggleSelect(id).
  */
  const selectGroup = (groupPhotos) => {
    const allSelected = groupPhotos.every((p) => selectedIds.includes(p._id));

    groupPhotos.forEach((p) => {
      if (allSelected && selectedIds.includes(p._id)) {
        onToggleSelect(p._id);
      } else if (!allSelected && !selectedIds.includes(p._id)) {
        onToggleSelect(p._id);
      }
    });
  };

  return (
    <div className="space-y-8 pb-16">
      {Object.entries(grouped).map(([dateLabel, groupPhotos]) => {
        // Indica si todas las fotos de este grupo están seleccionadas (controla el estilo del header).
        const isGroupAllSelected =
          groupPhotos.length > 0 &&
          groupPhotos.every((p) => selectedIds.includes(p._id));

        return (
          <div className="space-y-3" key={dateLabel}>
            {/* Cabecera del grupo: etiqueta del día + acción para seleccionar/deseleccionar todo */}
            <div className="flex items-center gap-2 backdrop-blur-xs py-2 z-20">
              <button
                onClick={() => selectGroup(groupPhotos)}
                className={`
                  group/btn flex items-center gap-2 text-sm font-medium tracking-tight transition cursor-pointer 
                    ${isGroupAllSelected
                    ? "text-cyan-600"
                    : "text-slate-800 hover:text-cyan-600"
                  }`}
                title="Select all in this day"
              >
                {/* Indicador visual (check) que refleja si el grupo completo está seleccionado */}
                <span className="size-5 rounded-full border border-slate-300 group-hover/btn:border-cyan-500 flex items-center justify-center text-xs">
                  <CheckCircle2Icon
                    className={`size-4 transition 
                      ${isGroupAllSelected
                        ? "text-cyan-600 fill-cyan-100"
                        : "text-transparent group-hover/btn:text-slate-300"
                      }`}
                  />
                </span>

                <span>{dateLabel}</span>
              </button>

              {/* Cantidad de elementos en el grupo */}
              <span className="text-xs text-slate-400 font-medium">
                ({groupPhotos.length})
              </span>
            </div>

            {/* Grilla de miniaturas del grupo */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {groupPhotos.map((photo) => (
                <PhotoCard
                  key={photo._id}
                  photo={photo}
                  isSelected={selectedIds.includes(photo._id)}
                  onToggleSelect={() => onToggleSelect(photo._id)}     // Alterna la selección de una foto individual
                  onToggleFavorite={() => onToggleFavorite(photo._id)} // Alterna el estado de favorito
                  onClick={() => onSelectPhoto(photo)} // Abre el lightbox con la foto
                  onRemoveFromAlbum={
                    onRemoveFromAlbum
                      ? () => onRemoveFromAlbum(photo._id) // Opcional: permite quitar la foto del álbum
                      : undefined
                  }
                  onTrashPhoto={
                    onTrashPhoto
                      ? () => onTrashPhoto(photo._id) // Opcional: envía la foto a la papelera
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PhotoGrid;
