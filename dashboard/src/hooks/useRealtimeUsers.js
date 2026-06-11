/**
 * useRealtimeUsers.js — Hook for subscribing to real-time Firestore users.
 * Automatically manages the onSnapshot listener lifecycle.
 */
import { useState, useEffect } from "react"
import { getUsersRealtime } from "../firebase/userService"

/**
 * @returns {{ users: Array, loading: boolean, error: string|null }}
 */
export function useRealtimeUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    setLoading(true)
    setError(null)

    try {
      const unsubscribe = getUsersRealtime(
        (data) => {
          setUsers(data)
          setLoading(false)
          setError(null)
        },
        (err) => {
          console.error("[useRealtimeUsers] subscription error:", err)
          setError(err?.message || "Failed to load users")
          setLoading(false)
        }
      )

      // Cleanup: unsubscribe the listener on component unmount
      return () => {
        if (typeof unsubscribe === "function") {
          unsubscribe()
        }
      }
    } catch (err) {
      console.error("[useRealtimeUsers] error:", err)
      setError(err?.message || "Failed to load users")
      setLoading(false)
    }
  }, [])

  return { users, loading, error }
}
  }, [])

  return { users, loading, error }
}
