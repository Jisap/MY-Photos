import React from 'react'
import { XIcon } from 'lucide-react'
import logo from '../../assets/logo.png'


const Sidebar = ({
  onCreateAlbumClick,
  onUploadClick,
  isMobileOpen = false,
  onCloseMobile,
}) => {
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
        {/* Storage Widget */}
      </aside>
    </>
  )
}

export default Sidebar