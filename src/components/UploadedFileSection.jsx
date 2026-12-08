function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function UploadedFileSection({
  tabLabel,
  file,
  sheetNames,
  selectedSheet,
  disabled,
  isLoading,
  onSheetChange,
}) {
  if (isLoading) {
    return (
      <section
        className="uploaded-file-section animate-enter"
        aria-label="Loading Uploaded File"
        aria-busy="true"
      >
        <div className="uploader-file-info">
          <div className="uploader-file-left">
            <span className="skeleton skeleton-badge" />
            <div className="uploader-file-details">
              <span className="skeleton skeleton-title" />
              <span className="skeleton skeleton-subtitle" />
            </div>
          </div>
          <span className="skeleton skeleton-pill" />
        </div>
        <div className="skeleton skeleton-banner" />
      </section>
    )
  }

  if (!file) return null

  const hasMultipleSheets = sheetNames.length > 1

  return (
    <section className="uploaded-file-section animate-enter" aria-label="Uploaded File">
      <div className="uploader-file-info">
        <div className="uploader-file-left">
          <div className="file-excel-badge" aria-hidden="true">
            X
          </div>
          <div className="uploader-file-details">
            <span className="uploader-file-name">{file.name}</span>
            <span className="uploader-file-size">
              {formatFileSize(file.size)}
              {sheetNames.length > 0 &&
                ` · ${sheetNames.length} ${sheetNames.length === 1 ? 'sheet' : 'sheets'}`}
            </span>
          </div>
        </div>

        {hasMultipleSheets && (
          <div className="uploader-file-actions">
            <div className="sheet-selector-group">
              <label className="sheet-selector-label" htmlFor="sheet-select">
                Sheet
              </label>
              <select
                id="sheet-select"
                className="sheet-selector-input"
                value={selectedSheet}
                disabled={disabled}
                onChange={(event) => onSheetChange(event.target.value)}
              >
                {sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="uploader-ready-banner" role="status">
        <span className="ready-check-icon" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <div>
          <p className="ready-title">File is ready for upload</p>
          <p className="ready-subtitle">
            Excel file selected for {tabLabel}
            {selectedSheet ? ` (Sheet: ${selectedSheet})` : ''}. Use Clear All to clear or switch tabs.
          </p>
        </div>
      </div>
    </section>
  )
}
