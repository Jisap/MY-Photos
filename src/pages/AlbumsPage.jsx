import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { DUMMY_ALBUMS_DATA } from "../assets/assets";
import { FolderHeartIcon, ImageIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { TailSpin } from "react-loader-spinner";
import ConfirmPopup from "../components/ConfirmPopup";
import { USE_DUMMY_DATA } from "../config/media";

/**
 * Página de álbumes.
 *
 * Responsabilidades:
 * - Cargar y mostrar la lista de álbumes del usuario.
 * - Permitir crear un álbum nuevo desde el CTA principal o desde la tarjeta de creación.
 * - Navegar al detalle de un álbum al hacer clic en su tarjeta.
 * - Confirmar y ejecutar el borrado de un álbum.
 *
 * Modos de origen de datos (ver src/config/media.js):
 * - Dummy/local (USE_DUMMY_DATA = true): carga una copia local de DUMMY_ALBUMS_DATA
 *   con latencia simulada. Las mutaciones (borrado) se aplican sobre `localAlbums`,
 *   que actúa como "base de datos" en memoria durante la sesión.
 * - Real (USE_DUMMY_DATA = false): aquí debe ir el fetch/mutación contra la API.
 *   La UI ya está preparada: solo hay que reemplazar el bloque de carga del
 *   `useEffect` y la función `deleteAlbum` manteniendo su contrato.
 */
// "Base de datos" en memoria para el modo dummy.
// - Se clona DUMMY_ALBUMS_DATA para no mutar el array importado (compartido por otros módulos).
// - Vive fuera del componente para que los cambios (p. ej. borrados) persistan al navegar entre rutas.
// - Se reinicia al recargar el navegador por completo (mismo patrón que FavoritesPage).
let localAlbums = DUMMY_ALBUMS_DATA.map((album) => ({
  ...album,
  photos: Array.isArray(album.photos) ? [...album.photos] : [],
}));

const AlbumsPage = () => {
  // Acción compartida desde AppLayout (Outlet) para abrir el flujo/modal de creación de álbum.
  const { openCreateAlbum } = useOutletContext() || {};

  // Estado de datos y de UI de la página.
  const [albums, setAlbums] = useState([]); // lista de álbumes a renderizar
  const [loading, setLoading] = useState(true); // controla el indicador de carga
  const [albumToDelete, setAlbumToDelete] = useState(null); // álbum objetivo para confirmar borrado
  const [deleting, setDeleting] = useState(false); // evita acciones duplicadas mientras se elimina

  // Hook de navegación de React Router para ir al detalle del álbum.
  const navigate = useNavigate();

  // Carga de álbumes según el modo de datos.
  // - Dummy: simula latencia y lee de `localAlbums` (copia en memoria).
  // - Real: punto único para integrar el GET /albums de la API.
  // `cancelled` evita aplicar estado si el componente se desmonta antes de resolver.
  useEffect(() => {
    let cancelled = false;

    const fetchAlbums = async () => {
      setLoading(true);
      try {
        if (USE_DUMMY_DATA) {
          // Simula latencia de red para que el estado de carga sea visible.
          await new Promise((resolve) => setTimeout(resolve, 500));
          // Se clona para que React no comparta referencias con `localAlbums`.
          if (!cancelled) setAlbums(localAlbums.map((a) => ({ ...a, photos: [...(a.photos || [])] })));
          return;
        }

        // Modo real (API): reemplazar por el fetch real.
        // Ejemplo futuro:
        // const res = await api.get('/albums');
        // if (!cancelled) setAlbums(res.data.albums);
        if (!cancelled) setAlbums([]);
      } catch (error) {
        console.error(error);
        if (!cancelled) setAlbums([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAlbums();
    // Limpieza: ignora respuestas tardías si se desmonta/cambia el efecto.
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Acciones ---
  // Abre la confirmación de borrado. Detiene la propagación para no navegar al detalle.
  const handleDeleteAlbum = (e, album) => {
    e.stopPropagation(); // evita disparar el onClick de la tarjeta (navegación)
    setAlbumToDelete(album);
  };

  // Elimina un álbum según el modo de datos.
  // - Dummy: lo quita de `localAlbums` (persiste mientras dure la sesión).
  // - Real: punto único para integrar el DELETE /albums/:id de la API.
  const deleteAlbum = async (id) => {
    if (USE_DUMMY_DATA) {
      // Simula latencia de red para que el estado "deleting" del popup sea visible.
      await new Promise((resolve) => setTimeout(resolve, 400));
      localAlbums = localAlbums.filter((a) => a._id !== id);
      return;
    }

    // Modo real (API): reemplazar por la mutación real.
    // Ejemplo futuro:
    // await api.delete(`/albums/${id}`);
    throw new Error("deleteAlbum API not implemented");
  };

  // Confirma el borrado: ejecuta la mutación y sincroniza el estado local de la UI.
  const handleConfirmDelete = async () => {
    if (!albumToDelete) return;

    setDeleting(true);
    try {
      await deleteAlbum(albumToDelete._id);
      // Quita el álbum eliminado de la grilla sin necesidad de recargar.
      setAlbums((prev) => prev.filter((a) => a._id !== albumToDelete._id));
      // Cierra el popup de confirmación.
      setAlbumToDelete(null);
    } catch (error) {
      console.error(error);
    } finally {
      setDeleting(false);
    }
  };


  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* -------- Header: título, contador y acción de crear álbum -------- */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
        {/* Lado izquierdo: título, icono, contador y descripción */}
        <div>
          <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
            <FolderHeartIcon className="size-6 text-red-600" />
            Albums
            {albums.length > 0 && (
              <span className="text-sm font-medium text-slate-400 bg-slate-100 px-2.5 rounded-full">
                {albums.length}
              </span>
            )}
          </h2>

          <p className="text-xs text-slate-500 mt-0.5">
            Group your photos into beautiful stories
          </p>
        </div>

        {/* Lado derecho: CTA para crear un álbum nuevo */}
        <button
          onClick={() => openCreateAlbum?.()}
          className="flex items-center gap-1.5 px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-medium rounded-full transition cursor-pointer"
        >
          <PlusIcon className="size-4" />
          <span>New Album</span>
        </button>
      </div>

      {/* -------- Contenido: carga / grilla de álbumes -------- */}
      {loading ? (
        // Estado de carga mientras se obtienen los álbumes.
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
          {/* Tarjeta especial: acceso rápido para crear un álbum nuevo */}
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

          {/* Tarjetas de álbumes existentes */}
          {albums.map((album) => {
            // Primera foto del álbum (si existe) para usarla como portada.
            const firstPhoto =
              album.photos && album.photos.length > 0 ? album.photos[0] : null;

            // La foto puede venir como string (url) u objeto; se prioriza thumbnail.
            const coverUrl =
              firstPhoto && typeof firstPhoto === "object"
                ? firstPhoto.thumbnailUrl || firstPhoto.url
                : null;

            // Cantidad de elementos del álbum para mostrar en el pie de la tarjeta.
            const photoCount = album.photos ? album.photos.length : 0;

            return (
              <div
                key={album._id}
                onClick={() => navigate(`/albums/${album._id}`)}
                className="group aspect-4/3 relative rounded-2xl bg-white border border-slate-200/80 hover:border-cyan-300 transition-all duration-200 overflow-hidden cursor-pointer select-none flex flex-col"
              >
                {/* Portada del álbum: imagen o placeholder cuando no hay fotos */}
                <div className="aspect-4/3 w-full bg-slate-100 relative overflow-hidden">
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={album.title}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="size-full flex flex-col items-center justify-center text-slate-300 bg-linear-to-br from-slate-100 to-slate-200/70">
                      <ImageIcon className="size-10 mb-1" />

                      <span className="text-[11px] font-medium text-slate-400">
                        No photos yet
                      </span>
                    </div>
                  )}
                </div>

                {/* Pie de la tarjeta: título, cantidad y acciones */}
                <div className="px-4 pb-3 py-2 flex items-center justify-between">
                  <div className="truncate pr-2">
                    <h4 className="text-slate-800 text-sm truncate group-hover:text-cyan-600 transition font-medium">
                      {album.title}
                    </h4>

                    <p className="text-xs text-slate-400 mt-0.5">
                      {photoCount} {photoCount === 1 ? "item" : "items"}
                    </p>
                  </div>

                  {/* Acciones de la tarjeta (visibles al hacer hover sobre la tarjeta) */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      onClick={(e) => handleDeleteAlbum(e, album)}
                      className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded-lg transition cursor-pointer"
                      title="Delete Album"
                    >
                      <Trash2Icon className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Popup de confirmación: borra el álbum seleccionado (dummy o API según USE_DUMMY_DATA) */}
      {albumToDelete && (
        <ConfirmPopup
          onClose={() => setAlbumToDelete(null)}
          onConfirm={handleConfirmDelete}
          loading={deleting}
          item={albumToDelete.title}
          title="Delete Album?"
          description={
            <>
              Are you sure you want to delete the album{" "}
              <strong>{albumToDelete.title}</strong>? Photos inside won't be
              deleted.
            </>
          }
          confirmText="Delete"
          closeText="Cancel"
        />
      )}
    </div>
  );
};

export default AlbumsPage;
