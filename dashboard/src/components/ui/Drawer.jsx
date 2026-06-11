/**
 * Drawer.jsx — Right-side slide-in panel for detail views.
 * Slides in from the right using CSS animation.
 * Closes on overlay click, X button, or Escape key.
 */
import { useEffect } from "react"
import { HiXMark } from "react-icons/hi2"

/**
 * @param {object}  props
 * @param {boolean} props.isOpen   - Controls visibility.
 * @param {function} props.onClose - Called when user dismisses the drawer.
 * @param {string}  props.title    - Drawer header title.
 * @param {React.ReactNode} props.children - Drawer body content.
 */
export default function Drawer({ isOpen, onClose, title, children }) {
  // Escape key closes drawer
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [isOpen, onClose])

  // Prevent body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ backgroundColor: "rgba(0,0,0,0.6)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Drawer panel */}
      <div
        className="relative h-full flex flex-col slide-in-right"
        style={{
          width: "min(420px, 100vw)",
          backgroundColor: "#242424",
          borderLeft: "1px solid rgba(255,255,255,0.08)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition-colors hover:bg-white/10"
            aria-label="Close drawer"
          >
            <HiXMark size={20} style={{ color: "#9A9A9A" }} />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
