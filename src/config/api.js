import axios from "axios";

/* -------- Session Storage Helpers (localStorage vs sessionStorage) -------- */
// rememberMe = true  -> localStorage (persiste al cerrar el navegador).
// rememberMe = false -> sessionStorage (persiste al recargar, se borra al cerrar
//                       la pestaña / sesión del navegador).
const TOKEN_KEY = "token";
const USER_KEY = "user";

// Devuelve el storage donde vive la sesión activa (token), o null si no hay.
const getActiveStorage = () => {
  if (sessionStorage.getItem(TOKEN_KEY)) return sessionStorage;
  if (localStorage.getItem(TOKEN_KEY)) return localStorage;
  return null;
};

export const getStoredToken = () =>
  sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);

// Lee el perfil del mismo storage que contiene el token (JSON parse seguro).
export const getStoredUser = () => {
  const storage = getActiveStorage();
  const raw = storage?.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    storage.removeItem(USER_KEY);
    return null;
  }
};

// Limpia token y perfil de ambos storages (evita restos de sesiones anteriores).
export const clearStoredAuth = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
};

// Guarda la sesión en un único storage según `rememberMe` y limpia el otro.
export const saveStoredAuth = ({ token, user }, rememberMe = true) => {
  clearStoredAuth();
  const storage = rememberMe ? localStorage : sessionStorage;
  if (token) storage.setItem(TOKEN_KEY, token);
  if (user) storage.setItem(USER_KEY, JSON.stringify(user));
};

// Actualiza el perfil únicamente en el storage donde vive la sesión actual.
export const updateStoredUser = (user) => {
  const storage = getActiveStorage();
  if (storage && user) {
    storage.setItem(USER_KEY, JSON.stringify(user));
  }
};

/* -------- Axios Instance -------- */
const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
});

/* -------- Request Interceptor -------- */
// Adjunta el JWT almacenado (en localStorage o sessionStorage) para que el backend
// pueda identificar al usuario.
api.interceptors.request.use((config) => {
  const token = getStoredToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/* -------- Response Interceptor -------- */
// Centraliza la expiración/invalidación de sesión: ante un 401 en cualquier
// petición protegida, notifica al AuthProvider para que cierre la sesión desde
// el estado de React (evita desincronizar estado limpiando el storage a mano).
// Se excluyen /auth/login y /auth/register: un 401 ahí es "credenciales inválidas"
// y debe manejarlo el formulario, no forzar un logout global.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || "";
      const isAuthRequest =
        url.includes("/auth/login") || url.includes("/auth/register");

      if (!isAuthRequest) {
        window.dispatchEvent(new Event("auth:unauthorized"));
      }
    }

    return Promise.reject(error);
  },
);

export default api;
