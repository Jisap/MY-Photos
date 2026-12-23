import { Image } from "@imagekit/react";
import { isImageKitEnabled, IMAGEKIT_URL_ENDPOINT } from "../../config/media";

/**
 * Componente de imagen que alterna entre ImageKit y <img> nativo.
 *
 * Por qué existe:
 * - Centraliza la decisión "¿renderizo con ImageKit o con <img>?" en un solo lugar,
 *   para no repetir la condición en cada componente (PhotoCard, etc.).
 * - En modo ImageKit usa <Image> de @imagekit/react, que permite optimización y
 *   transformaciones (resize, formato, calidad) a través del endpoint de ImageKit.
 * - En modo dummy/local (o sin endpoint) usa <img> nativo, que funciona con URLs
 *   relativas/absolutas normales (p. ej. las de DUMMY_MEDIA).
 *
 * Props:
 * - src: ruta/URL de la imagen. Con ImageKit suele ser la ruta del asset en el
 *   endpoint (ej. "/foto.jpg"); en modo dummy puede ser una URL local ("/images/...").
 * - alt, className, loading, onLoad: se pasan a ambos renderizadores.
 * - width, height, transformation: opciones de ImageKit (se ignoran en <img> nativo).
 * - ...rest: props extra (p. ej. atributos HTML) que se reenvían al componente usado.
 *
 * Nota: mantener la misma interfaz en ambos modos evita que el consumidor cambie.
 */
const MediaImage = ({
  src,
  alt = "",
  className = "",
  loading,
  onLoad,
  width,
  height,
  transformation,
  ...rest
}) => {
  // Modo real con ImageKit: delega en <Image> para optimización/transformaciones.
  if (isImageKitEnabled) {
    return (
      <Image
        urlEndpoint={IMAGEKIT_URL_ENDPOINT}
        src={src}
        alt={alt}
        className={className}
        loading={loading}
        onLoad={onLoad}
        width={width}
        height={height}
        transformation={transformation}
        {...rest}
      />
    );
  }

  // Modo dummy/local (o sin endpoint): <img> nativo, sin dependencia de ImageKit.
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onLoad={onLoad}
      {...rest}
    />
  );
};

export default MediaImage;
