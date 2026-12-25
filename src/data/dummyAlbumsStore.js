import { DUMMY_ALBUMS_DATA } from "../assets/assets";

// Clona álbumes (y sus fotos) para evitar mutar los datos importados compartidos.
const cloneAlbums = (albums) =>
  albums.map((album) => ({
    ...album,
    photos: Array.isArray(album.photos) ? album.photos.map((photo) => ({ ...photo })) : [],
  }));

// "Base de datos" en memoria para el modo dummy (compartida por páginas de álbumes).
// - Se clona DUMMY_ALBUMS_DATA para no mutar el array importado (compartido por otros módulos).
// - Vive fuera de los componentes para que los cambios persistan al navegar entre rutas.
// - Se reinicia al recargar el navegador por completo.
export const dummyAlbumsStore = {
  albums: cloneAlbums(DUMMY_ALBUMS_DATA),
};

export { cloneAlbums };
