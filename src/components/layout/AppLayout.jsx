import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'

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
      <p>Sidebar</p>

      <main className="app-main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout