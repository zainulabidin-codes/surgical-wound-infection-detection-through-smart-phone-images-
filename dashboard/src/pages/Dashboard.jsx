/**
 * Dashboard.jsx — Main overview page of Clinical Curator Admin.
 * Shows KPI stats, 7-day prediction trend chart, and recent predictions table.
 * All data is real-time via onSnapshot listeners.
 */
import { useMemo } from "react"
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts"
import { format } from "date-fns"
import {
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineExclamationTriangle,
  HiOutlineCheckCircle,
} from "react-icons/hi2"
import { MdOutlineMonitorHeart } from "react-icons/md"

import StatsCard from "../components/ui/StatsCard"
import Badge from "../components/ui/Badge"
import DataTable from "../components/ui/DataTable"
import { SkeletonCard } from "../components/ui/SkeletonLoader"
import { useRealtimeUsers } from "../hooks/useRealtimeUsers"
import { useRealtimePredictions } from "../hooks/useRealtimePredictions"
import { useAnalytics } from "../hooks/useAnalytics"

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

// Custom dark tooltip for Recharts
function DarkTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null
  return (
    <div
      className="rounded-xl px-4 py-3 text-sm"
      style={{
        backgroundColor: "#2E2E2E",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
      }}
    >
      <p className="font-semibold text-white mb-1.5">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} style={{ color: entry.color }}>
          {entry.name}: <strong>{entry.value}</strong>
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const { users, loading: usersLoading } = useRealtimeUsers()
  const { predictions, loading: predictionsLoading } = useRealtimePredictions()
  const analytics = useAnalytics(predictions, users)
  const loading = usersLoading || predictionsLoading

  // Build userMap for displaying patient names in the table
  const userMap = useMemo(() => {
    const map = {}
    users.forEach((u) => { map[u.id] = u.name })
    return map
  }, [users])

  // Last 10 predictions for the recent table
  const recentPredictions = predictions.slice(0, 10)

  return (
    <div className="space-y-6 fade-in">
      {/* ── Stats Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Users"
          value={loading ? "—" : users.length}
          icon={HiOutlineUsers}
          color="#A8E63C"
          loading={loading}
        />
        <StatsCard
          title="Total Predictions"
          value={loading ? "—" : analytics.total}
          icon={MdOutlineMonitorHeart}
          color="#A8E63C"
          loading={loading}
        />
        <StatsCard
          title="Infected Cases"
          value={loading ? "—" : analytics.infected}
          icon={HiOutlineExclamationTriangle}
          color="#F5821F"
          loading={loading}
        />
        <StatsCard
          title="Healthy Cases"
          value={loading ? "—" : analytics.healthy}
          icon={HiOutlineCheckCircle}
          color="#A8E63C"
          loading={loading}
        />
      </div>

      {/* ── Charts Row ── */}
      <div
        className="rounded-2xl p-6"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-semibold text-white">7-Day Prediction Trend</h2>
            <p className="text-xs mt-0.5" style={{ color: "#9A9A9A" }}>
              Daily infected vs healthy counts
            </p>
          </div>
        </div>

        {loading ? (
          <SkeletonCard className="h-56" />
        ) : analytics.total === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 gap-2">
            <HiOutlineChartBar size={32} style={{ color: "#A8E63C", opacity: 0.5 }} />
            <p className="text-sm" style={{ color: "#9A9A9A" }}>No predictions recorded yet</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={analytics.last7Days} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "#9A9A9A", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#9A9A9A", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<DarkTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, color: "#9A9A9A", paddingTop: 12 }}
              />
              <Line
                type="monotone"
                dataKey="Infected"
                stroke="#F5821F"
                strokeWidth={2}
                dot={{ r: 3, fill: "#F5821F", strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="Healthy"
                stroke="#A8E63C"
                strokeWidth={2}
                dot={{ r: 3, fill: "#A8E63C", strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Recent Predictions Table ── */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div>
            <h2 className="text-base font-semibold text-white">Recent Predictions</h2>
            <p className="text-xs mt-0.5" style={{ color: "#9A9A9A" }}>
              Last 10 predictions across all patients
            </p>
          </div>
          {!loading && (
            <span
              className="text-xs px-2.5 py-1 rounded-full font-medium"
              style={{ backgroundColor: "rgba(168,230,60,0.1)", color: "#A8E63C" }}
            >
              Live
            </span>
          )}
        </div>

        <DataTable
          columns={["Patient", "Risk Level", "Date"]}
          data={recentPredictions}
          loading={loading}
          skeletonCols={3}
          skeletonRows={6}
          emptyText="No predictions recorded yet"
          renderRow={(prediction, index) => {
            const userName =
              userMap[prediction.userId] ||
              (prediction.userId ? prediction.userId.slice(0, 8) + "..." : "Unknown")
            const date = prediction.timestamp
              ? safeDate(prediction.timestamp, "MMM dd, yyyy h:mm a")
              : "—"

            return (
              <tr
                key={prediction.id}
                style={{
                  backgroundColor: index % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                }}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
                    >
                      {userName[0]?.toUpperCase() || "?"}
                    </div>
                    <span className="text-sm text-white font-medium">{userName}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {prediction.riskLevel === "infected" ? (
                      <span style={{ color: "#F5821F" }}>⚠</span>
                    ) : (
                      <span style={{ color: "#A8E63C" }}>✓</span>
                    )}
                    <Badge type={prediction.riskLevel} />
                  </div>
                </td>
                <td className="px-4 py-3 text-sm" style={{ color: "#9A9A9A" }}>
                  {date}
                </td>
              </tr>
            )
          }}
        />
      </div>
    </div>
  )
}
