/**
 * Navbar.jsx — Top navigation bar across the main content area.
 * Shows page title dynamically based on current route.
 * Displays admin avatar and email on the right.
 */
import { useLocation } from "react-router-dom"
import { HiBars3 } from "react-icons/hi2"
import { useAuth } from "../../context/AuthContext"

const PAGE_TITLES = {
  "/dashboard": "Dashboard",
  "/users": "Users",
  "/predictions": "Predictions",
  "/analytics": "Analytics",
}

/**
 * @param {object}   props
 * @param {function} props.onMenuClick - Called when hamburger icon is clicked.
 */
export default function Navbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const { currentUser } = useAuth()

  const pageTitle = PAGE_TITLES[pathname] || "Clinical Curator"

  return (
    <header
      className="flex items-center justify-between px-4 sm:px-6 py-3.5 flex-shrink-0"
      style={{
        backgroundColor: "#242424",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        minHeight: 60,
      }}
    >
      {/* Left: hamburger (mobile) + page title */}
      <div className="flex items-center gap-3">
        {/* Hamburger — visible only on mobile */}
        <button
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          onClick={onMenuClick}
          aria-label="Open sidebar menu"
        >
          <HiBars3 size={22} style={{ color: "#9A9A9A" }} />
        </button>

        <div>
          <h1 className="text-base font-semibold text-white">{pageTitle}</h1>
          <p className="text-xs hidden sm:block" style={{ color: "#9A9A9A" }}>
            Clinical Curator Admin
          </p>
        </div>
      </div>

      {/* Right: admin info */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-right">
          <p className="text-xs font-medium text-white">Administrator</p>
          <p className="text-xs truncate max-w-[180px]" style={{ color: "#9A9A9A" }}>
            {currentUser?.email || ""}
          </p>
        </div>

        {/* Avatar circle */}
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
          style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
        >
          {currentUser?.email?.[0]?.toUpperCase() || "A"}
        </div>
      </div>
    </header>
  )
}
