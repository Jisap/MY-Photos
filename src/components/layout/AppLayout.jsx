import { useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar';
import CreateAlbumModal from '../albums/createAlbumModal';
import AddToAlbumModal from '../albums/AddToAlbumModal';
import UploadModal from '../photos/UploadModal';
import { useAuth } from '../../context/authContext';
import { TailSpin } from 'react-loader-spinner';


/**
 * Layout principal protegido de la aplicación.
 *
 * - Espera a la verificación inicial de sesión (`loading`) y redirige a `/login` si no hay `token`.
 * - Monta Navbar, Sidebar, el `<Outlet>` de las rutas hijas y los modales globales
 *   (subida, crear álbum y selector "Add to Album").
 * - Comparte con las rutas hijas vía Outlet context:
 *   `{ searchQuery, clearSearch, onOpenUpload, openCreateAlbum, openAddToAlbum }`.
 */
const AppLayout = () => {

  const { token, loading } = useAuth();

  // Búsqueda compartida: la controla Navbar (input solo visible en `/` y `/favorites`)
  // y se expone a las rutas hijas vía Outlet context junto a `clearSearch`. El input es
  // instantáneo; cada página consumidora aplica su propio debounce (350 ms).
  const [searchQuery, setSearchQuery] = useState("");
  // Controla la visibilidad del modal de subida.
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  // Estado del modal de creación de álbum. `photoIds` permite abrirlo con fotos preseleccionadas.
  const [createAlbumState, setCreateAlbumState] = useState({
    isOpen: false,
    photoIds: [],
  });

  // Estado del modal selector "Add to Album" (elegir álbum existente o crear uno nuevo).
  const [addToAlbumState, setAddToAlbumState] = useState({
    isOpen: false,
    photoIds: [],
  });

  const navigate = useNavigate();
  const location = useLocation()

  // Estado de apertura del sidebar en móvil (se cierra automáticamente al cambiar de ruta).
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);

  // Ajuste de estado durante el render cuando cambia la ruta (evita efectos en cascada).
  if (prevPathname !== location.pathname) {
    setPrevPathname(location.pathname);
    setIsMobileSidebarOpen(false);
  }

  // Abre el modal de álbum; acepta un id suelto o un array de ids y los normaliza
  // siempre a un array de strings (contrato de POST /api/albums -> photoIds).
  const openCreateAlbum = (photoIds = []) => {
    const list = Array.isArray(photoIds) ? photoIds : [photoIds];
    const normalizedIds = [...new Set(list.filter(Boolean).map(String))];
    setCreateAlbumState({ isOpen: true, photoIds: normalizedIds });
  };

  // Al crear el álbum: cierra el modal y navega al detalle del álbum nuevo.
  const handleAlbumCreated = (album) => {
    setCreateAlbumState({ isOpen: false, photoIds: [] });
    if (album?._id) {
      navigate(`/albums/${album._id}`);
    }
  };

  // Abre el selector de álbum existente con normalización idéntica a openCreateAlbum.
  const openAddToAlbum = (photoIds = []) => {
    const list = Array.isArray(photoIds) ? photoIds : [photoIds];
    const normalizedIds = [...new Set(list.filter(Boolean).map(String))];
    if (normalizedIds.length === 0) return;
    setAddToAlbumState({ isOpen: true, photoIds: normalizedIds });
  };

  const handleCloseAddToAlbum = () => {
    setAddToAlbumState({ isOpen: false, photoIds: [] });
  };

  // Desde el selector: cierra "Add to Album" y abre "New Album" con las fotos preseleccionadas.
  const handleSelectCreateNewFromAdd = (photoIds) => {
    handleCloseAddToAlbum();
    openCreateAlbum(photoIds);
  };

  // Tras una subida exitosa emite el evento global "media-uploaded": Sidebar refresca sus
  // contadores y las vistas montadas suscritas (p. ej. PhotosPage) recargan en silencio.
  // Nota: este mismo nombre de evento también se emite tras papelera/restauraciones.
  const handleUploadSuccess = () => {
    window.dispatchEvent(new CustomEvent("media-uploaded"));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <TailSpin height={40} width={40} color="#0891B2" ariaLabel="loading" />
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/login" replace />
  }


  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onUploadClick={() => setIsUploadOpen(true)}
        onToggleSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />

      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        <Sidebar
          onCreateAlbumClick={() => openCreateAlbum()}
          onUploadClick={() => setIsUploadOpen(true)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 md:p-8 bg-slate-50/50">
          {/* Contexto del Outlet: { searchQuery, clearSearch, onOpenUpload, openCreateAlbum,
              openAddToAlbum }. Lo consumen las rutas hijas con useOutletContext(). */}
          <Outlet
            context={{
              searchQuery,
              clearSearch: () => setSearchQuery(""),
              onOpenUpload: () => setIsUploadOpen(true),
              openCreateAlbum,
              openAddToAlbum,
            }}
          />
        </main>
      </div>

      {/* Modales a nivel de layout para poder abrirlos desde Navbar, Sidebar o rutas hijas. */}
      <AddToAlbumModal
        isOpen={addToAlbumState.isOpen}
        photoIds={addToAlbumState.photoIds}
        onClose={handleCloseAddToAlbum}
        onSelectCreateNew={handleSelectCreateNewFromAdd}
      />

      <CreateAlbumModal
        isOpen={createAlbumState.isOpen}
        onClose={() => setCreateAlbumState({ isOpen: false, photoIds: [] })}
        onAlbumCreated={handleAlbumCreated}
        initialPhotoIds={createAlbumState.photoIds}
      />

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploadSuccess={handleUploadSuccess}
      />
    </div>
  )
}

export default AppLayout