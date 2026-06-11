/**
 * StatsCard.jsx — A KPI metric card with icon, title, and value.
 * Shows a SkeletonLoader while data is loading.
 */
import SkeletonLoader from "./SkeletonLoader"

/**
 * @param {object}   props
 * @param {string}   props.title   - Card label (e.g. "Total Users").
 * @param {string|number} props.value - The metric to display.
 * @param {React.ReactNode} props.icon - React icon component.
 * @param {string}   props.color   - Hex color for icon + accent.
 * @param {boolean}  [props.loading=false] - Show skeleton while true.
 * @param {string}   [props.subtitle=""]  - Optional small subtitle text.
 */
export default function StatsCard({
  title,
  value,
  icon: Icon,
  color,
  loading = false,
  subtitle = "",
}) {
  return (
    <div
      className="rounded-xl p-5 flex items-center gap-4 fade-in"
      style={{
        backgroundColor: "#242424",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {/* Icon circle */}
      <div
        className="flex-shrink-0 rounded-xl w-12 h-12 flex items-center justify-center"
        style={{ backgroundColor: `${color}18` }}
      >
        {Icon && <Icon size={22} style={{ color }} />}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "#9A9A9A" }}>
          {title}
        </p>
        {loading ? (
          <div className="mt-1.5">
            <SkeletonLoader height="28px" width="60%" borderRadius="6px" />
          </div>
        ) : (
          <p className="text-2xl font-bold text-white mt-0.5 truncate">{value}</p>
        )}
        {subtitle && !loading && (
          <p className="text-xs mt-0.5" style={{ color: "#9A9A9A" }}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Subtle colored accent bar on the right */}
      <div
        className="self-stretch w-1 rounded-full flex-shrink-0"
        style={{ backgroundColor: `${color}40` }}
      />
    </div>
  )
}
