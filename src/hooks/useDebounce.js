import { useEffect, useState } from "react";

/**
 * Devuelve una versión retardada (debounce) de `value`.
 *
 * El valor devuelto solo se actualiza cuando `value` deja de cambiar durante
 * `delay` milisegundos. Ideal para inputs de búsqueda controlados: el input se
 * pinta al instante, pero las peticiones al servidor solo se hacen al pausar.
 *
 * @param {*} value - Valor original que cambia con cada pulsación.
 * @param {number} [delay=350] - Milisegundos de espera antes de propagar.
 * @returns {*} Valor debounced (inicialmente igual a `value`).
 */
export const useDebounce = (value, delay = 350) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Si `value` cambia antes de `delay`, cancela el temporizador anterior.
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
};
