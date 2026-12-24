import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom';
import { DUMMY_MEDIA } from '../assets/assets';
import { TailSpin } from 'react-loader-spinner';
import PhotoGrid from '../components/photos/PhotoGrid';
import PhotoLightbox from '../components/photos/PhotoLightbox';

// Copia local mutable de DUMMY_MEDIA para simular las mutations mientras no haya API.
// Se mantiene fuera del componente para que los cambios (favorito/papelera) sobrevivan
// a los refetches por searchQuery y a la navegación entre rutas.
// Los 4 elementos del slice(5, 9) original son los favoritos iniciales.
const localMedia = DUMMY_MEDIA.map((media, index) => ({
  ...media,
  isFavorite: index >= 5 && index < 9,
  isTrash: false,
  trashedAt: null,
}));

const FavoritesPage = () => {

  const { searchQuery } = useOutletContext();

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activePhoto, setActivePhoto] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const timer = setTimeout(() => {
      if (cancelled) return;

      const query = searchQuery.trim().toLowerCase();
      const favorites = localMedia.filter(
        (p) =>
          p.isFavorite &&
          !p.isTrash &&
          (!query ||
            p.title.toLowerCase().includes(query) ||
            p.objects?.some((obj) => obj.toLowerCase().includes(query))),
      );

      setPhotos(favorites.map((p) => ({ ...p })));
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

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Quita un medio de la vista (grilla, selección y lightbox) tras una mutation local.
  const removeFromView = (id) => {
    setPhotos((prev) => prev.filter((p) => p._id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    setActivePhoto(null);
  };

  // Simula toggleFavorite contra los datos locales: al quitar la estrella,
  // el medio deja de ser favorito y sale de esta página.
  const updateFavorite = async (id) => {
    const media = localMedia.find((p) => p._id === id);
    if (!media) return;

    media.isFavorite = !media.isFavorite;

    if (!media.isFavorite) {
      removeFromView(id);
    }
  };

  // Simula updateMediaTrash contra los datos locales: marca el medio como
  // eliminado y lo quita de la vista.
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
