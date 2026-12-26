/**
 * Cabecera reutilizable de las páginas: icono, título, contador y descripción.
 *
 * Props:
 * - icon: componente de icono (p. ej. Trash2Icon de lucide-react).
 * - title: texto del título.
 * - count: opcional; si es > 0 se muestra como badge junto al título.
 * - description: texto secundario bajo el título.
 * - iconClassName: opcional; permite cambiar color/tamaño del icono por página.
 */
const PageHeader = ({
  icon: Icon,
  title,
  count,
  description,
  iconClassName = "size-6 text-cyan-500",
}) => {
  return (
    <div>
      <h2 className="text-2xl font-medium text-slate-900 tracking-tight flex items-center gap-2">
        {Icon && <Icon className={iconClassName} />}
        {title}
        {count > 0 && (
          <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {count}
          </span>
        )}
      </h2>

      {description && (
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      )}
    </div>
  );
};

export default PageHeader;
