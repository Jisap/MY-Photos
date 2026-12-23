import { Image } from "@imagekit/react";
import { isImageKitEnabled, IMAGEKIT_URL_ENDPOINT } from "../../config/media";

/**
 * Imagen de miniatura/visor que alterna entre ImageKit y <img> nativo.
 * - Con ImageKit habilitado: usa <Image> de @imagekit/react (optimización/transformaciones).
 * - Con datos dummy (o sin endpoint): usa <img> nativo con la URL local.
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
