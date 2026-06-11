/**
 * ProtectedRoute.jsx — Guards protected pages behind Firebase authentication.
 * Redirects unauthenticated users to /login.
 * Shows a full-screen spinner while auth state is loading.
 */
import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { RiCrossLine } from "react-icons/ri"

export default function ProtectedRoute() {
  const { currentUser, loading } = useAuth()

  // Show a full-screen loading state while Firebase resolves auth
  if (loading) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center gap-4"
        style={{ backgroundColor: "#1C1C1C" }}
      >
        {/* Animated logo */}
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{
            backgroundColor: "rgba(168, 230, 60, 0.15)",
            border: "1px solid rgba(168, 230, 60, 0.3)",
          }}
        >
          <RiCrossLine size={28} style={{ color: "#A8E63C" }} />
        </div>

        {/* Spinner ring */}
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: "rgba(168, 230, 60, 0.3)", borderTopColor: "#A8E63C" }}
        />

        <p className="text-sm" style={{ color: "#9A9A9A" }}>
          Authenticating...
        </p>
      </div>
    )
  }

  // Not logged in → redirect to login page
  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  // Authenticated → render the nested route
  return <Outlet />
}
