import React from 'react'
import logo from "../../assets/logo.png"
import { MenuIcon, SearchIcon } from 'lucide-react'

const Navbar = () => {
  return (
    <header className="h-16 px-3 sm:px-6 border-b border-slate-200 bg-white sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-4 select-none">
      {/* -------- Left Side - Mobile Hamburger -------- */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          onClick={() => { }}
          className="md:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-full transition cursor-pointer shrink-0"
          title="Toggle Menu"
          aria-label="Toggle Navigation Menu"
        >
          <MenuIcon className="size-5" />
        </button>

        <img src={logo} alt="MY-Photos" className="size-8" />

        <h1 className="hidden sm:inline text-base sm:text-xl font-heading font-semibold text-slate-800 tracking-tight">
          MY-Photos
        </h1>
      </div>

      {/* -------- Center Search Bar -------- */}
      <div className="flex-1 max-w-2xl relative">
        <div className="flex items-center bg-slate-100 focus-within:bg-cyan-50 transition-all rounded-full px-3 py-1.5 sm:px-4 sm:py-2 border border-transparent focus-within:border-cyan-500">
          <SearchIcon className="size-4 text-slate-500 shrink-0 mr-2 sm:mr-3" />

          <input
            type="text"
            placeholder="Search photos, videos..."
            className="w-full bg-transparent text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
            value=""
            onChange={() => { }}
          />
        </div>
      </div>

      {/* -------- Right Side - Upload & Profile -------- */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">

      </div>
    </header>
  )
}

export default Navbar