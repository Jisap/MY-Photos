import React, { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom';
import { DUMMY_ALBUMS_DATA } from '../assets/assets';
import { FolderHeartIcon, PlusIcon } from 'lucide-react';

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
    </div>
  )
}

export default AlbumsPage