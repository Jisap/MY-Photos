import { CheckCircle2Icon } from "lucide-react";
import { useMemo } from "react";

const PhotoGrid = ({
  photos = [],
  selectedIds,
  onToggleSelect,
  onToggleFavorite,
  onSelectPhoto,
  onRemoveFromAlbum,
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

  // TODO (WIP): se usarán al implementar selección múltiple, favorito y quitar de álbum.
  void selectedIds;
  void onToggleSelect;
  void onToggleFavorite;
  void onRemoveFromAlbum;

  return (
    <div className="space-y-8 pb-16">
      {Object.entries(grouped).map(([dateLabel, groupPhotos]) => {
        const isGroupAllSelected = groupPhotos.label > 0 && groupPhotos.every((p) => selectedIds.includes(p._id))
        return (
          <div className="space-y-3" key={dateLabel}>
            {/* Date Header */}
            <div className="flex items-center gap-2 backdrop-blur-xs py-2 z-20">
              <button>
                <span>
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
            </div>

            {/* Media Grid */}
          </div>
        )
      })}
    </div>
  );
};

export default PhotoGrid;
