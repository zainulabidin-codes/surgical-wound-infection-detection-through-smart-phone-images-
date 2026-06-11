/**
 * PageWrapper.jsx — Master layout shell for all protected pages.
 * Renders: Sidebar (left) + [Navbar + page content + footer] (right).
 * Manages mobile sidebar open/close state.
 */
import { useState } from "react"
import { Outlet } from "react-router-dom"
import Sidebar from "./Sidebar"
import Navbar from "./Navbar"

export default function PageWrapper() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: "#1C1C1C" }}>
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top navbar */}
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* Scrollable page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6 max-w-[1400px] mx-auto">
            <Outlet />
          </div>

          {/* Footer */}
          <footer className="text-center py-4 mt-4" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
            <p className="text-xs" style={{ color: "#9A9A9A" }}>
              Clinical Curator Admin &copy; 2026 — Surgical Wound Infection Detection System
            </p>
          </footer>
        </main>
      </div>
    </div>
  )
}
