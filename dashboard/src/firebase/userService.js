/**
 * userService.js — Firestore real-time operations for the "users" collection.
 * All reads use onSnapshot for real-time updates.
 * Write operations use v9 modular syntax only.
 */
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
} from "firebase/firestore"
import { db } from "./config"

const USERS_COLLECTION = "users"

/**
 * Subscribe to all users in real time.
 * @param {function} callback - Called with array of user objects on every change.
 * @param {function} [errorCallback] - Called with error if subscription fails.
 * @returns {function} Unsubscribe function — call on component unmount.
 */
export function getUsersRealtime(callback, errorCallback) {
  const usersRef = collection(db, USERS_COLLECTION)

  const unsubscribe = onSnapshot(
    usersRef,
    (snapshot) => {
      const users = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      // Sort by createdAt descending (newest first)
      users.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt) : new Date(0)
        const dateB = b.createdAt ? new Date(b.createdAt) : new Date(0)
        return dateB - dateA
      })
      callback(users)
    },
    (error) => {
      console.error("[userService] onSnapshot error:", error)
      if (typeof errorCallback === "function") {
        errorCallback(error)
      }
      callback([])
    }
  )

  return unsubscribe
}

/**
 * Set isDisabled = true for a user document.
 * @param {string} userId - The Firestore document ID (= Firebase Auth UID).
 */
export async function disableUser(userId) {
  const userRef = doc(db, USERS_COLLECTION, userId)
  await updateDoc(userRef, { isDisabled: true })
}

/**
 * Set isDisabled = false for a user document.
 * @param {string} userId - The Firestore document ID.
 */
export async function enableUser(userId) {
  const userRef = doc(db, USERS_COLLECTION, userId)
  await updateDoc(userRef, { isDisabled: false })
}

/**
 * Delete a user's Firestore document.
 * Note: This does NOT delete the Firebase Auth account.
 * @param {string} userId - The Firestore document ID.
 */
export async function deleteUserDoc(userId) {
  const userRef = doc(db, USERS_COLLECTION, userId)
  await deleteDoc(userRef)
}
