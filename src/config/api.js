import axios from "axios";

/* -------- Axios Instance -------- */
const api = axios.create({
  baseURL: import.meta.env.VITE_BASE_URL,
});

/* -------- Request Interceptor -------- */
// Adjunta el JWT almacenado para que el backend pueda identificar al usuario.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/* -------- Response Interceptor -------- */
// Centraliza la expiración/invalidación de sesión: ante un 401 en cualquier
// petición protegida, notifica al AuthProvider para que cierre la sesión desde
// el estado de React (evita desincronizar estado limpiando localStorage a mano).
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