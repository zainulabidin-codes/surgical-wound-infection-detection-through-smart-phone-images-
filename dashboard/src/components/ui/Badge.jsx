/**
 * Badge.jsx — Semantic status badge component.
 * Maps prediction risk levels and user statuses to styled pills.
 */

const BADGE_STYLES = {
  infected: {
    bg: "rgba(245, 130, 31, 0.15)",
    border: "1px solid rgba(245, 130, 31, 0.4)",
    color: "#F5821F",
    label: "Infected",
  },
  healthy: {
    bg: "rgba(168, 230, 60, 0.15)",
    border: "1px solid rgba(168, 230, 60, 0.4)",
    color: "#A8E63C",
    label: "Healthy",
  },
  active: {
    bg: "rgba(168, 230, 60, 0.15)",
    border: "1px solid rgba(168, 230, 60, 0.4)",
    color: "#A8E63C",
    label: "Active",
  },
  disabled: {
    bg: "rgba(239, 68, 68, 0.15)",
    border: "1px solid rgba(239, 68, 68, 0.4)",
    color: "#ef4444",
    label: "Disabled",
  },
}

/**
 * @param {object} props
 * @param {"infected"|"healthy"|"active"|"disabled"} props.type - Badge variant.
 * @param {string} [props.className=""] - Optional additional classes.
 */
export default function Badge({ type, className = "" }) {
  const style = BADGE_STYLES[type] || BADGE_STYLES.healthy

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide ${className}`}
      style={{
        backgroundColor: style.bg,
        border: style.border,
        color: style.color,
      }}
    >
      {style.label}
    </span>
  )
}
