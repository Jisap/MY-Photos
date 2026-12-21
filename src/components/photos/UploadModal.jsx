import { X } from 'lucide-react';
import React, { useRef, useState } from 'react'
import toast from 'react-hot-toast';

const UploadModal = ({ isOpen, onClose, onUploadSuccess }) => {

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);

  if (!isOpen) {
    return null;
  }

  /* handleFiles: se llama desde el input de archivos (y desde el drag & drop)
     con la lista FileList seleccionada. Prepara los archivos y sus miniaturas:

     1. Si no hay archivos, no hace nada.
     2. Array.from(files) convierte la FileList en array y filtra solo imágenes
        o vídeos (según el MIME type), descartando cualquier otro formato.
     3. Si ninguno es válido, avisa con un toast y corta la ejecución.
     4. Añade los válidos a los ya seleccionados (acumula, no reemplaza).
     5. Crea una preview por archivo: URL.createObjectURL genera una URL local
        temporal al contenido del archivo, se marca si es vídeo y se guarda
        su nombre. Esa URL se libera después en handleClose con revokeObjectURL.
     6. Append de las nuevas previews sin perder las anteriores.

  */
  const handleFiles = (files) => {
    if (!files) {
      return;
    }

    // 2. Filtramos por tipo MIME: solo image/* y video/*
    const validFiles = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/"),
    );

    // 3. Ningún archivo válido → aviso y salida
    if (validFiles.length === 0) {
      toast.error("Please select valid image or video files.");
      return;
    }

    // 4. Conservamos los archivos ya elegidos y añadimos los nuevos
    const newSelected = [...selectedFiles, ...validFiles];
    setSelectedFiles(newSelected);

    // 5. Construimos las miniaturas con URLs locales temporales
    const newPreviews = validFiles.map((file) => ({
      url: URL.createObjectURL(file),
      isVideo: file.type.startsWith("video/"),
      name: file.name,
    }));

    // 6. Añadimos las previews a las existentes
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  /* removeFile: quita el archivo situado en 'index' tanto de la lista de
     archivos como de la de miniaturas. Como handleFiles añade siempre los
     archivos y sus previews en el mismo orden, ambos arrays comparten índices.

     1. Libera la URL temporal de esa preview con revokeObjectURL para no
        dejar memoria colgada (el navegador mantiene el blob vivo mientras
        exista la URL).
     2. filter descarta solo esa posición en selectedFiles (archivo real).
     3. Lo mismo en previews para que ambas listas sigan sincronizadas y
        los índices de la cuadrícula sigan coincidiendo. */
  const removeFile = (index) => {
    if (previews[index]) {
      URL.revokeObjectURL(previews[index].url);
    }

    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      return;
    }

    setUploading(true);

    const formData = new FormData();

    selectedFiles.forEach((file) => {
      formData.append("media", file);
    });

    try {
      const res = await uploadMedia(formData);

      onUploadSuccess(res.media);
      handleClose();
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url));  // Libera memoria de las previsualizaciones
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

        {/* -------- Content -------- */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* -------- Drag and Drop Box -------- */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border rounded-xl p-8 py-16 flex flex-col items-center justify-center text-center cursor-pointer border-dashed transition-all ${isDragging
              ? "border-cyan-500 bg-cyan-50/60"
              : "border-slate-200 hover:border-cyan-400 hover:bg-slate-50/60"
              }`}
          >
            <h3 className="font-medium text-slate-800 text-sm capitalize">
              Drag & Drop <span>photos & videos</span> here or browse
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              Supports PNG, JPG, WEBP, GIF, MP4, MOV, WEBM (up to 100MB each)
            </p>

            <input
              type="file"
              className="hidden"
              ref={fileInputRef}
              multiple
              accept="image/*, video/*"
              onChange={(e) => handleFiles(e.target.files)} />
          </div>

          {/* -------- Preview Grid -------- */}
        </div>

        {/* -------- Footer -------- */}
      </div>
    </div>
  )
}

export default UploadModal