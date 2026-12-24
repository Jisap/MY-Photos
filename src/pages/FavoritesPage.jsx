import React, { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom';
import { DUMMY_MEDIA } from '../assets/assets';
import { TailSpin } from 'react-loader-spinner';
import PhotoGrid from '../components/photos/PhotoGrid';
import PhotoLightbox from '../components/photos/PhotoLightbox';

const FavoritesPage = () => {

  const { searchQuery } = useOutletContext();

  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activePhoto, setActivePhoto] = useState(null);

  const fetchFavorites = async () => {
    setTimeout(() => {
      setPhotos(DUMMY_MEDIA.slice(5, 9))
      setLoading(false)
    }, 500)
  }

  useEffect(() => {
    fetchFavorites()
  }, [searchQuery])

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const updateFavorite = async (id) => {
    try {
      await toggleFavorite(id);

      setPhotos((prev) => prev.filter((p) => p._id !== id));

      if (activePhoto && activePhoto._id === id) {
        setActivePhoto(null);
      }
    } catch {
      //
    }
  };

  const handleTrash = async (id) => {
    try {
      await updateMediaTrash(id);

      setPhotos((prev) => prev.filter((p) => p._id !== id));

      if (activePhoto && activePhoto._id === id) {
        setActivePhoto(null);
      }
    } catch {
      //
    }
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