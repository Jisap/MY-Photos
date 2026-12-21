import { X } from 'lucide-react';
import React, { useRef, useState } from 'react'

const UploadModal = ({ isOpen, onClose, onUploadSuccess }) => {

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) {
    return null;
  }

  const handleClose = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setSelectedFiles([]);
    setPreviews([]);
    setUploading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs transition-opacity duration-150">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* -------- Header -------- */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-medium text-slate-800">
              Upload to My Library
            </h2>

            <p className="text-xs text-slate-500">
              Upload and organize your photos & videos
            </p>
          </div>

          <button
            onClick={handleClose}
            disabled={uploading}
            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default UploadModal