import { Toaster } from 'react-hot-toast'
import AuthPage from './pages/AuthPage'
import AppLayout from './components/layout/AppLayout'
import PhotosPage from './pages/PhotosPage'
import FavoritesPage from './pages/FavoritesPage'
import AlbumsPage from './pages/AlbumsPage'
import AlbumDetailPage from './pages/AlbumDetailPage'
import TrashPage from './pages/TrashPage'
import { Route, Routes, Navigate } from 'react-router-dom'

const App = () => {
  return (
    <>
      {/* Estilos globales para toasts estándar (`toast.success`/`toast.error`).
          Los toasts personalizados con `toast.custom` (p. ej. TrashUndoToast) definen
          su propia caja interna y anulan fondo/sombra/padding del contenedor externo. */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            color: "#000000",
            fontFamily: '"Inria Serif", serif',
          },
        }}
      />

      <Routes>
        <Route path="/login" element={<AuthPage />} />

        {/* Rutas protegidas: AppLayout espera `loading` de auth y redirige a /login si no hay token */}
        <Route element={<AppLayout />} >
          <Route path="/" element={<PhotosPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/albums" element={<AlbumsPage />} />
          <Route path="/albums/:id" element={<AlbumDetailPage />} />
          <Route path="/trash" element={<TrashPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

    </>
  )
}

export default App