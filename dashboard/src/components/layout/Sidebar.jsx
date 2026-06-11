/**
 * Sidebar.jsx — Fixed left navigation sidebar.
 * Shows Clinical Curator branding, nav links, and admin info.
 * On mobile, hidden by default and toggled via isOpen prop.
 */
import React from "react"
import { NavLink, useNavigate } from "react-router-dom"
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineArrowRightOnRectangle,
} from "react-icons/hi2"
import { MdOutlineMonitorHeart } from "react-icons/md"
import { RiCrossLine } from "react-icons/ri"
import { useAuth } from "../../context/AuthContext"

const NAV_LINKS = [
  { to: "/dashboard", label: "Dashboard", Icon: HiOutlineHome },
  { to: "/users", label: "Users", Icon: HiOutlineUsers },
  { to: "/predictions", label: "Predictions", Icon: MdOutlineMonitorHeart },
  { to: "/analytics", label: "Analytics", Icon: HiOutlineChartBar },
]

/**
 * @param {object}   props
 * @param {boolean}  props.isOpen    - Whether sidebar is visible on mobile.
 * @param {function} props.onClose   - Called when overlay is clicked on mobile.
 */
export default function Sidebar({ isOpen, onClose }) {
  const { currentUser, logout } = useAuth()
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = React.useState(null)

  async function handleLogout() {
    try {
      setLogoutError(null)
      await logout()
      navigate("/login")
    } catch (err) {
      console.error("Logout failed:", err)
      setLogoutError("Logout failed. Please try again.")
    }
  }

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}
          onClick={onClose}
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-40 flex flex-col
          transition-transform duration-300 ease-in-out
          lg:translate-x-0 lg:static lg:z-auto
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
        style={{
          width: 260,
          backgroundColor: "#1a1a1a",
          borderRight: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        {/* ── Brand ── */}
        <div
          className="flex items-center gap-3 px-6 py-6"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div
            className="flex items-center justify-center rounded-xl w-10 h-10 flex-shrink-0"
            style={{ backgroundColor: "rgba(168, 230, 60, 0.15)" }}
          >
            <RiCrossLine size={20} style={{ color: "#A8E63C" }} />
          </div>
          <div>
            <p className="text-sm font-bold text-white leading-tight">Clinical Curator</p>
            <p className="text-xs" style={{ color: "#9A9A9A" }}>Admin Panel</p>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_LINKS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "text-white"
                    : "hover:bg-white/5"
                }`
              }
              style={({ isActive }) =>
                isActive
                  ? {
                      color: "#A8E63C",
                      backgroundColor: "rgba(168, 230, 60, 0.08)",
                      borderLeft: "3px solid #A8E63C",
                      paddingLeft: "calc(0.75rem - 3px)",
                    }
                  : { color: "#9A9A9A" }
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* ── Bottom: admin info + logout ── */}
        <div
          className="px-4 py-4"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          {/* Logout error message */}
          {logoutError && (
            <div
              className="mb-3 px-3 py-2 rounded-lg text-sm"
              style={{
                backgroundColor: "rgba(245, 130, 31, 0.1)",
                color: "#F5821F",
                border: "1px solid rgba(245, 130, 31, 0.2)",
              }}
            >
              {logoutError}
            </div>
          )}
          {/* Admin avatar row */}
          <div className="flex items-center gap-3 mb-3 px-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold"
              style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
            >
              {currentUser?.email?.[0]?.toUpperCase() || "A"}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-white truncate">Admin</p>
              <p className="text-xs truncate" style={{ color: "#9A9A9A" }}>
                {currentUser?.email || ""}
              </p>
            </div>
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-red-500/10"
            style={{ color: "#9A9A9A" }}
          >
            <HiOutlineArrowRightOnRectangle size={18} style={{ color: "#ef4444" }} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}
