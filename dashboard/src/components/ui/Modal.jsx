/**
 * Modal.jsx — Centered dialog overlay for confirmations and detail views.
 * Closes on overlay click or pressing the X button.
 * Includes focus management and focus trapping for accessibility.
 */
import { useEffect, useRef } from "react"
import { HiXMark } from "react-icons/hi2"

/**
 * @param {object}  props
 * @param {boolean} props.isOpen   - Controls visibility.
 * @param {function} props.onClose - Called when user dismisses the modal.
 * @param {string}  props.title    - Modal header title.
 * @param {React.ReactNode} props.children - Modal body content.
 * @param {string}  [props.maxWidth="max-w-lg"] - Tailwind max-width class.
 */
export default function Modal({ isOpen, onClose, title, children, maxWidth = "max-w-lg" }) {
  const modalRef = useRef(null)
  const previousFocusRef = useRef(null)

  // Get all focusable elements
  const getFocusableElements = () => {
    if (!modalRef.current) return []
    const focusableSelectors = [
      'button',
      '[href]',
      'input',
      'select',
      'textarea',
      '[tabindex]:not([tabindex="-1"])',
    ].join(',')
    return Array.from(modalRef.current.querySelectorAll(focusableSelectors))
  }

  // Focus trap and management
  useEffect(() => {
    if (!isOpen) return

    const previouslyFocusedElement = document.activeElement
    previousFocusRef.current = previouslyFocusedElement

    // Set initial focus to first focusable element (usually the close button)
    const focusableElements = getFocusableElements()
    if (focusableElements.length > 0) {
      focusableElements[0].focus()
    }

    const handleKeyDown = (e) => {
      if (e.key !== 'Tab') return

      const focusableElements = getFocusableElements()
      if (focusableElements.length === 0) return

      const activeElement = document.activeElement
      const focusedIndex = focusableElements.indexOf(activeElement)

      if (e.shiftKey) {
        // Shift+Tab: move focus backward, trap at the end
        if (focusedIndex <= 0) {
          e.preventDefault()
          focusableElements[focusableElements.length - 1].focus()
        }
      } else {
        // Tab: move focus forward, trap at the start
        if (focusedIndex >= focusableElements.length - 1) {
          e.preventDefault()
          focusableElements[0].focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocusedElement instanceof HTMLElement) {
        previouslyFocusedElement.focus()
      }
    }
  }, [isOpen])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [isOpen, onClose])

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : ""
    return () => { document.body.style.overflow = "" }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Modal card — stop click propagation so clicking inside doesn't close */}
      <div
        ref={modalRef}
        className={`relative w-full ${maxWidth} rounded-2xl shadow-2xl fade-in`}
        style={{
          backgroundColor: "#242424",
          border: "1px solid rgba(255,255,255,0.08)",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 transition-colors hover:bg-white/10"
            aria-label="Close modal"
          >
            <HiXMark size={20} style={{ color: "#9A9A9A" }} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}
