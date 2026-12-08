export default function ColumnMapping({
  targetColumns,
  excelHeaders,
  mapping,
  onMappingChange,
  disabled,
  isLoading,
}) {
  const hasFile = excelHeaders.length > 0
  const mappedCount = targetColumns.filter((col) => Boolean(mapping[col])).length

  return (
    <section className="mapping-card" aria-label="Column Mapping">
      <div className="mapping-header">
        <div>
          <h2 className="mapping-title">2. Column Mapping</h2>
          <p className="mapping-subtitle">
            Map uploaded Excel columns to target fields.
          </p>
        </div>
        {targetColumns.length > 0 && (
          <span className="mapping-badge">
            {isLoading
              ? 'Mapping...'
              : `${mappedCount} / ${targetColumns.length} mapped`}
          </span>
        )}
      </div>

      {targetColumns.length === 0 ? (
        <div className="mapping-empty">
          No target columns configured for this section yet.
        </div>
      ) : isLoading ? (
        <div className="mapping-list" aria-busy="true" aria-label="Loading column mapping">
          {targetColumns.map((targetCol) => (
            <div key={targetCol} className="mapping-row">
              <span className="skeleton skeleton-label" />
              <span className="mapping-arrow" aria-hidden="true">
                &rarr;
              </span>
              <span className="skeleton skeleton-select" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mapping-list">
          {targetColumns.map((targetCol) => {
            const selectedValue = mapping[targetCol] ?? ''
            return (
              <div key={targetCol} className="mapping-row">
                <label className="mapping-target-label" htmlFor={`map-${targetCol}`}>
                  {targetCol}
                </label>
                <span className="mapping-arrow" aria-hidden="true">
                  &rarr;
                </span>
                <select
                  id={`map-${targetCol}`}
                  className="mapping-select"
                  value={selectedValue}
                  disabled={disabled || !hasFile}
                  onChange={(event) => onMappingChange(targetCol, event.target.value)}
                >
                  <option value="">
                    {hasFile ? '-- Not Mapped --' : 'Upload file first'}
                  </option>
                  {excelHeaders.map((header, index) => (
                    <option key={`${header}-${index}`} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
