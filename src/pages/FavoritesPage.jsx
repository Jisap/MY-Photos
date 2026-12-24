import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom';
import { DUMMY_MEDIA } from '../assets/assets';
import { TailSpin } from 'react-loader-spinner';
import PhotoGrid from '../components/photos/PhotoGrid';
import PhotoLightbox from '../components/photos/PhotoLightbox';

/**
 * Página de favoritos (modo dummy/local).
 *
 * Las mutations que conectan con la API (`toggleFavorite` y `updateMediaTrash`)
 * todavía no están disponibles, así que esta página simula su efecto sobre una
 * copia local de DUMMY_MEDIA. Cuando la API esté lista, basta con reemplazar el
 * cuerpo de `updateFavorite` y `handleTrash` por las llamadas reales manteniendo
 * la misma firma asíncrona `(id) => Promise<void>` que consumen PhotoGrid y
 * PhotoLightbox.
 */
// `localMedia` actúa como "base de datos" en memoria durante la sesión:
// - Se clona DUMMY_MEDIA (en vez de mutarlo) para no afectar a otras páginas que
//   importan el mismo array (PhotosPage, DUMMY_ALBUM_DETAIL, etc.).
// - Vive fuera del componente para que los cambios de isFavorite / isTrash no se
//   pierdan al recargar por searchQuery o al navegar entre rutas. Al recargar el
//   navegador por completo, el estado vuelve a su valor inicial.
// - DUMMY_MEDIA tiene todos los isFavorite en false; se marcan como favoritos
//   iniciales los mismos 4 elementos del slice(5, 9) que mostraba la página.
const localMedia = DUMMY_MEDIA.map((media, index) => ({
  ...media,
  isFavorite: index >= 5 && index < 9,
  isTrash: false,
  trashedAt: null,
}));

const FavoritesPage = () => {

  // searchQuery lo controla la Navbar y se comparte vía Outlet context (AppLayout).
  const { searchQuery } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // favoritos visibles en la grilla
  const [loading, setLoading] = useState(true); // simula latencia de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [activePhoto, setActivePhoto] = useState(null); // medio abierto en el lightbox

  // Recarga los favoritos al montar y cada vez que cambia la búsqueda.
  // `cancelled` + clearTimeout evitan aplicar una respuesta tardía si el usuario
  // escribe rápido o sale de la página antes de los 500 ms simulados.
  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (cancelled) return;

      const query = searchQuery.trim().toLowerCase();
      // Solo se muestran medios marcados como favorito y no enviados a la papelera.
      // La búsqueda local filtra por título y por etiquetas de objetos (objects).
      const favorites = localMedia.filter(
        (p) =>
          p.isFavorite &&
          !p.isTrash &&
          (!query ||
            p.title.toLowerCase().includes(query) ||
            p.objects?.some((obj) => obj.toLowerCase().includes(query))),
      );

      // Se clona cada objeto para que el estado de React no comparta referencias
      // directas con `localMedia`, la fuente de verdad de las mutations.
      setPhotos(favorites.map((p) => ({ ...p })));
      // Limpia selecciones de medios que ya no aparecen en la lista.
      setSelectedIds((prev) =>
        prev.filter((id) => favorites.some((p) => p._id === id)),
      );
      setLoading(false);
    }, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery])

  // Alterna la selección múltiple de una foto por id.
  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Sincroniza la UI tras quitar un medio: lo elimina de la grilla y de la
  // selección, y cierra siempre el lightbox. Se cierra sin comparar `activePhoto._id`
  // porque PhotoLightbox navega internamente (prev/next) sin avisar al padre, por
  // lo que `activePhoto` puede quedar desincronizado del medio realmente visible.
  const removeFromView = (id) => {
    setPhotos((prev) => prev.filter((p) => p._id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    setActivePhoto(null);
  };

  // Equivale a la futura mutation `toggleFavorite(id)` sobre datos locales.
  // En esta página todos los medios son favoritos: al alternar isFavorite a false
  // el medio deja de pertenecer a Favorites y se retira de la vista. Si por algún
  // caso volviera a true, permanece en la lista sin cambios visuales adicionales.
  const updateFavorite = async (id) => {
    const media = localMedia.find((p) => p._id === id);
    if (!media) return;

    media.isFavorite = !media.isFavorite;

    if (!media.isFavorite) {
      removeFromView(id);
    }
  };

  // Equivale a la futura mutation `updateMediaTrash(id)` sobre datos locales.
  // Marca isTrash/trashedAt como haría el backend y quita isFavorite para que el
  // medio no reaparezca en Favorites si se recarga la vista; luego limpia la UI.
  const handleTrash = async (id) => {
    const media = localMedia.find((p) => p._id === id);
    if (!media) return;

    media.isTrash = true;
    media.trashedAt = new Date().toISOString();
    media.isFavorite = false;

    removeFromView(id);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
          Favorites
          {photos.length > 0 && (
            <span className="text-sm font-medium text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {photos.length}
            </span>
          )}
        </h2>

        <p className="text-xs text-slate-500 mt-0.5">
          Your starred photos and videos for quick access
        </p>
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
          <h3 className="text-lg font-medium text-slate-800">
            No favorites yet
          </h3>

          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            Click the star icon on any photo or video in your collection to add
            it to your favorites.
          </p>
        </div>
      ) : (
        <>
          <PhotoGrid
            photos={photos}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onSelectPhoto={(photo) => setActivePhoto(photo)}
            onToggleFavorite={updateFavorite}
          />

          {/* La key remonta el lightbox al abrir/cerrar o cambiar de foto, igual que
              en PhotosPage: PhotoLightbox calcula su currentIndex solo al montar,
              así que sin este remount se quedaría en -1 y nunca se mostraría. */}
          <PhotoLightbox
            key={activePhoto?._id ?? "lightbox-closed"}
            photos={photos}
            currentPhoto={activePhoto}
            onClose={() => setActivePhoto(null)}
            onToggleFavorite={updateFavorite}
            onTrashPhoto={handleTrash}
          />
        </>
      )}
    </div>

  )
}

export default FavoritesPage
