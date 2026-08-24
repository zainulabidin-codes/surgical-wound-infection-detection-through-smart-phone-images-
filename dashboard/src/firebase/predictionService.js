/**
 * predictionService.js — Firestore real-time operations for the "predictions" collection.
 * Timestamps are ISO strings — always parse with new Date(timestamp).
 * riskLevel is exactly "infected" | "healthy" — no other values assumed.
 * imageUri is a local device path — never displayed in the dashboard.
 */
import {
  collection,
  onSnapshot,
  query,
  where,
  limit,
} from "firebase/firestore"
import { db } from "./config"

const PREDICTIONS_COLLECTION = "predictions"

/**
 * Sort predictions by timestamp (ISO string) descending.
 * @param {Array} predictions
 * @returns {Array} Sorted predictions (newest first).
 */
function sortByTimestampDesc(predictions) {
  return [...predictions].sort((a, b) => {
    const dateA = a.timestamp ? new Date(a.timestamp) : new Date(0)
    const dateB = b.timestamp ? new Date(b.timestamp) : new Date(0)
    return dateB - dateA
  })
}

/**
 * Subscribe to ALL predictions in real time.
 * Sorting is done in JavaScript to avoid requiring a Firestore index on the
 * timestamp field (ISO strings sort lexicographically which mirrors date order,
 * but we do a proper Date parse in JS for safety).
 *
 * @param {function} callback - Called with sorted predictions array.
 * @param {function} [errorCallback] - Called with error if subscription fails.
 * @returns {function} Unsubscribe function.
 */
export function getPredictionsRealtime(callback, errorCallback) {
  const predictionsRef = collection(db, PREDICTIONS_COLLECTION)

  // NOTE: No orderBy here — we sort in JS to avoid Firestore index requirements.
  const unsubscribe = onSnapshot(
    predictionsRef,
    (snapshot) => {
      const predictions = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      // Sort newest-first in JS — no Firestore index needed
      callback(sortByTimestampDesc(predictions))
    },
    (error) => {
      console.error("[predictionService] onSnapshot error:", error)
      if (typeof errorCallback === "function") {
        errorCallback(error)
      }
      callback([])
    }
  )

  return unsubscribe
}

/**
 * Subscribe to predictions for a specific user in real time.
 * @param {string} userId - Firebase Auth UID.
 * @param {function} callback - Called with sorted predictions array.
 * @returns {function} Unsubscribe function.
 */
export function getPredictionsByUser(userId, callback) {
  const predictionsRef = collection(db, PREDICTIONS_COLLECTION)
  const q = query(predictionsRef, where("userId", "==", userId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const predictions = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      callback(sortByTimestampDesc(predictions))
    },
    (error) => {
      console.error("[predictionService] getPredictionsByUser error:", error)
      callback([])
    }
  )

  return unsubscribe
}

/**
 * Subscribe to the N most recent predictions in real time.
 * Fetches all predictions and limits in JS to avoid composite index requirements.
 * @param {number} limitCount - Maximum number of predictions to return.
 * @param {function} callback - Called with limited predictions array.
 * @param {function} [errorCallback] - Called with error if subscription fails.
 * @returns {function} Unsubscribe function.
 */
export function getRecentPredictions(limitCount, callback, errorCallback) {
  const predictionsRef = collection(db, PREDICTIONS_COLLECTION)

  const unsubscribe = onSnapshot(
    predictionsRef,
    (snapshot) => {
      const predictions = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      // Sort in JS and slice to the requested limit
      callback(sortByTimestampDesc(predictions).slice(0, limitCount))
    },
    (error) => {
      console.error("[predictionService] getRecentPredictions error:", error)
      if (typeof errorCallback === "function") {
        errorCallback(error)
      }
      callback([])
    }
  )

  return unsubscribe
}
