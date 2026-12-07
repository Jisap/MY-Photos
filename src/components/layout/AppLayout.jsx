import React from 'react'
import { Outlet } from 'react-router-dom'

const AppLayout = () => {
  return (
    <div>
      <p>Navbar</p>
      <p>Sidebar</p>

      <main className="app-main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout