/**
 * DataTable.jsx — Generic sortable data table with empty state support.
 * Renders a table with optional loading skeleton rows.
 */
import { SkeletonRow } from "./SkeletonLoader"
import { HiOutlineInbox } from "react-icons/hi2"

/**
 * @param {object}   props
 * @param {string[]} props.columns    - Column header labels.
 * @param {Array}    props.data       - Array of row data.
 * @param {function} props.renderRow  - (row, index) => <tr> element.
 * @param {boolean}  [props.loading=false]    - Show skeleton rows when true.
 * @param {number}   [props.skeletonCols=5]   - Number of skeleton columns.
 * @param {number}   [props.skeletonRows=8]   - Number of skeleton rows.
 * @param {string}   [props.emptyText="No data yet"] - Empty state message.
 */
export default function DataTable({
  columns,
  data,
  renderRow,
  loading = false,
  skeletonCols = 5,
  skeletonRows = 8,
  emptyText = "No data yet",
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {columns.map((col) => (
              <th
                key={col}
                className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider"
                style={{ color: "#9A9A9A" }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: skeletonRows }).map((_, i) => (
              <SkeletonRow key={i} cols={skeletonCols} />
            ))
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <HiOutlineInbox size={36} style={{ color: "#A8E63C", opacity: 0.6 }} />
                  <p style={{ color: "#9A9A9A" }}>{emptyText}</p>
                </div>
              </td>
            </tr>
          ) : (
            data.map((row, index) => renderRow(row, index))
          )}
        </tbody>
      </table>
    </div>
  )
}
