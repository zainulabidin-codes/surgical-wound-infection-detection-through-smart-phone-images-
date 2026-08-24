/**
 * Users.jsx — Real-time user management page.
 * Features: table, search, filter, pagination, view drawer, disable/enable, delete modal.
 */
import { useState, useMemo } from "react"
import { format } from "date-fns"
import {
  HiOutlineEye,
  HiOutlineTrash,
  HiOutlineMagnifyingGlass,
  HiOutlineFunnel,
  HiOutlineNoSymbol,
  HiOutlineCheckCircle,
} from "react-icons/hi2"

import Badge from "../components/ui/Badge"
import DataTable from "../components/ui/DataTable"
import Modal from "../components/ui/Modal"
import Drawer from "../components/ui/Drawer"
import { useRealtimeUsers } from "../hooks/useRealtimeUsers"
import { useRealtimePredictions } from "../hooks/useRealtimePredictions"
import { disableUser, enableUser, deleteUserDoc } from "../firebase/userService"

/**
 * Safely format a date string. Returns "N/A" if the value is missing or invalid.
 * Prevents RangeError: Invalid time value from crashing the render.
 * @param {string|undefined} dateStr - ISO date string from Firestore.
 * @param {string} [formatStr="MMM dd, yyyy"] - date-fns format string.
 */
function safeDate(dateStr, formatStr = "MMM dd, yyyy") {
  if (!dateStr) return "N/A"
  const d = new Date(dateStr)
  return isNaN(d.getTime()) ? "N/A" : format(d, formatStr)
}

const PAGE_SIZE = 10

export default function Users() {
  const { users, loading: usersLoading } = useRealtimeUsers()
  const { predictions, loading: predictionsLoading } = useRealtimePredictions()
  const loading = usersLoading || predictionsLoading

  // UI state
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [page, setPage] = useState(1)
  const [selectedUser, setSelectedUser] = useState(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(null) // userId being toggled

  // Build prediction counts per user
  const predictionCountMap = useMemo(() => {
    const map = {}
    predictions.forEach((p) => {
      if (p.userId) map[p.userId] = (map[p.userId] || 0) + 1
    })
    return map
  }, [predictions])

  // Filtered + searched users
  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase()
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q)
      const isDisabled = u.isDisabled === true
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && !isDisabled) ||
        (statusFilter === "disabled" && isDisabled)
      return matchesSearch && matchesStatus
    })
  }, [users, search, statusFilter])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const safeCurrentPage = Math.min(page, totalPages)
  const paginatedUsers = filteredUsers.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE
  )
  const showingStart = filteredUsers.length === 0 ? 0 : (safeCurrentPage - 1) * PAGE_SIZE + 1
  const showingEnd = Math.min(safeCurrentPage * PAGE_SIZE, filteredUsers.length)

  // ── Actions ──
  async function handleToggleDisable(user) {
    setActionLoading(user.id)
    try {
      if (user.isDisabled) {
        await enableUser(user.id)
      } else {
        await disableUser(user.id)
      }
    } catch (err) {
      console.error("[Users] toggle disable error:", err)
    } finally {
      setActionLoading(null)
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return
    setDeleteLoading(true)
    try {
      await deleteUserDoc(deleteTarget.id)
      setDeleteTarget(null)
    } catch (err) {
      console.error("[Users] delete error:", err)
    } finally {
      setDeleteLoading(false)
    }
  }

  function openDrawer(user) {
    setSelectedUser(user)
    setDrawerOpen(true)
  }

  // All user predictions (for counting)
  const allUserPredictions = useMemo(() => {
    if (!selectedUser) return []
    return predictions.filter((p) => p.userId === selectedUser.id)
  }, [predictions, selectedUser])

  // User predictions for the drawer (limited to last 5 for display)
  const userPredictions = useMemo(() => {
    return allUserPredictions.slice(0, 5)
  }, [allUserPredictions])

  const userInfectedCount = allUserPredictions.filter((p) => p.riskLevel === "infected").length
  const userHealthyCount = allUserPredictions.filter((p) => p.riskLevel === "healthy").length

  return (
    <div className="space-y-5 fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Users</h2>
          <p className="text-sm mt-0.5" style={{ color: "#9A9A9A" }}>
            {loading ? "Loading..." : `${users.length} registered user${users.length !== 1 ? "s" : ""}`}
          </p>
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <HiOutlineMagnifyingGlass
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "#9A9A9A" }}
          />
          <input
            id="users-search"
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600"
            style={{
              backgroundColor: "#242424",
              border: "1px solid rgba(255,255,255,0.08)",
              outline: "none",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {/* Status filter */}
        <div className="relative">
          <HiOutlineFunnel
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "#9A9A9A" }}
          />
          <select
            id="users-status-filter"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="pl-8 pr-8 py-2.5 rounded-xl text-sm text-white appearance-none cursor-pointer"
            style={{
              backgroundColor: "#242424",
              border: "1px solid rgba(255,255,255,0.08)",
              outline: "none",
              minWidth: 140,
            }}
          >
            <option value="all">All Users</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
      </div>

      {/* ── Table card ── */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <DataTable
          columns={["User", "Email", "Joined", "Predictions", "Status", "Actions"]}
          data={paginatedUsers}
          loading={loading}
          skeletonCols={6}
          skeletonRows={8}
          emptyText="No users found"
          renderRow={(user, index) => {
            const initial = user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "?"
            const joinedDate = safeDate(user.createdAt)
            const predCount = predictionCountMap[user.id] || 0
            const isDisabled = user.isDisabled === true
            const isToggling = actionLoading === user.id

            return (
              <tr
                key={user.id}
                style={{
                  backgroundColor: index % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                }}
              >
                {/* Avatar + Name */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                      style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
                    >
                      {initial}
                    </div>
                    <span className="text-sm font-medium text-white">{user.name || "—"}</span>
                  </div>
                </td>

                {/* Email */}
                <td className="px-4 py-3 text-sm" style={{ color: "#9A9A9A" }}>
                  {user.email || "—"}
                </td>

                {/* Joined */}
                <td className="px-4 py-3 text-sm" style={{ color: "#9A9A9A" }}>
                  {joinedDate}
                </td>

                {/* Prediction count */}
                <td className="px-4 py-3">
                  <span
                    className="text-sm font-semibold px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: predCount > 0 ? "rgba(168,230,60,0.1)" : "rgba(255,255,255,0.05)",
                      color: predCount > 0 ? "#A8E63C" : "#9A9A9A",
                    }}
                  >
                    {predCount}
                  </span>
                </td>

                {/* Status badge */}
                <td className="px-4 py-3">
                  <Badge type={isDisabled ? "disabled" : "active"} />
                </td>

                {/* Actions */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {/* View */}
                    <button
                      onClick={() => openDrawer(user)}
                      className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                      title="View user details"
                    >
                      <HiOutlineEye size={16} style={{ color: "#9A9A9A" }} />
                    </button>

                    {/* Disable/Enable */}
                    <button
                      onClick={() => handleToggleDisable(user)}
                      disabled={isToggling}
                      className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                      title={isDisabled ? "Enable user" : "Disable user"}
                    >
                      {isToggling ? (
                        <div
                          className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
                          style={{ borderColor: "rgba(168,230,60,0.3)", borderTopColor: "#A8E63C" }}
                        />
                      ) : isDisabled ? (
                        <HiOutlineCheckCircle size={16} style={{ color: "#A8E63C" }} />
                      ) : (
                        <HiOutlineNoSymbol size={16} style={{ color: "#F5821F" }} />
                      )}
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => setDeleteTarget(user)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                      title="Delete user"
                    >
                      <HiOutlineTrash size={16} style={{ color: "#ef4444" }} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          }}
        />

        {/* ── Pagination ── */}
        {!loading && filteredUsers.length > 0 && (
          <div
            className="flex items-center justify-between px-4 sm:px-6 py-4"
            style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
          >
            <p className="text-xs" style={{ color: "#9A9A9A" }}>
              Showing {showingStart}–{showingEnd} of {filteredUsers.length} users
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40"
                style={{
                  backgroundColor: "#2E2E2E",
                  color: "#9A9A9A",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                Previous
              </button>
              <span className="text-xs px-2" style={{ color: "#9A9A9A" }}>
                {safeCurrentPage} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-40"
                style={{
                  backgroundColor: "#2E2E2E",
                  color: "#9A9A9A",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── User Detail Drawer ── */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="User Details"
      >
        {selectedUser && (
          <div className="space-y-5">
            {/* Avatar + basic info */}
            <div className="flex flex-col items-center text-center gap-3 pb-5"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold"
                style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
              >
                {selectedUser.name?.[0]?.toUpperCase() || "?"}
              </div>
              <div>
                <p className="text-lg font-semibold text-white">{selectedUser.name || "—"}</p>
                <p className="text-sm" style={{ color: "#9A9A9A" }}>{selectedUser.email || "—"}</p>
              </div>
              <Badge type={selectedUser.isDisabled ? "disabled" : "active"} />
            </div>

            {/* Info rows */}
            <div className="space-y-3">
              <InfoRow label="User ID" value={selectedUser.id} mono />
              <InfoRow
                label="Joined"
                value={safeDate(selectedUser.createdAt, "MMMM dd, yyyy")}
              />
              <InfoRow
                label="Total Predictions"
                value={predictionCountMap[selectedUser.id] || 0}
              />
              <InfoRow
                label="Infected"
                value={userInfectedCount}
                color="#F5821F"
              />
              <InfoRow
                label="Healthy"
                value={userHealthyCount}
                color="#A8E63C"
              />
            </div>

            {/* Last predictions */}
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-wider mb-3"
                style={{ color: "#9A9A9A" }}
              >
                Last 5 Predictions
              </p>
              {userPredictions.length === 0 ? (
                <p className="text-sm text-center py-6" style={{ color: "#9A9A9A" }}>
                  No predictions yet
                </p>
              ) : (
                <div className="space-y-2">
                  {userPredictions.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                      style={{ backgroundColor: "#2E2E2E" }}
                    >
                      <Badge type={p.riskLevel} />
                      <span className="text-xs" style={{ color: "#9A9A9A" }}>
                        {safeDate(p.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete User"
      >
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-relaxed" style={{ color: "#9A9A9A" }}>
              Are you sure you want to delete{" "}
              <span className="text-white font-semibold">{deleteTarget.name}</span>?{" "}
              This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-colors hover:bg-white/10"
                style={{
                  backgroundColor: "#2E2E2E",
                  color: "#9A9A9A",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-60"
                style={{ backgroundColor: "#ef4444", color: "#fff" }}
              >
                {deleteLoading ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-t-transparent animate-spin border-white/30 border-t-white" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <HiOutlineTrash size={14} />
                    Delete User
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ── Helper ─────────────────────────────────────────────────────────────
function InfoRow({ label, value, mono = false, color }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-xs" style={{ color: "#9A9A9A" }}>
        {label}
      </span>
      <span
        className={`text-sm font-medium text-right truncate max-w-[200px] ${mono ? "font-mono" : ""}`}
        style={{ color: color || "#fff" }}
      >
        {String(value)}
      </span>
    </div>
  )
}
