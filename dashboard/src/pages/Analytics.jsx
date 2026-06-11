/**
 * Analytics.jsx — Deep analytics view with charts and KPIs.
 * Shows pie chart, stacked bar chart, line trend, and top users.
 * All data derived from real-time Firestore via useAnalytics hook.
 */
import {
  PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer,
  LineChart, Line, ReferenceLine,
} from "recharts"
import { FiUsers, FiActivity, FiAlertCircle, FiCheckCircle } from "react-icons/fi"

import StatsCard from "../components/ui/StatsCard"
import { SkeletonCard } from "../components/ui/SkeletonLoader"
import { useRealtimePredictions } from "../hooks/useRealtimePredictions"
import { useRealtimeUsers } from "../hooks/useRealtimeUsers"
import { useAnalytics } from "../hooks/useAnalytics"

// ── Custom Tooltip ──────────────────────────────────────────────────────
function DarkTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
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
        <p key={entry.name} style={{ color: entry.color || entry.fill }}>
          {entry.name}: <strong>{entry.value}</strong>
        </p>
      ))}
    </div>
  )
}

function PieTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const entry = payload[0]
  return (
    <div
      className="rounded-xl px-4 py-3 text-sm"
      style={{
        backgroundColor: "#2E2E2E",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
      }}
    >
      <p style={{ color: entry.payload.fill }}>
        <strong>{entry.name}</strong>: {entry.value} ({entry.payload.percent}%)
      </p>
    </div>
  )
}

export default function Analytics() {
  const { predictions, loading: predictionsLoading } = useRealtimePredictions()
  const { users, loading: usersLoading } = useRealtimeUsers()
  const loading = predictionsLoading || usersLoading

  const analytics = useAnalytics(predictions, users)

  // Annotate pie data with percent
  const pieDataWithPercent = analytics.pieData.map((entry) => ({
    ...entry,
    percent:
      analytics.total > 0
        ? ((entry.value / analytics.total) * 100).toFixed(1)
        : "0.0",
  }))

  // Tick formatter for 30-day chart: only show every 5th label
  const xAxisTickFormatter30 = (val, index) => (index % 5 === 0 ? val : "")

  return (
    <div className="space-y-6 fade-in">
      {/* ── Summary Stats Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Scans"
          value={loading ? "—" : analytics.total}
          icon={FiActivity}
          color="#A8E63C"
          loading={loading}
        />
        <StatsCard
          title="Infected Rate"
          value={loading ? "—" : `${analytics.infectedRate}%`}
          icon={FiAlertCircle}
          color="#F5821F"
          loading={loading}
        />
        <StatsCard
          title="Healthy Rate"
          value={loading ? "—" : `${analytics.healthyRate}%`}
          icon={FiCheckCircle}
          color="#A8E63C"
          loading={loading}
        />
        <StatsCard
          title="Active Patients"
          value={loading ? "—" : analytics.activeUsers}
          icon={FiUsers}
          color="#A8E63C"
          loading={loading}
          subtitle="with ≥1 prediction"
        />
      </div>

      {/* ── Row: Pie + Top Users ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pie chart */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: "#242424",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <h3 className="text-base font-semibold text-white mb-1">
            Risk Level Distribution
          </h3>
          <p className="text-xs mb-5" style={{ color: "#9A9A9A" }}>
            Infected vs healthy across all scans
          </p>

          {loading ? (
            <SkeletonCard className="h-56" />
          ) : analytics.total === 0 ? (
            <EmptyChart text="No predictions recorded yet" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieDataWithPercent}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${percent}%`}
                  labelLine={{ stroke: "rgba(255,255,255,0.2)" }}
                >
                  {pieDataWithPercent.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} strokeWidth={0} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: 12, color: "#9A9A9A", paddingTop: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top 5 most active patients */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: "#242424",
            border: "1px solid rgba(255,255,255,0.06)",
          }}
        >
          <h3 className="text-base font-semibold text-white mb-1">
            Most Active Patients
          </h3>
          <p className="text-xs mb-5" style={{ color: "#9A9A9A" }}>
            Top 5 users by prediction count
          </p>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 rounded-xl skeleton-pulse" style={{ backgroundColor: "#2E2E2E" }} />
              ))}
            </div>
          ) : analytics.topUsers.length === 0 ? (
            <EmptyChart text="No patient data yet" />
          ) : (
            <div className="space-y-3">
              {analytics.topUsers.map((user, index) => (
                <div key={user.uid} className="flex items-center gap-3">
                  {/* Rank + avatar */}
                  <span
                    className="text-xs font-bold w-5 text-right flex-shrink-0"
                    style={{ color: "#9A9A9A" }}
                  >
                    {index + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0"
                    style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
                  >
                    {user.name?.[0]?.toUpperCase() || "?"}
                  </div>

                  {/* Name + progress */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-white truncate">
                        {user.name}
                      </span>
                      <span
                        className="text-xs font-bold ml-2 px-2 py-0.5 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor: "rgba(168,230,60,0.1)",
                          color: "#A8E63C",
                        }}
                      >
                        {user.count}
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div
                      className="h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.min(100, (user.count / Math.max(1, analytics.maxUserCount)) * 100)}%`,
                          backgroundColor: "#A8E63C",
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── 30-Day Bar Chart ── */}
      <div
        className="rounded-2xl p-6"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <h3 className="text-base font-semibold text-white mb-1">
          Predictions — Last 30 Days
        </h3>
        <p className="text-xs mb-5" style={{ color: "#9A9A9A" }}>
          Stacked infected vs healthy daily counts
        </p>

        {loading ? (
          <SkeletonCard className="h-64" />
        ) : analytics.total === 0 ? (
          <EmptyChart text="No predictions recorded yet" />
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <BarChart
              data={analytics.last30Days}
              margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
              barSize={14}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "#9A9A9A", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={xAxisTickFormatter30}
              />
              <YAxis
                tick={{ fill: "#9A9A9A", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<DarkTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: 12, color: "#9A9A9A", paddingTop: 12 }}
              />
              <Bar dataKey="Infected" stackId="a" fill="#F5821F" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Healthy" stackId="a" fill="#A8E63C" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── 14-Day Infection Rate Trend ── */}
      <div
        className="rounded-2xl p-6"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <h3 className="text-base font-semibold text-white mb-1">
          Infection Rate Trend — Last 14 Days
        </h3>
        <p className="text-xs mb-5" style={{ color: "#9A9A9A" }}>
          Daily infection rate percentage (infected / total × 100)
        </p>

        {loading ? (
          <SkeletonCard className="h-52" />
        ) : analytics.total === 0 ? (
          <EmptyChart text="No predictions recorded yet" />
        ) : (
          <ResponsiveContainer width="100%" height={210}>
            <LineChart
              data={analytics.last14DaysTrend}
              margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "#9A9A9A", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "#9A9A9A", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                content={<DarkTooltip />}
                formatter={(val) => (val != null ? [`${val}%`, "Infection Rate"] : ["N/A", "Infection Rate"])}
              />
              {/* Reference line at 50% */}
              <ReferenceLine
                y={50}
                stroke="rgba(255,255,255,0.15)"
                strokeDasharray="6 3"
                label={{ value: "50%", fill: "#9A9A9A", fontSize: 11, position: "insideTopRight" }}
              />
              <Line
                type="monotone"
                dataKey="rate"
                stroke="#F5821F"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#F5821F", strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
                connectNulls={false}
                name="Infection Rate"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ── Helpers ─────────────────────────────────────────────────────────────
function EmptyChart({ text }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 gap-2">
      <FiActivity size={28} style={{ color: "#A8E63C", opacity: 0.4 }} />
      <p className="text-sm" style={{ color: "#9A9A9A" }}>
        {text}
      </p>
    </div>
  )
}
