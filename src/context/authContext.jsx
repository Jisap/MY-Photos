// Contexto de autenticación de la aplicación: mantiene la sesión del usuario
// (token JWT + perfil), la sincroniza con localStorage o sessionStorage (según
// `rememberMe`) y la expone a toda la app.
// Se apoya en la instancia de axios `config/api.js` y en los endpoints /api/auth/*.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  saveStoredAuth,
  updateStoredUser,
} from "../config/api";

const AuthContext = createContext(undefined)

/* -------- Auth Provider -------- */
/**
 * Proveedor de autenticación montado en `main.jsx` por encima de `<App />`.
 * Mantiene el estado de sesión (`token`, `user`, `loading`) sincronizado con
 * localStorage (rememberMe=true) o sessionStorage (rememberMe=false) y expone
 * `login`, `register` y `logout` a través del contexto.
 * Flujo: restaurar sesión del storage activo -> verificar el token con
 * GET /api/auth/me -> actualizar el perfil en el mismo storage -> desactivar `loading`.
 * La instancia `api` añade el JWT en la cabecera Authorization; las rutas del
 * backend se invocan con el prefijo /api (VITE_BASE_URL es solo el origen).
 * Errores: si el token es inválido/expirado (401/403) se cierra la sesión local;
 * `login`/`register` propagan el error al componente que los llama (AuthPage).
 */
export const AuthProvider = ({ children }) => {

  // --- 1. Restauración de la sesión desde el storage donde esté guardada ---
  // El token se guarda como texto y el perfil `user` como JSON serializado.
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(() => getStoredUser());

  // `loading` bloquea las rutas protegidas hasta comprobar si la sesión es válida.
  const [loading, setLoading] = useState(true);

  // --- 2. Cierre de sesión ---
  // Se define antes del efecto de verificación para poder invocarla si el token falla.
  // Limpia el estado y ambos storages; el cambio de `token` detiene la verificación.
  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    clearStoredAuth()
  }, [])

  // El interceptor de respuesta (api.js) emite "auth:unauthorized" ante un 401
  // en peticiones protegidas: cerramos sesión desde el estado de React.
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logout]);

  // --- 3. Verificación del token al montar / cambiar de token ---
  useEffect(() => {
    const verifyToken = async () => {
      // Sin token no hay sesión que validar: solo se desactiva el estado de carga.
      if (token) {
        try {
          // Valida el JWT y recupera el perfil actual desde la BD (GET /api/auth/me).
          const res = await api.get("/api/auth/me");
          // Sincronizamos el usuario en estado y en el MISMO storage de la sesión.
          if (res.data.user) {
            setUser(res.data.user);
            updateStoredUser(res.data.user);
          }
        } catch (error) {
          // Solo cerramos sesión ante token inválido/expirado (401/403).
          // Un fallo de red u otro error transitorio no debe expulsar al usuario.
          const status = error?.response?.status;
          if (status === 401 || status === 403) {
            logout();
          }
        }
      }
      // Verificación terminada: se permite renderizar la aplicación.
      setLoading(false)
    }

    verifyToken();

  }, [token, logout]);

  // --- 4. Inicio de sesión ---
  // Envía las credenciales a POST /api/auth/login y recibe { token, user }.
  // `rememberMe` decide si la sesión persiste tras cerrar el navegador.
  const login = async (email, password, rememberMe = true) => {
    const res = await api.post("/api/auth/login", { email, password })
    const { token: receivedToken, user: receivedUser } = res.data;
    // Primero persistimos (limpia el otro storage) y luego actualizamos React para
    // que cualquier petición disparada tras el re-render ya tenga token disponible.
    saveStoredAuth({ token: receivedToken, user: receivedUser }, rememberMe);
    setToken(receivedToken);
    setUser(receivedUser);
  }

  // --- 5. Registro de usuario ---
  // Crea la cuenta con POST /api/auth/register e inicia sesión con el JWT devuelto.
  const register = async (name, email, password, rememberMe = true) => {
    const res = await api.post("/api/auth/register", { name, email, password })
    const { token: receivedToken, user: receivedUser } = res.data;
    // Igual que en login: persistimos en el storage elegido y sincronizamos React.
    saveStoredAuth({ token: receivedToken, user: receivedUser }, rememberMe);
    setToken(receivedToken);
    setUser(receivedUser);
  }

  // --- 6. Exposición del contexto ---
  // Valor consumido por useAuth() en AppLayout, AuthPage, Navbar, etc.
  const value = { user, token, loading, login, register, logout }

  // Envolvemos el árbol de la app para que todos los hijos accedan al contexto.
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

/* -------- Use Auth -------- */
/**
 * Devuelve el contexto de autenticación: { user, token, loading, login, register, logout }.
 * Requiere estar dentro de `<AuthProvider>` (montado en `main.jsx`).
 * Errores: lanza una excepción si se usa fuera del proveedor.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  // Guarda de seguridad para detectar un uso incorrecto del hook.
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
