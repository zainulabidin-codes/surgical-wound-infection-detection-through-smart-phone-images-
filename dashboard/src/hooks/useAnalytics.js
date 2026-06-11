/**
 * useAnalytics.js — Derived analytics computed from real-time predictions + users.
 * All computations are done in JavaScript from the raw Firestore data.
 */
import { useMemo } from "react"
import { format, subDays, isWithinInterval, startOfDay, endOfDay } from "date-fns"

/**
 * @param {Array} predictions - Full predictions array from useRealtimePredictions.
 * @param {Array} users       - Full users array from useRealtimeUsers.
 * @returns {object} Computed analytics metrics.
 */
export function useAnalytics(predictions, users) {
  return useMemo(() => {
    const total = predictions.length
    const infected = predictions.filter((p) => p.riskLevel === "infected").length
    const healthy = predictions.filter((p) => p.riskLevel === "healthy").length
    const infectedRate = total > 0 ? ((infected / total) * 100).toFixed(1) : "0.0"
    const healthyRate = total > 0 ? ((healthy / total) * 100).toFixed(1) : "0.0"

    // Unique user IDs who have at least one prediction
    const activeUserIds = new Set(predictions.map((p) => p.userId))
    const activeUsers = activeUserIds.size

    // --- Last 7 days trend data ---
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const day = subDays(new Date(), 6 - i)
      const dayStr = format(day, "MMM dd")
      const dayPredictions = predictions.filter((p) => {
        if (!p.timestamp) return false
        const pDate = new Date(p.timestamp)
        return isWithinInterval(pDate, {
          start: startOfDay(day),
          end: endOfDay(day),
        })
      })
      return {
        date: dayStr,
        Infected: dayPredictions.filter((p) => p.riskLevel === "infected").length,
        Healthy: dayPredictions.filter((p) => p.riskLevel === "healthy").length,
      }
    })

    // --- Last 30 days bar chart data ---
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const day = subDays(new Date(), 29 - i)
      const dayStr = format(day, "MMM dd")
      const dayPredictions = predictions.filter((p) => {
        if (!p.timestamp) return false
        const pDate = new Date(p.timestamp)
        return isWithinInterval(pDate, {
          start: startOfDay(day),
          end: endOfDay(day),
        })
      })
      return {
        date: dayStr,
        Infected: dayPredictions.filter((p) => p.riskLevel === "infected").length,
        Healthy: dayPredictions.filter((p) => p.riskLevel === "healthy").length,
      }
    })

    // --- Last 14 days infection rate trend ---
    const last14DaysTrend = Array.from({ length: 14 }, (_, i) => {
      const day = subDays(new Date(), 13 - i)
      const dayStr = format(day, "MMM dd")
      const dayPredictions = predictions.filter((p) => {
        if (!p.timestamp) return false
        const pDate = new Date(p.timestamp)
        return isWithinInterval(pDate, {
          start: startOfDay(day),
          end: endOfDay(day),
        })
      })
      const dayTotal = dayPredictions.length
      const dayInfected = dayPredictions.filter((p) => p.riskLevel === "infected").length
      const rate = dayTotal > 0 ? parseFloat(((dayInfected / dayTotal) * 100).toFixed(1)) : null
      return { date: dayStr, rate }
    })

    // --- Top 5 most active users by prediction count ---
    const userPredictionCount = {}
    predictions.forEach((p) => {
      if (p.userId) {
        userPredictionCount[p.userId] = (userPredictionCount[p.userId] || 0) + 1
      }
    })

    // Build a userMap from the users array
    const userMap = {}
    users.forEach((u) => {
      userMap[u.id] = u.name
    })

    const topUsers = Object.entries(userPredictionCount)
      .map(([uid, count]) => ({
        uid,
        name: userMap[uid] || uid.slice(0, 8) + "...",
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    const maxUserCount = topUsers.length > 0 ? topUsers[0].count : 1

    return {
      total,
      infected,
      healthy,
      infectedRate,
      healthyRate,
      activeUsers,
      last7Days,
      last30Days,
      last14DaysTrend,
      topUsers,
      maxUserCount,
      userMap,
      pieData: [
        { name: "Infected", value: infected, fill: "#F5821F" },
        { name: "Healthy", value: healthy, fill: "#A8E63C" },
      ],
    }
  }, [predictions, users])
}
