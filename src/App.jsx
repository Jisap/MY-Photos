import React from 'react'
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

        {/* Protected route */}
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