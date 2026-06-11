/**
 * AuthContext.jsx — Global authentication state provider.
 * Wraps the app in a context that tracks the current Firebase user.
 * The onAuthStateChanged listener is cleaned up on unmount.
 */
import { createContext, useContext, useEffect, useState } from "react"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { auth } from "../firebase/config"

const AuthContext = createContext(null)

/**
 * Custom hook — consume auth context from any child component.
 * @returns {{ currentUser: object|null, loading: boolean, logout: function }}
 */
export function useAuth() {
  return useContext(AuthContext)
}

/**
 * AuthProvider — wraps the entire app to expose auth state.
 */
export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Subscribe to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setLoading(false)
    })

    // Clean up the listener when the component unmounts
    return unsubscribe
  }, [])

  /**
   * Sign the current user out and clear auth state.
   */
  async function logout() {
    try {
      await signOut(auth)
    } catch (error) {
      console.error("[AuthContext] logout error:", error)
      throw error
    }
  }

  const value = {
    currentUser,
    loading,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
