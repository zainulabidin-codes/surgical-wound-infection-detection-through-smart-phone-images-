/**
 * ErrorBoundary.jsx — React class-based error boundary.
 * Catches runtime errors from any child component.
 * Displays a friendly dark-themed error page instead of a blank screen.
 */
import { Component } from "react"
import { RiCrossLine } from "react-icons/ri"

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, info) {
    console.error("[ErrorBoundary] Uncaught error:", error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex flex-col items-center justify-center gap-6 px-4"
          style={{ backgroundColor: "#1C1C1C" }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: "rgba(245, 130, 31, 0.15)",
              border: "1px solid rgba(245, 130, 31, 0.3)",
            }}
          >
            <RiCrossLine size={28} style={{ color: "#F5821F" }} />
          </div>

          <div className="text-center">
            <h1 className="text-xl font-bold text-white mb-2">Something went wrong</h1>
            <p className="text-sm" style={{ color: "#9A9A9A" }}>
              An unexpected error occurred. Please refresh the page.
            </p>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{
              backgroundColor: "#A8E63C",
              color: "#1C1C1C",
              boxShadow: "0 4px 20px rgba(168,230,60,0.25)",
            }}
          >
            Refresh Page
          </button>

          {import.meta.env.DEV && this.state.error && (
            <details
              className="max-w-lg w-full mt-2 p-4 rounded-xl text-xs font-mono"
              style={{
                backgroundColor: "#242424",
                border: "1px solid rgba(255,255,255,0.06)",
                color: "#9A9A9A",
              }}
            >
              <summary className="cursor-pointer text-white mb-2">Error details (dev only)</summary>
              <pre className="whitespace-pre-wrap break-words">
                {this.state.error.toString()}
              </pre>
            </details>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
