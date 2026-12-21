import { FolderPlusIcon, XIcon } from 'lucide-react';
import React, { useState } from 'react'

const CreateAlbumModal = ({
  isOpen,
  onClose,
  onAlbumCreated,
  initialPhotoIds = [],
}) => {

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
  }

  const handleClose = () => {
    setTitle("")
    setDescription("")
    setLoading(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center">
            <FolderPlusIcon className="size-5 text-cyan-600 mx-3" />

            <h3 className="font-medium text-slate-700 text-base">New Album</h3>
          </div>

          <button className="p-1.5 cursor-pointer" onClick={handleClose}>
            <XIcon className="size-5 text-slate-400 hover:text-slate-600" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default CreateAlbumModal