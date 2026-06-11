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

    const unsubscribe = getUsersRealtime((data) => {
      setUsers(data)
      setLoading(false)
    })

    // Cleanup: unsubscribe the listener on component unmount
    return () => unsubscribe()
  }, [])

  return { users, loading, error }
}
