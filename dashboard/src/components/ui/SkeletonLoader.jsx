/**
 * SkeletonLoader.jsx — Animated placeholder for loading states.
 * Uses CSS pulse animation to indicate content is loading.
 */

/**
 * @param {object} props
 * @param {string} [props.width="100%"]      - Width of the skeleton block.
 * @param {string} [props.height="16px"]     - Height of the skeleton block.
 * @param {string} [props.borderRadius="6px"] - Border radius.
 * @param {string} [props.className=""]      - Additional Tailwind classes.
 */
export default function SkeletonLoader({
  width = "100%",
  height = "16px",
  borderRadius = "6px",
  className = "",
}) {
  return (
    <div
      className={`skeleton-pulse ${className}`}
      style={{
        width,
        height,
        borderRadius,
        backgroundColor: "#2E2E2E",
        display: "block",
      }}
    />
  )
}

/**
 * SkeletonRow — A full table row skeleton with multiple columns.
 * @param {number} cols - Number of skeleton cells to render.
 */
export function SkeletonRow({ cols = 5 }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <SkeletonLoader height="14px" borderRadius="4px" />
        </td>
      ))}
    </tr>
  )
}

/**
 * SkeletonCard — A card-shaped skeleton for stat cards or chart placeholders.
 */
export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`skeleton-pulse rounded-xl ${className}`}
      style={{ backgroundColor: "#242424", minHeight: 120 }}
    />
  )
}
