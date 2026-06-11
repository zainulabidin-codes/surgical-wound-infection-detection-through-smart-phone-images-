/**
 * predictionService.js — Firestore real-time operations for the "predictions" collection.
 * Timestamps are ISO strings — always parse with new Date(timestamp).
 * riskLevel is exactly "infected" | "healthy" — no other values assumed.
 * imageUri is a local device path — never displayed in the dashboard.
 */
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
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
 * Results are sorted by timestamp descending in JavaScript
 * (since timestamp is an ISO string, not a Firestore Timestamp).
 *
 * @param {function} callback - Called with sorted predictions array.
 * @returns {function} Unsubscribe function.
 */
export function getPredictionsRealtime(callback) {
  const predictionsRef = collection(db, PREDICTIONS_COLLECTION)

  const unsubscribe = onSnapshot(
    predictionsRef,
    (snapshot) => {
      const predictions = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }))
      callback(sortByTimestampDesc(predictions))
    },
    (error) => {
      console.error("[predictionService] onSnapshot error:", error)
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
 * Internally uses getPredictionsRealtime and slices the result.
 * @param {number} limitCount - Maximum number of predictions to return.
 * @param {function} callback - Called with sliced predictions array.
 * @returns {function} Unsubscribe function.
 */
export function getRecentPredictions(limitCount, callback) {
  return getPredictionsRealtime((predictions) => {
    callback(predictions.slice(0, limitCount))
  })
}
