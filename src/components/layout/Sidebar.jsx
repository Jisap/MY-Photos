import React from 'react'
import { FolderHeartIcon, ImageIcon, PlusIcon, StarIcon, Trash2Icon, XIcon } from 'lucide-react'
import logo from '../../assets/logo.png'
import { NavLink } from 'react-router-dom';


const Sidebar = ({
  onCreateAlbumClick,
  onUploadClick,
  isMobileOpen = false,
  onCloseMobile,
}) => {

  const navLinks = [
    { to: "/", label: "Photos & Videos", icon: ImageIcon },
    { to: "/favorites", label: "Favorites", icon: StarIcon },
    { to: "/albums", label: "Albums", icon: FolderHeartIcon },
    { to: "/trash", label: "Trash", icon: Trash2Icon },
  ];

  const handleUploadClick = () => { // Cierra el modal del movil y lanza la función de subir archivos
    onCloseMobile?.();
    onUploadClick?.();
  };

  const handleCreateAlbumClick = () => { // Cierra el modal del movil y lanza la funcion de crear album
    onCloseMobile?.();
    onCreateAlbumClick?.();
  };

  return (
    <>
      {/* -------- Mobile Backdrop -------- */}
      {isMobileOpen && (
        <div
          className='fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 md:hidden transition-opacity duration-200'
          onClick={onCloseMobile}
        />

      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white border-r border-slate-200 p-4 flex flex-col justify-start gap-6 select-none md:justify-between md:static md:w-64 md:h-full md:bg-slate-50/70 md:translate-x-0 transition-transform duration-200 ease-in-out shrink-0 overflow-y-auto ${isMobileOpen
          ? "translate-x-0 shadow-2xl md:shadow-none"
          : "-translate-x-full md:translate-x-0"
          }`}
      >
        {/* Header */}
        <div className="flex md:hidden items-center justify-between pb-3 border-b border-slate-200/80">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="Picora" className="size-7" />

            <span className="font-heading font-semibold text-slate-800 tracking-tight text-base">
              MY-Photos
            </span>
          </div>

          <button
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-full transition cursor-pointer"
            onClick={onCloseMobile}
          >
            <XIcon className="size-5" />
          </button>
        </div>

        {/* Main Navigation */}
        <div className="space-y-6">
          <div className="space-y-2">
            <button
              onClick={handleUploadClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-800 rounded-full border border-slate-200 text-sm transition cursor-pointer"
            >
              <PlusIcon className="size-4" />

              <span>Upload Photos</span>
            </button>

            <button
              onClick={handleCreateAlbumClick}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-800 rounded-full border border-slate-200 text-sm transition cursor-pointer"
            >
              <FolderHeartIcon className="size-4" />
              <span>Create Album</span>
            </button>
          </div>

          <nav className="space-y-1">
            {navLinks.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => onCloseMobile?.()}
                  className={({ isActive }) =>
                    `flex items-center gap-3.5 px-4 py-2.5 rounded-full text-sm transition-all ${isActive
                      ? "bg-cyan-50 text-cyan-600"
                      : "text-slate-700 hover:bg-slate-200/60 hover:text-slate-900"
                    }`
                  }
                >
                  <Icon className="size-5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Storage Widget */}
      </aside>
    </>
  )
}

export default Sidebar