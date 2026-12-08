import { useRef, useState } from 'react'

const EXCEL_ACCEPT =
  '.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
const EXCEL_EXTENSIONS = ['.xlsx', '.xls']

function parseExcelInWorker(buffer) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL('../workers/excelParser.worker.js', import.meta.url),
      { type: 'module' }
    )

    worker.onmessage = (event) => {
      worker.terminate()
      if (event.data?.ok) {
        resolve(event.data.result)
      } else {
        reject(new Error(event.data?.error || 'Failed to parse Excel file.'))
      }
    }

    worker.onerror = () => {
      worker.terminate()
      reject(new Error('Failed to parse Excel file in background worker.'))
    }

    worker.postMessage({ buffer }, [buffer])
  })
}

function isExcelFile(file) {
  const name = file.name.toLowerCase()
  return EXCEL_EXTENSIONS.some((ext) => name.endsWith(ext))
}

export default function ExcelUploader({
  tabLabel,
  isUploading,
  onUploadStart,
  onUploadEnd,
  onFileSelect,
}) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState('')
  const [uploadingFileName, setUploadingFileName] = useState('')

  const handleFile = async (selectedFile) => {
    if (!selectedFile || isUploading) return

    if (!isExcelFile(selectedFile)) {
      setError('Only Excel files (.xlsx, .xls) are allowed.')
      return
    }

    setError('')
    setUploadingFileName(selectedFile.name)
    onUploadStart()

    try {
      const buffer = await selectedFile.arrayBuffer()
      const [parsedData] = await Promise.all([
        parseExcelInWorker(buffer),
        new Promise((resolve) => setTimeout(resolve, 350)),
      ])
      onFileSelect(selectedFile, parsedData)
    } catch {
      setError('Failed to read the Excel file. Please try again.')
    } finally {
      setUploadingFileName('')
      onUploadEnd()
    }
  }

  const handleInputChange = (event) => {
    const selectedFile = event.target.files?.[0]
    event.target.value = ''
    void handleFile(selectedFile)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    if (!isUploading) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    if (isUploading) return
    const droppedFile = event.dataTransfer.files?.[0]
    void handleFile(droppedFile)
  }

  return (
    <section className="uploader-card" aria-label="File Upload">
      <div className="uploader-section-header">
        <h2 className="mapping-title">1. File Upload</h2>
        <p className="mapping-subtitle">Select or drop an Excel file (.xlsx, .xls).</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={EXCEL_ACCEPT}
        disabled={isUploading}
        className="uploader-input"
        aria-label={`Upload Excel file for ${tabLabel}`}
        onChange={handleInputChange}
      />

      <div
        role="button"
        tabIndex={isUploading ? -1 : 0}
        aria-disabled={isUploading || undefined}
        className={`uploader-dropzone${isDragging ? ' dragging' : ''}${isUploading ? ' uploading' : ''}`}
        onClick={() => {
          if (!isUploading) {
            inputRef.current?.click()
          }
        }}
        onKeyDown={(event) => {
          if (!isUploading && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="uploader-dropzone-content">
          <div className="uploader-icon" aria-hidden="true">
            {isUploading ? (
              <span className="uploader-spinner" />
            ) : (
              <svg
                width="44"
                height="44"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                <path d="M12 12v9" />
                <path d="m8 16 4-4 4 4" />
              </svg>
            )}
          </div>

          <p className="uploader-title">
            {isUploading ? `Uploading ${uploadingFileName}...` : 'Drag & drop your file here'}
          </p>

          {!isUploading && (
            <>
              <span className="uploader-or">or</span>
              <span className="uploader-choose-btn">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                Choose File
              </span>
            </>
          )}

          <p className="uploader-hint">
            {isUploading
              ? 'Other tabs are disabled until upload finishes'
              : 'Supported formats: .xlsx, .xls'}
          </p>
        </div>

        <div className="uploader-xlsx-graphic" aria-hidden="true">
          <div className="xlsx-sheet-back" />
          <div className="xlsx-sheet-front">
            <div className="xlsx-badge-x">X</div>
            <div className="xlsx-lines">
              <span />
              <span />
              <span />
            </div>
            <div className="xlsx-label">XLSX</div>
          </div>
        </div>
      </div>

      {error && (
        <p className="uploader-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
