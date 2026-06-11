/**
 * Login.jsx — Admin authentication page for Clinical Curator Dashboard.
 * Dark card on dark background with Clinical Curator branding.
 * Uses Firebase email/password authentication.
 */
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { signInWithEmailAndPassword } from "firebase/auth"
import { auth } from "../firebase/config"
import { RiCrossLine } from "react-icons/ri"
import { HiOutlineEnvelope, HiOutlineLockClosed, HiOutlineEye, HiOutlineEyeSlash } from "react-icons/hi2"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      navigate("/dashboard")
    } catch (err) {
      // Provide human-readable error messages
      switch (err.code) {
        case "auth/user-not-found":
        case "auth/wrong-password":
        case "auth/invalid-credential":
          setError("Invalid email or password. Please try again.")
          break
        case "auth/invalid-email":
          setError("Please enter a valid email address.")
          break
        case "auth/too-many-requests":
          setError("Too many failed attempts. Please try again later.")
          break
        default:
          setError("Authentication failed. Please try again.")
          console.error("[Login] auth error:", err)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ backgroundColor: "#1C1C1C" }}
    >
      {/* Subtle background glow */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full pointer-events-none"
        style={{
          background: "radial-gradient(ellipse, rgba(168,230,60,0.06) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
      />

      <div className="w-full max-w-sm relative">
        {/* Logo + Brand */}
        <div className="flex flex-col items-center mb-8 gap-3">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: "rgba(168, 230, 60, 0.12)",
              border: "1px solid rgba(168, 230, 60, 0.25)",
              boxShadow: "0 0 40px rgba(168,230,60,0.1)",
            }}
          >
            <RiCrossLine size={32} style={{ color: "#A8E63C" }} />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white tracking-tight">Clinical Curator</h1>
            <p className="text-sm mt-0.5" style={{ color: "#9A9A9A" }}>Admin Dashboard</p>
          </div>
        </div>

        {/* Login card */}
        <div
          className="rounded-2xl p-8"
          style={{
            backgroundColor: "#242424",
            border: "1px solid rgba(255,255,255,0.07)",
            boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
          }}
        >
          <h2 className="text-lg font-semibold text-white mb-1">Welcome back</h2>
          <p className="text-sm mb-6" style={{ color: "#9A9A9A" }}>
            Sign in to access the admin panel
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email field */}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "#9A9A9A" }}>
                Email address
              </label>
              <div className="relative">
                <HiOutlineEnvelope
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "#9A9A9A" }}
                />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="admin@example.com"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 transition-all"
                  style={{
                    backgroundColor: "#1C1C1C",
                    border: "1px solid rgba(255,255,255,0.08)",
                    outline: "none",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "#9A9A9A" }}>
                Password
              </label>
              <div className="relative">
                <HiOutlineLockClosed
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "#9A9A9A" }}
                />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 transition-all"
                  style={{
                    backgroundColor: "#1C1C1C",
                    border: "1px solid rgba(255,255,255,0.08)",
                    outline: "none",
                  }}
                  onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
                  onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 hover:text-white transition-colors"
                  style={{ color: "#9A9A9A" }}
                  tabIndex={-1}
                >
                  {showPassword ? <HiOutlineEyeSlash size={16} /> : <HiOutlineEye size={16} />}
                </button>
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
                style={{
                  backgroundColor: "rgba(245, 130, 31, 0.1)",
                  border: "1px solid rgba(245, 130, 31, 0.3)",
                  color: "#F5821F",
                }}
              >
                <span>⚠</span>
                <span>{error}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              id="login-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2"
              style={{
                backgroundColor: loading ? "rgba(168,230,60,0.6)" : "#A8E63C",
                color: "#1C1C1C",
                cursor: loading ? "not-allowed" : "pointer",
                boxShadow: loading ? "none" : "0 4px 20px rgba(168,230,60,0.25)",
              }}
            >
              {loading ? (
                <>
                  <div
                    className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
                    style={{ borderColor: "rgba(28,28,28,0.3)", borderTopColor: "#1C1C1C" }}
                  />
                  <span>Signing in...</span>
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </div>

        {/* Footer note */}
        <p className="text-center text-xs mt-6" style={{ color: "#9A9A9A" }}>
          Restricted to authorized administrators only
        </p>
      </div>
    </div>
  )
}
