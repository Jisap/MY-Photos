import { useEffect, useState } from "react";
import { DUMMY_MEDIA } from "../assets/assets";
import { useOutletContext } from "react-router-dom";
import { FilmIcon, ImageIcon, Upload } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import PhotoGrid from "../components/photos/PhotoGrid";

const PhotosPage = () => {
  // Contexto expuesto por AppLayout (Outlet): búsqueda y acciones compartidas.
  const { searchQuery, onOpenUpload, openCreateAlbum } = useOutletContext();

  // Estado de datos y de UI de la página.
  const [photos, setPhotos] = useState([]); // lista de fotos/vídeos a mostrar
  const [loading, setLoading] = useState(true); // controla el estado de carga
  const [selectedIds, setSelectedIds] = useState([]); // ids marcados para selección múltiple
  const [filterType, setFilterType] = useState("all"); // filtro activo: "all" | "image" | "video"
  const [activePhoto, setActivePhoto] = useState(null); // elemento abierto en el lightbox

  // Carga simulada (mock): reemplazar por llamada real a la API usando searchQuery/filterType.
  const fetchPhotos = async () => {
    setTimeout(() => {
      setPhotos(DUMMY_MEDIA);
      setLoading(false);
    }, 1000);
  };

  // Recarga la lista cuando cambia la búsqueda o el filtro de tipo.
  useEffect(() => {
    fetchPhotos();
  }, [searchQuery, filterType]);

  // TODO (WIP): se usarán al implementar la selección múltiple, el lightbox y crear álbum desde selección.
  void openCreateAlbum;
  void selectedIds;
  void setSelectedIds;
  void activePhoto;
  void setActivePhoto;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Header Information -------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/60">
        {/* -------- Left -------- */}
        <div>
          <h2>
            Photos & Videos
            {photos.length > 0 && (
              <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                {photos.length}
              </span>
            )}
          </h2>

          <p className="text-xs text-slate-500 mt-0.5">
            All your preserved photos and videos, automatically organized by
            date
          </p>
        </div>

        {/* -------- Right -------- */}
        {/* Filtros por tipo: actualizan filterType, lo que dispara el refetch. */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-full text-xs font-medium text-slate-600">
            <button
              onClick={() => setFilterType("all")}
              className={`px-3 py-1 rounded-full transition cursor-pointer ${filterType === "all"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              All
            </button>

            <button
              onClick={() => setFilterType("image")}
              className={`flex items-center gap-1 px-3 py-1 rounded-full transition cursor-pointer ${filterType === "image"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              <ImageIcon className="size-3" />
              <span>Photos</span>
            </button>

            <button
              onClick={() => setFilterType("video")}
              className={`flex items-center gap-1 px-3 py-1 rounded-full transition cursor-pointer ${filterType === "video"
                ? "bg-white text-slate-900 font-semibold"
                : "hover:text-slate-900"
                }`}
            >
              <FilmIcon className="size-3" />
              <span>Videos</span>
            </button>
          </div>
        </div>
      </div>

      {/* -------- Media Content -------- */}
      {/* Estados de UI: cargando -> vacío (con CTA de subida) -> contenido (pendiente). */}
      {loading ? (
        // Estado de carga
        <div className="flex justify-center items-center py-20">
          <TailSpin
            height={40}
            width={40}
            color="#0891B2"
            ariaLabel="loading"
          />
        </div>
      ) : photos.length === 0 ? (
        // Estado vacío: mensaje distinto si hay búsqueda activa + CTA para subir
        <div className="text-center py-20 px-4 xl:mt-40 bg-white rounded-3xl border border-slate-200/80 max-w-lg mx-auto">
          <h3 className="text-lg font-medium text-slate-800">
            {searchQuery
              ? "No Matching Media"
              : "Your media library is empty"
            }
          </h3>

          <p>
            {searchQuery
              ? `No media found for '${searchQuery}'. Try a different keyword.`
              : "Upload high quality photos and videos from your computer."}
          </p>

          <button
            onClick={onOpenUpload}
            className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
          >
            <Upload className="size-4" />

            <span>Upload Media Now</span>
          </button>
        </div>
      ) : (
        // Contenido principal (pendiente): grilla, lightbox y barra de selección
        <>
          <PhotoGrid />
          {/* photolightbox */}
          {/* bulkselectionbar */}
        </>
      )}
    </div>
  );
};

export default PhotosPage;
