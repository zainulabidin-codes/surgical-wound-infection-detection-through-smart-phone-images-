/**
 * AppRoutes.jsx — Central routing configuration for Clinical Curator Dashboard.
 * Public routes: /login
 * Protected routes: /dashboard, /users, /predictions, /analytics
 * Unknown paths redirect to /dashboard.
 */
import { Routes, Route, Navigate } from "react-router-dom"
import ProtectedRoute from "./ProtectedRoute"
import PageWrapper from "../components/layout/PageWrapper"
import Login from "../pages/Login"
import Dashboard from "../pages/Dashboard"
import Users from "../pages/Users"
import Predictions from "../pages/Predictions"
import Analytics from "../pages/Analytics"

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />

      {/* Protected — all share the PageWrapper shell */}
      <Route element={<ProtectedRoute />}>
        <Route element={<PageWrapper />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/analytics" element={<Analytics />} />
        </Route>
      </Route>

      {/* Default redirects */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
