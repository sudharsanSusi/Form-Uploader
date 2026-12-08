export default function UploadProgressBar({
  hasFile,
  isFormConnected,
  rowCount,
  processedCount,
  failedCount,
  progress,
  isSubmitting,
  isCompleted,
  errorMessage,
  onUploadClick,
}) {
  const isDisabled = !hasFile || rowCount === 0 || isSubmitting
  const totalRows = hasFile ? rowCount : 0
  const doneRows = processedCount
  const balanceRows = Math.max(0, totalRows - doneRows)
  const successCount = Math.max(0, doneRows - failedCount)

  let statusText = 'Select an Excel file to enable upload'
  if (isSubmitting) {
    statusText = `Uploading ${doneRows} of ${totalRows} records... (${progress}%)`
  } else if (isCompleted) {
    statusText =
      failedCount > 0
        ? `Finished: ${successCount} uploaded, ${failedCount} failed`
        : `Upload completed (${successCount} / ${totalRows} records)`
  } else if (hasFile) {
    if (!isFormConnected) {
      statusText = 'Form is not connected for this section'
    } else {
      statusText =
        totalRows > 0
          ? `Ready to upload ${totalRows} ${totalRows === 1 ? 'record' : 'records'}`
          : 'No data rows found in selected sheet'
    }
  }

  return (
    <section className="upload-action-bar" aria-label="Upload progress and action">
      <div className="progress-block">
        <div className="progress-meta">
          <div className="progress-status-group">
            <span className="progress-status">{statusText}</span>
            {errorMessage && (
              <span className="progress-error" role="alert">
                {errorMessage}
              </span>
            )}
          </div>
          <div className="progress-counts">
            <span className="progress-count-item">
              Total: <strong>{totalRows}</strong>
            </span>
            <span className="progress-count-item">
              Balance: <strong>{balanceRows}</strong>
            </span>
            {failedCount > 0 && (
              <span className="progress-count-item failed">
                Failed: <strong>{failedCount}</strong>
              </span>
            )}
            <span className="progress-percent">{progress}%</span>
          </div>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`progress-fill${isCompleted && failedCount === 0 ? ' complete' : ''}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        className="submit-upload-btn"
        disabled={isDisabled}
        onClick={onUploadClick}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        {isSubmitting
          ? 'Uploading...'
          : totalRows > 0
            ? `Upload ${totalRows} ${totalRows === 1 ? 'Record' : 'Records'}`
            : 'Upload'}
      </button>
    </section>
  )
}
