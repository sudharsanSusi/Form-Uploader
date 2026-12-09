import { useState } from 'react'

const PAGE_SIZE = 10

const DEFAULT_COLUMNS = [
  'Customer ID',
  'Customer Name',
  'Gender',
  'Profile',
  'Contact No',
  'Status ( Disposition )',
  'Remarks',
  'Follow up Date',
  'FTC EMP ID',
]

export default function CallingDataTable({
  title = 'FTC Calling Data Table',
  defaultColumns = DEFAULT_COLUMNS,
  tableData,
  rowResults = {},
  isLoading,
}) {
  const [page, setPage] = useState(1)

  const headers =
    tableData?.headers?.length > 0 ? tableData.headers : defaultColumns
  const rows = tableData?.rows ?? []
  const sheetName = tableData?.sheetName ?? ''

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const startIndex = (safePage - 1) * PAGE_SIZE
  const visibleRows = rows.slice(startIndex, startIndex + PAGE_SIZE)

  return (
    <section className="data-table-card" aria-label={title}>
      <div className="data-table-header">
        <div className="data-table-title-group">
          <h2 className="data-table-title">{title}</h2>
          {sheetName && <span className="data-table-sheet">{sheetName}</span>}
        </div>
        <span className="data-table-meta">
          {isLoading ? (
            'Loading rows...'
          ) : (
            <>
              {rows.length} {rows.length === 1 ? 'row' : 'rows'} &middot;{' '}
              {headers.length} {headers.length === 1 ? 'column' : 'columns'}
            </>
          )}
        </span>
      </div>

      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th className="row-num-col">#</th>
              <th className="response-id-col">Response ID</th>
              {headers.map((header, colIndex) => (
                <th key={colIndex}>{header || `Column ${colIndex + 1}`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: PAGE_SIZE }, (_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} aria-hidden="true">
                  <td className="row-num-col">
                    <span className="skeleton skeleton-cell-sm" />
                  </td>
                  <td className="response-id-col">
                    <span className="skeleton skeleton-cell-sm" />
                  </td>
                  {headers.map((_, colIndex) => (
                    <td key={colIndex}>
                      <span className="skeleton skeleton-cell" />
                    </td>
                  ))}
                </tr>
              ))
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={headers.length + 2} className="data-table-no-rows">
                  {tableData
                    ? 'The uploaded sheet has no data rows.'
                    : 'No data yet. Upload an Excel file above to populate records.'}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, rowOffset) => {
                const rowIndex = startIndex + rowOffset
                const rowNumber = rowIndex + 1
                const rowResult = rowResults[rowIndex]
                return (
                  <tr key={rowNumber}>
                    <td className="row-num-col">{rowNumber}</td>
                    <td className="response-id-col">
                      {rowResult?.status === 'success' ? (
                        <span className="row-id-badge success">
                          {rowResult.id !== null && rowResult.id !== undefined
                            ? `#${rowResult.id}`
                            : 'Submitted'}
                        </span>
                      ) : rowResult?.status === 'error' ? (
                        <span
                          className="row-id-badge error"
                          title={rowResult.error || 'Upload failed'}
                        >
                          Failed
                        </span>
                      ) : (
                        <span className="row-id-empty">&mdash;</span>
                      )}
                    </td>
                    {headers.map((_, colIndex) => (
                      <td key={colIndex}>{String(row[colIndex] ?? '')}</td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="data-table-pagination">
          <span className="pagination-info">
            Showing {startIndex + 1}&ndash;
            {Math.min(startIndex + PAGE_SIZE, rows.length)} of {rows.length}
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="pagination-btn"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
            >
              Previous
            </button>
            <span className="pagination-page">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              className="pagination-btn"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
