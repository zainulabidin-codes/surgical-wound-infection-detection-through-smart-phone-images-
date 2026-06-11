/**
 * useRealtimePredictions.js — Hook for subscribing to real-time Firestore predictions.
 * Automatically manages the onSnapshot listener lifecycle.
 */
import { useState, useEffect } from "react"
import { getPredictionsRealtime } from "../firebase/predictionService"

/**
 * @returns {{ predictions: Array, loading: boolean, error: string|null }}
 */
export function useRealtimePredictions() {
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)

    try {
      const unsubscribe = getPredictionsRealtime(
        (data) => {
          setPredictions(data)
          setLoading(false)
          setError(null)
        },
        (err) => {
          console.error("[useRealtimePredictions] subscription error:", err)
          setError(err?.message || "Failed to load predictions")
          setLoading(false)
        }
      )

      // Cleanup: unsubscribe on unmount
      return () => {
        if (typeof unsubscribe === "function") {
          unsubscribe()
        }
      }
    } catch (err) {
      console.error("[useRealtimePredictions] error:", err)
      setError(err?.message || "Failed to load predictions")
      setLoading(false)
    }
  }, [])

  return { predictions, loading, error }
}
