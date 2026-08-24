/**
 * Predictions.jsx — Real-time predictions management page.
 * Features: table with filters, date range, risk level filter, search,
 * details modal, and CSV export.
 */
import { useState, useMemo } from "react"
import { format } from "date-fns"
import {
  HiOutlineMagnifyingGlass,
  HiOutlineFunnel,
  HiOutlineArrowDownTray,
  HiOutlineXMark,
} from "react-icons/hi2"
import { MdOutlineMonitorHeart } from "react-icons/md"

import Badge from "../components/ui/Badge"
import DataTable from "../components/ui/DataTable"
import Modal from "../components/ui/Modal"
import { useRealtimePredictions } from "../hooks/useRealtimePredictions"
import { useRealtimeUsers } from "../hooks/useRealtimeUsers"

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

export default function Predictions() {
  const { predictions, loading: predictionsLoading } = useRealtimePredictions()
  const { users, loading: usersLoading } = useRealtimeUsers()
  const loading = predictionsLoading || usersLoading

  // Build userMap: uid → name
  const userMap = useMemo(() => {
    const map = {}
    users.forEach((u) => { map[u.id] = u.name })
    return map
  }, [users])

  // Filter state
  const [search, setSearch] = useState("")
  const [riskFilter, setRiskFilter] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selectedPrediction, setSelectedPrediction] = useState(null)

  // Apply filters
  const filteredPredictions = useMemo(() => {
    const q = search.toLowerCase()
    return predictions.filter((p) => {
      // Patient name search
      const name =
        userMap[p.userId] ||
        (p.userId ? p.userId.slice(0, 8) + "..." : "")
      const matchesSearch = !q || name.toLowerCase().includes(q)

      // Risk level filter
      const matchesRisk =
        riskFilter === "all" || p.riskLevel === riskFilter

      // Date range filter
      const pDate = p.timestamp ? new Date(p.timestamp) : null
      const matchesFrom =
        !dateFrom || !pDate || pDate >= new Date(dateFrom)
      const matchesTo =
        !dateTo ||
        !pDate ||
        pDate <= new Date(new Date(dateTo).setHours(23, 59, 59, 999))

      return matchesSearch && matchesRisk && matchesFrom && matchesTo
    })
  }, [predictions, userMap, search, riskFilter, dateFrom, dateTo])

  function clearFilters() {
    setSearch("")
    setRiskFilter("all")
    setDateFrom("")
    setDateTo("")
  }

  const hasFilters = search || riskFilter !== "all" || dateFrom || dateTo

  // ── CSV Export ──────────────────────────────────────────────────────
  function exportCSV() {
    const rows = [["Patient", "Risk Level", "Probability", "Date"]]

    filteredPredictions.forEach((p) => {
      const name =
        userMap[p.userId] ||
        (p.userId ? p.userId.slice(0, 8) + "..." : "Unknown")
      const prob = getProbabilityDisplay(p.probabilities)
      const date = safeDate(p.timestamp, "yyyy-MM-dd HH:mm:ss")
      rows.push([name, p.riskLevel || "", prob, date])
    })

    const csvContent = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `predictions-${format(new Date(), "yyyy-MM-dd")}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // ── Probability display helper ───────────────────────────────────────
  function getProbabilityDisplay(probabilities) {
    if (!probabilities) return "N/A"
    const val = probabilities.infected ?? probabilities.Infected
    if (val == null) return "N/A"
    return (Number(val) * 100).toFixed(1) + "%"
  }

  return (
    <div className="space-y-5 fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Predictions</h2>
          <p className="text-sm mt-0.5" style={{ color: "#9A9A9A" }}>
            {loading
              ? "Loading..."
              : `${predictions.length} total prediction${predictions.length !== 1 ? "s" : ""}`}
          </p>
        </div>

        {/* Export CSV button */}
        <button
          id="export-csv-btn"
          onClick={exportCSV}
          disabled={loading || filteredPredictions.length === 0}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-40"
          style={{
            backgroundColor: "rgba(168,230,60,0.1)",
            color: "#A8E63C",
            border: "1px solid rgba(168,230,60,0.2)",
          }}
        >
          <HiOutlineArrowDownTray size={16} />
          Export CSV
        </button>
      </div>

      {/* ── Filters bar ── */}
      <div
        className="rounded-2xl p-4 space-y-3"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="flex items-center gap-2 mb-1">
          <HiOutlineFunnel size={14} style={{ color: "#9A9A9A" }} />
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#9A9A9A" }}>
            Filters
          </span>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: "#F5821F" }}
            >
              <HiOutlineXMark size={12} />
              Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <HiOutlineMagnifyingGlass
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "#9A9A9A" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Patient name..."
              className="w-full pl-8 pr-3 py-2 rounded-xl text-sm text-white placeholder-gray-600"
              style={{
                backgroundColor: "#1C1C1C",
                border: "1px solid rgba(255,255,255,0.08)",
                outline: "none",
              }}
              onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </div>

          {/* Risk level */}
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm text-white appearance-none cursor-pointer"
            style={{
              backgroundColor: "#1C1C1C",
              border: "1px solid rgba(255,255,255,0.08)",
              outline: "none",
            }}
          >
            <option value="all">All Risk Levels</option>
            <option value="infected">Infected</option>
            <option value="healthy">Healthy</option>
          </select>

          {/* Date from */}
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm text-white"
            style={{
              backgroundColor: "#1C1C1C",
              border: "1px solid rgba(255,255,255,0.08)",
              outline: "none",
              colorScheme: "dark",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />

          {/* Date to */}
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 rounded-xl text-sm text-white"
            style={{
              backgroundColor: "#1C1C1C",
              border: "1px solid rgba(255,255,255,0.08)",
              outline: "none",
              colorScheme: "dark",
            }}
            onFocus={(e) => (e.target.style.borderColor = "rgba(168,230,60,0.5)")}
            onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
          />
        </div>

        {hasFilters && (
          <p className="text-xs" style={{ color: "#9A9A9A" }}>
            Showing {filteredPredictions.length} of {predictions.length} predictions
          </p>
        )}
      </div>

      {/* ── Table ── */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <DataTable
          columns={["#", "Patient", "Risk Level", "Probability", "Date", "Details"]}
          data={filteredPredictions}
          loading={loading}
          skeletonCols={6}
          skeletonRows={10}
          emptyText="No predictions match the current filters"
          renderRow={(prediction, index) => {
            const userName =
              userMap[prediction.userId] ||
              (prediction.userId ? prediction.userId.slice(0, 8) + "..." : "Unknown")
            const date = prediction.timestamp
              ? safeDate(prediction.timestamp, "MMM dd, yyyy hh:mm a")
              : "—"
            const prob = getProbabilityDisplay(prediction.probabilities)

            return (
              <tr
                key={prediction.id}
                style={{
                  backgroundColor:
                    index % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                  borderBottom: "1px solid rgba(255,255,255,0.04)",
                }}
              >
                {/* Row number */}
                <td className="px-4 py-3 text-xs" style={{ color: "#9A9A9A" }}>
                  {index + 1}
                </td>

                {/* Patient */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
                    >
                      {userName[0]?.toUpperCase() || "?"}
                    </div>
                    <span className="text-sm text-white font-medium">{userName}</span>
                  </div>
                </td>

                {/* Risk level */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      style={{
                        color:
                          prediction.riskLevel === "infected" ? "#F5821F" : "#A8E63C",
                      }}
                    >
                      {prediction.riskLevel === "infected" ? "⚠" : "✓"}
                    </span>
                    <Badge type={prediction.riskLevel} />
                  </div>
                </td>

                {/* Probability */}
                <td className="px-4 py-3">
                  <span
                    className="text-sm font-semibold"
                    style={{
                      color:
                        prediction.riskLevel === "infected" ? "#F5821F" : "#A8E63C",
                    }}
                  >
                    {prob}
                  </span>
                </td>

                {/* Date */}
                <td className="px-4 py-3 text-sm" style={{ color: "#9A9A9A" }}>
                  {date}
                </td>

                {/* Details button */}
                <td className="px-4 py-3">
                  <button
                    onClick={() => setSelectedPrediction({ ...prediction, _userName: userName })}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors hover:bg-white/10"
                    style={{
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "#9A9A9A",
                    }}
                  >
                    Details
                  </button>
                </td>
              </tr>
            )
          }}
        />
      </div>

      {/* ── Details Modal ── */}
      <Modal
        isOpen={!!selectedPrediction}
        onClose={() => setSelectedPrediction(null)}
        title="Prediction Details"
      >
        {selectedPrediction && (
          <div className="space-y-5">
            {/* Patient info */}
            <div className="flex items-center gap-3 pb-4"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ backgroundColor: "#A8E63C", color: "#1C1C1C" }}
              >
                {selectedPrediction._userName?.[0]?.toUpperCase() || "?"}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {selectedPrediction._userName}
                </p>
                <p className="text-xs font-mono" style={{ color: "#9A9A9A" }}>
                  {selectedPrediction.userId || "—"}
                </p>
              </div>
              <div className="ml-auto">
                <Badge type={selectedPrediction.riskLevel} />
              </div>
            </div>

            {/* Probabilities */}
            {selectedPrediction.probabilities && (
              <div>
                <p
                  className="text-xs font-semibold uppercase tracking-wider mb-3"
                  style={{ color: "#9A9A9A" }}
                >
                  ML Probabilities
                </p>
                <div className="space-y-2">
                  {Object.entries(selectedPrediction.probabilities).map(([key, val]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between px-4 py-3 rounded-xl"
                      style={{ backgroundColor: "#2E2E2E" }}
                    >
                      <span className="text-sm capitalize" style={{ color: "#9A9A9A" }}>
                        {key}
                      </span>
                      <span
                        className="text-sm font-bold"
                        style={{
                          color:
                            key.toLowerCase() === "infected" ? "#F5821F" : "#A8E63C",
                        }}
                      >
                        {(Number(val) * 100).toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Timestamp */}
            <div>
              <p
                className="text-xs font-semibold uppercase tracking-wider mb-2"
                style={{ color: "#9A9A9A" }}
              >
                Timestamp
              </p>
              <p className="text-sm text-white">
                {selectedPrediction.timestamp
                  ? safeDate(selectedPrediction.timestamp, "MMMM dd, yyyy 'at' h:mm:ss a")
                  : "—"}
              </p>
            </div>

            {/* Image note */}
            <div
              className="flex items-start gap-2 px-4 py-3 rounded-xl text-sm"
              style={{
                backgroundColor: "rgba(168,230,60,0.06)",
                border: "1px solid rgba(168,230,60,0.12)",
                color: "#9A9A9A",
              }}
            >
              <MdOutlineMonitorHeart size={16} style={{ color: "#A8E63C", marginTop: 1 }} />
              <span>Image stored on patient device only — not accessible from the admin dashboard.</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
