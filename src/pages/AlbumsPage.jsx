import React, { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom';
import { DUMMY_ALBUMS_DATA } from '../assets/assets';
import { FolderHeartIcon, PlusIcon } from 'lucide-react';
import { TailSpin } from 'react-loader-spinner';

const AlbumsPage = () => {

  const { openCreateAlbum } = useOutletContext() || {};

  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [albumToDelete, setAlbumToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { navigate } = useNavigate();

  const fetchAlbums = async () => {
    setTimeout(() => {
      setAlbums(DUMMY_ALBUMS_DATA)
      setLoading(false)
    }, 500)
  }

  useEffect(() => {
    fetchAlbums()
  }, [])

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        <div>
          <h2 className='text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2'>
            <FolderHeartIcon className='size-6 text-red-600' />
            Albums
            {albums.length > 0 && <span className='text-sm font-medium text-slate-400 bg-slate-100 px-2.5 rounded-full'>{albums.length}</span>}
          </h2>

          <p className='text-xs text-slate-500 mt-0.5'>
            Group your phots into beautiful stories
          </p>
        </div>

        <button
          onClick={() => openCreateAlbum?.()}
          className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
        >
          <PlusIcon className="size-4" />
          <span>New Album</span>
        </button>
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
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {/* -------- Create New Album -------- */}
          <div
            onClick={() => openCreateAlbum?.()}
            className="aspect-4/3 rounded-2xl border border-slate-300 hover:border-cyan-300 bg-white/70 p-4 flex flex-col items-center justify-center cursor-pointer transition-all"
          >
            <div className="size-12 rounded-2xl bg-cyan-50 text-cyan-600 flex items-center justify-center mb-4">
              <PlusIcon className="size-6" />
            </div>

            <span className="text-sm text-slate-700 group-hover:text-cyan-600">
              New Album
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export default AlbumsPage