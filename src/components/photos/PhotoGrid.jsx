import { useMemo } from "react";

const PhotoGrid = ({
  photos,
  selectedIds,
  onToggleSelect,
  onToggleFavorite,
  onSelectPhoto,
  onRemoveFromAlbum,
}) => {
  // Agrupa las fotos por fecha para renderizarlas en secciones.
  // La etiqueta es "Today", "Yesterday" o la fecha formateada; se recalcula solo
  // cuando cambia `photos`.
  const grouped = useMemo(() => {
    const groups = {};
    const today = new Date().toDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toDateString();

    photos.forEach((photo) => {
      const dateObj = new Date(photo.createdAt);
      const dateStr = dateObj.toDateString();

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

      if (!groups[label]) {
        groups[label] = [];
      }

      groups[label].push(photo);
    });

    return groups;
  }, [photos]);

  // TODO (WIP): se usarán al implementar selección múltiple, favorito y quitar de álbum.
  void selectedIds;
  void onToggleSelect;
  void onToggleFavorite;
  void onRemoveFromAlbum;

  return (
    <div className="space-y-8 pb-16">
      {Object.entries(grouped).map(([label, items]) => (
        <section key={label} className="space-y-3">
          {/* Cabecera del grupo (fecha) */}
          <h3 className="text-sm font-medium text-slate-700">{label}</h3>

          {/* Grilla de miniaturas del grupo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {items.map((photo) => (
              <button
                key={photo._id}
                type="button"
                onClick={() => onSelectPhoto?.(photo)}
                className="aspect-square overflow-hidden rounded-xl bg-slate-100"
              >
                <img
                  src={photo.thumbnailUrl || photo.url}
                  alt={photo.title}
                  className="size-full object-cover"
                />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};

export default PhotoGrid;
