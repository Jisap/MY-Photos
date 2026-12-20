import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Sidebar from './Sidebar';


const AppLayout = () => {

  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [mobileSidebarState, setIsMobileSidebarState] = useState({
    pathname: location.pathname,
    isOpen: false,
  });


  return (
    <div>
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onUploadClick={() => setIsUploadOpen(true)}
        onToggleSidebar={() => setIsMobileSidebarState((prev) => (!prev))}
      />

      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        <Sidebar />

        <main className="app-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppLayout