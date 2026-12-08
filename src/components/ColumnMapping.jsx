export const MANUAL_MAPPING_KEY = '__MANUAL__'

export default function ColumnMapping({
  targetColumns,
  excelHeaders,
  mapping,
  manualValues,
  onMappingChange,
  onManualValueChange,
  disabled,
  isLoading,
}) {
  const hasFile = excelHeaders.length > 0
  const mappedCount = targetColumns.filter((col) => {
    const selected = mapping[col]
    if (!selected) return false
    if (selected === MANUAL_MAPPING_KEY) {
      return String(manualValues?.[col] ?? '').trim() !== ''
    }
    return true
  }).length

  return (
    <section className="mapping-card" aria-label="Column Mapping">
      <div className="mapping-header">
        <div>
          <h2 className="mapping-title">2. Column Mapping</h2>
          <p className="mapping-subtitle">
            Map uploaded Excel columns or enter a manual value for all rows.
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
            const isManual = selectedValue === MANUAL_MAPPING_KEY
            const manualValue = manualValues?.[targetCol] ?? ''

            return (
              <div key={targetCol} className="mapping-item">
                <div className="mapping-row">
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
                    {hasFile && (
                      <option value={MANUAL_MAPPING_KEY}>
                        -- Manual Entry (All Rows) --
                      </option>
                    )}
                    {excelHeaders.map((header, index) => (
                      <option key={`${header}-${index}`} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </div>

                {isManual && hasFile && (
                  <div className="mapping-manual-wrap">
                    <input
                      type="text"
                      className="mapping-manual-input"
                      aria-label={`Manual value for ${targetCol} (applied to all rows)`}
                      placeholder={`Enter ${targetCol} for all rows...`}
                      value={manualValue}
                      disabled={disabled}
                      onChange={(event) =>
                        onManualValueChange(targetCol, event.target.value)
                      }
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
