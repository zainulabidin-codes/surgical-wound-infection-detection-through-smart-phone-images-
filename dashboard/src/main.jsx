/**
 * main.jsx — Application entry point.
 * Wraps the app in:
 *  1. ErrorBoundary — catches runtime errors
 *  2. BrowserRouter — enables client-side routing
 *  3. AuthProvider  — provides Firebase auth state globally
 *  4. AppRoutes     — renders the route tree
 */
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"

import "./index.css"
import { AuthProvider } from "./context/AuthContext"
import AppRoutes from "./routes/AppRoutes"
import ErrorBoundary from "./components/ErrorBoundary"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
)
