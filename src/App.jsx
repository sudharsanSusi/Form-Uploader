import { useEffect, useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import ExcelUploader from './components/ExcelUploader'
import ColumnMapping, { MANUAL_MAPPING_KEY } from './components/ColumnMapping'
import UploadedFileSection from './components/UploadedFileSection'
import CallingDataTable from './components/CallingDataTable'
import UploadProgressBar from './components/UploadProgressBar'
import ErrorPage from './components/ErrorPage'
import { FORMS_CONFIG, submitFormRecord } from './config/formsConfig'
import './App.css'

const TABS = [
  { id: 'ftc-calling-data', label: 'FTC Calling Data', icon: 'calling' },
  { id: 'ftc-pipeline', label: 'FTC Pipeline', icon: 'pipeline' },
  { id: 'rrpl-visit', label: 'RRPL Visit', icon: 'visit' },
]

const FTC_CALLING_COLUMNS = [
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

const FTC_PIPELINE_COLUMNS = [
  'Sourcing Emp Name',
  'Sourcing Emp Category',
  'Customer Name',
  'Branch Name',
  'Mobile No',
  'Offer Amount',
  'B2C OR Customer ID',
  'SM Name',
  'ASM Name',
  'Profile',
  'Product',
  'Appt Time',
]

const RRPL_VISIT_COLUMNS = [
  'Location name',
  'Customer name',
  'B2C IF - Y',
  'Profile',
  'Nature of work',
  'Status (Disposition)',
  'Remark',
  'Follow up Date',
  'Visting person name - FTCE /SM/ASSC',
  'ABSM',
  'ASM',
  'RSM',
]

const EMPTY_ARRAY = []
const EMPTY_OBJECT = {}

const TARGET_COLUMNS_BY_TAB = {
  'ftc-calling-data': FTC_CALLING_COLUMNS,
  'ftc-pipeline': FTC_PIPELINE_COLUMNS,
  'rrpl-visit': RRPL_VISIT_COLUMNS,
}

const COLUMN_ALIASES = {
  customerid: ['custid', 'custno', 'clientid', 'leadid', 'id'],
  customername: ['custname', 'clientname', 'fullname', 'name'],
  gender: ['sex', 'gen'],
  profile: ['customerprofile', 'occupation', 'segment', 'category'],
  contactno: [
    'contact',
    'contactnumber',
    'phone',
    'phoneno',
    'phonenumber',
    'mobile',
    'mobileno',
    'mobilenumber',
    'cell',
  ],
  statusdisposition: [
    'status',
    'disposition',
    'callstatus',
    'calldisposition',
    'dispositionstatus',
  ],
  remarks: ['remark', 'comment', 'comments', 'note', 'notes', 'feedback'],
  followupdate: [
    'followup',
    'nextfollowup',
    'nextfollowupdate',
    'callbackdate',
    'reminderdate',
  ],
  ftcempid: ['empid', 'employeeid', 'ftcemp', 'ftcid', 'agentid', 'staffid'],
  sourcingempname: ['sourcingemp', 'empname', 'employeename', 'sourcername'],
  sourcingempcategory: [
    'empcategory',
    'employeecategory',
    'sourcingcategory',
    'category',
  ],
  branchname: ['branch', 'branchcode'],
  mobileno: [
    'mobile',
    'mobilenumber',
    'contact',
    'contactno',
    'phone',
    'phoneno',
    'phonenumber',
  ],
  offeramount: ['offer', 'amount', 'loanamount'],
  b2corcustomerid: ['b2c', 'b2cid', 'customerid', 'custid'],
  smname: ['sm', 'salesmanager'],
  asmname: ['asm', 'areasalesmanager'],
  product: ['productname', 'prod'],
  appttime: ['appointmenttime', 'apptime', 'appointment', 'time'],
  locationname: ['location', 'branch', 'branchname', 'city', 'place'],
  b2cify: ['b2c', 'b2cif', 'isb2c'],
  natureofwork: ['worknature', 'occupation', 'business', 'work'],
  remark: ['remarks', 'comment', 'comments', 'note', 'notes', 'feedback'],
  vistingpersonnameftcesmassc: [
    'visitingpersonname',
    'visitingperson',
    'vistingperson',
    'personname',
    'visitorname',
    'ftce',
  ],
  absm: ['absmname'],
  asm: ['asmname', 'areasalesmanager'],
  rsm: ['rsmname', 'regionalsalesmanager'],
}

function compactColName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function tokenizeColName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function findBestHeaderMatch(target, excelHeaders, usedHeaders) {
  const compactTarget = compactColName(target)
  const available = excelHeaders.filter((h) => !usedHeaders.has(h))

  // 1. Exact compact match (ignores case, spaces, underscores, punctuation)
  const exact = available.find((h) => compactColName(h) === compactTarget)
  if (exact) return exact

  // 2. Known alias match
  const aliases = COLUMN_ALIASES[compactTarget] ?? []
  for (const alias of aliases) {
    const aliasMatch = available.find((h) => compactColName(h) === alias)
    if (aliasMatch) return aliasMatch
  }

  // 3. Partial / token overlap guess
  const targetTokens = tokenizeColName(target)
  let bestHeader = ''
  let bestScore = 0

  for (const header of available) {
    const compactHeader = compactColName(header)
    if (!compactHeader) continue

    let score = 0
    if (
      compactHeader.includes(compactTarget) ||
      compactTarget.includes(compactHeader)
    ) {
      score += 2
    }

    const headerTokens = tokenizeColName(header)
    for (const token of targetTokens) {
      if (headerTokens.includes(token)) {
        score += 1
      }
    }

    if (score > bestScore) {
      bestScore = score
      bestHeader = header
    }
  }

  return bestScore > 0 ? bestHeader : ''
}

function autoMapColumns(targetColumns, excelHeaders) {
  const mapping = {}
  const usedHeaders = new Set()

  // First pass: lock in exact matches so they aren't stolen by fuzzy guesses
  for (const target of targetColumns) {
    const compactTarget = compactColName(target)
    const exact = excelHeaders.find(
      (h) => !usedHeaders.has(h) && compactColName(h) === compactTarget
    )
    if (exact) {
      mapping[target] = exact
      usedHeaders.add(exact)
    }
  }

  // Second pass: guess remaining columns using aliases and token similarity
  for (const target of targetColumns) {
    if (mapping[target]) continue
    const guess = findBestHeaderMatch(target, excelHeaders, usedHeaders)
    mapping[target] = guess
    if (guess) {
      usedHeaders.add(guess)
    }
  }

  return mapping
}

function normalizeGenderValue(rawValue) {
  const trimmed = String(rawValue ?? '').trim()
  const upper = trimmed.toUpperCase()
  if (upper === 'F' || upper === 'FEMALE') return 'Female'
  if (upper === 'M' || upper === 'MALE') return 'Male'
  return rawValue
}

function buildMappedTableData(targetColumns, rawTableData, mapping, manualValues) {
  if (!rawTableData || targetColumns.length === 0) {
    return rawTableData
  }

  const headerIndexMap = new Map()
  rawTableData.headers.forEach((header, index) => {
    if (!headerIndexMap.has(header)) {
      headerIndexMap.set(header, index)
    }
  })

  const mappedRows = rawTableData.rows.map((row) =>
    targetColumns.map((targetCol) => {
      const mappedHeader = mapping[targetCol]
      let value = ''
      if (mappedHeader === MANUAL_MAPPING_KEY) {
        value = manualValues?.[targetCol] ?? ''
      } else if (mappedHeader) {
        const colIndex = headerIndexMap.get(mappedHeader)
        value = colIndex !== undefined ? row[colIndex] ?? '' : ''
      }

      if (targetCol.trim().toLowerCase() === 'gender') {
        return normalizeGenderValue(value)
      }
      return value
    })
  )

  return {
    sheetName: rawTableData.sheetName,
    headers: targetColumns,
    rows: mappedRows,
  }
}

function downloadExcelTemplate(tabLabel, columns) {
  if (!columns || columns.length === 0) return

  const worksheet = XLSX.utils.aoa_to_sheet([columns])
  const workbook = XLSX.utils.book_new()
  const sheetName = tabLabel.slice(0, 31)
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)

  const fileName = `${tabLabel.replace(/\s+/g, '_')}_Template.xlsx`
  XLSX.writeFile(workbook, fileName)
}

function playCompletionTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99]

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const start = now + idx * 0.09
      const duration = 0.25

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration)

      osc.connect(gain)
      gain.connect(ctx.destination)

      osc.start(start)
      osc.stop(start + duration)
    })

    setTimeout(() => {
      void ctx.close().catch(() => {})
    }, 600)
  } catch {
    // Ignore audio errors when Web Audio is unavailable or blocked
  }
}

function TabIcon({ type }) {
  if (type === 'calling') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    )
  }

  if (type === 'pipeline') {
    return (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    )
  }

  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

function App() {
  const [currentPath, setCurrentPath] = useState(() => window.location.pathname)
  const [activeTab, setActiveTab] = useState(TABS[0].id)
  const [filesByTab, setFilesByTab] = useState({})
  const [workbookByTab, setWorkbookByTab] = useState({})
  const [mappingByTab, setMappingByTab] = useState({})
  const [manualValuesByTab, setManualValuesByTab] = useState({})
  const [uploadingTabId, setUploadingTabId] = useState(null)
  const [submittingTabId, setSubmittingTabId] = useState(null)
  const [uploadProgressByTab, setUploadProgressByTab] = useState({})
  const [processedByTab, setProcessedByTab] = useState({})
  const [failedByTab, setFailedByTab] = useState({})
  const [rowResultsByTab, setRowResultsByTab] = useState({})
  const [uploadErrorByTab, setUploadErrorByTab] = useState({})
  const [completedByTab, setCompletedByTab] = useState({})
  const [resetVersion, setResetVersion] = useState(0)
  const cancelUploadRef = useRef(false)

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname)
    }
    window.addEventListener('popstate', handlePopState)
    return () => {
      cancelUploadRef.current = true
      window.removeEventListener('popstate', handlePopState)
    }
  }, [])

  const currentTab = TABS.find((tab) => tab.id === activeTab) ?? TABS[0]
  const isAnyUploading = uploadingTabId !== null || submittingTabId !== null
  const hasAnyFiles = Object.keys(filesByTab).length > 0
  const lockOtherTabs = isAnyUploading || hasAnyFiles

  const currentTargetColumns = TARGET_COLUMNS_BY_TAB[currentTab.id] ?? EMPTY_ARRAY
  const currentWorkbook = workbookByTab[currentTab.id] ?? null
  const currentSheetNames = currentWorkbook?.sheetNames ?? EMPTY_ARRAY
  const currentSelectedSheet = currentWorkbook?.selectedSheet ?? ''
  const currentRawTableData =
    (currentSelectedSheet && currentWorkbook?.sheetsByName?.[currentSelectedSheet]) ||
    null
  const currentMapping = mappingByTab[currentTab.id] ?? EMPTY_OBJECT
  const currentManualValues = manualValuesByTab[currentTab.id] ?? EMPTY_OBJECT
  const currentRowResults = rowResultsByTab[currentTab.id] ?? EMPTY_OBJECT
  const currentFormConfig = FORMS_CONFIG[currentTab.id] ?? null
  const isFormConnected = Boolean(currentFormConfig)
  const currentFormUrl = currentFormConfig?.formUrl ?? ''
  const isUnderDevelopment =
    currentTab.id === 'ftc-pipeline' || currentTab.id === 'rrpl-visit'
  const currentMappedTableData = useMemo(
    () =>
      buildMappedTableData(
        currentTargetColumns,
        currentRawTableData,
        currentMapping,
        currentManualValues
      ),
    [
      currentTargetColumns,
      currentRawTableData,
      currentMapping,
      currentManualValues,
    ]
  )

  const handleKeyDown = (event, index) => {
    if (lockOtherTabs) return

    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault()
      setActiveTab(TABS[(index + 1) % TABS.length].id)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault()
      setActiveTab(TABS[(index - 1 + TABS.length) % TABS.length].id)
    }
  }

  const handleFileSelect = (tabId, file, parsedWorkbook) => {
    setFilesByTab((prev) => ({ ...prev, [tabId]: file }))
    setManualValuesByTab((prev) => ({ ...prev, [tabId]: {} }))
    setUploadProgressByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setProcessedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setFailedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setRowResultsByTab((prev) => ({ ...prev, [tabId]: {} }))
    setUploadErrorByTab((prev) => ({ ...prev, [tabId]: '' }))
    setCompletedByTab((prev) => ({ ...prev, [tabId]: false }))
    if (parsedWorkbook) {
      setWorkbookByTab((prev) => ({ ...prev, [tabId]: parsedWorkbook }))
      const targetCols = TARGET_COLUMNS_BY_TAB[tabId] ?? []
      const initialSheet = parsedWorkbook.selectedSheet
      const initialHeaders =
        parsedWorkbook.sheetsByName?.[initialSheet]?.headers ?? []
      setMappingByTab((prev) => ({
        ...prev,
        [tabId]: autoMapColumns(targetCols, initialHeaders),
      }))
    }
  }

  const handleSheetChange = (tabId, sheetName) => {
    const workbook = workbookByTab[tabId]
    if (!workbook) return

    setWorkbookByTab((prev) => ({
      ...prev,
      [tabId]: {
        ...workbook,
        selectedSheet: sheetName,
      },
    }))

    const targetCols = TARGET_COLUMNS_BY_TAB[tabId] ?? []
    const nextHeaders = workbook.sheetsByName?.[sheetName]?.headers ?? []
    setMappingByTab((prev) => ({
      ...prev,
      [tabId]: autoMapColumns(targetCols, nextHeaders),
    }))
    setManualValuesByTab((prev) => ({ ...prev, [tabId]: {} }))
    setUploadProgressByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setProcessedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setFailedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setRowResultsByTab((prev) => ({ ...prev, [tabId]: {} }))
    setUploadErrorByTab((prev) => ({ ...prev, [tabId]: '' }))
    setCompletedByTab((prev) => ({ ...prev, [tabId]: false }))
  }

  const handleMappingChange = (tabId, targetColumn, excelHeader) => {
    setMappingByTab((prev) => ({
      ...prev,
      [tabId]: {
        ...(prev[tabId] ?? {}),
        [targetColumn]: excelHeader,
      },
    }))
    setUploadErrorByTab((prev) => ({ ...prev, [tabId]: '' }))
  }

  const handleManualValueChange = (tabId, targetColumn, value) => {
    setManualValuesByTab((prev) => ({
      ...prev,
      [tabId]: {
        ...(prev[tabId] ?? {}),
        [targetColumn]: value,
      },
    }))
    setUploadErrorByTab((prev) => ({ ...prev, [tabId]: '' }))
  }

  const handleClearAll = () => {
    if (isAnyUploading) return
    cancelUploadRef.current = true
    setFilesByTab({})
    setWorkbookByTab({})
    setMappingByTab({})
    setManualValuesByTab({})
    setUploadProgressByTab({})
    setProcessedByTab({})
    setFailedByTab({})
    setRowResultsByTab({})
    setUploadErrorByTab({})
    setCompletedByTab({})
    setResetVersion((prev) => prev + 1)
  }

  const handleFinalUpload = async (tabId) => {
    const rows = currentMappedTableData?.rows ?? []
    if (!filesByTab[tabId] || rows.length === 0 || isAnyUploading) {
      return
    }

    const formConfig = FORMS_CONFIG[tabId]
    if (!formConfig) {
      setUploadErrorByTab((prev) => ({
        ...prev,
        [tabId]: 'Validation failed: Form is not connected for this section.',
      }))
      return
    }

    const targetCols = TARGET_COLUMNS_BY_TAB[tabId] ?? []
    const mapping = mappingByTab[tabId] ?? {}
    const manualValues = manualValuesByTab[tabId] ?? {}
    const unmappedCols = targetCols.filter((col) => {
      const selected = mapping[col]
      if (!selected) return true
      if (selected === MANUAL_MAPPING_KEY) {
        return String(manualValues[col] ?? '').trim() === ''
      }
      return false
    })
    if (unmappedCols.length > 0) {
      setUploadErrorByTab((prev) => ({
        ...prev,
        [tabId]: `Please map all fields before uploading. Missing: ${unmappedCols.join(', ')}`,
      }))
      return
    }

    cancelUploadRef.current = false
    setSubmittingTabId(tabId)
    setCompletedByTab((prev) => ({ ...prev, [tabId]: false }))
    setUploadProgressByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setProcessedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setFailedByTab((prev) => ({ ...prev, [tabId]: 0 }))
    setRowResultsByTab((prev) => ({ ...prev, [tabId]: {} }))
    setUploadErrorByTab((prev) => ({ ...prev, [tabId]: '' }))

    let processed = 0
    let failed = 0
    let lastError = ''
    let stoppedEarly = false

    for (let i = 0; i < rows.length; i += 1) {
      if (cancelUploadRef.current) break

      const result = await submitFormRecord(formConfig, rows[i])
      if (!result.ok) {
        failed += 1
        lastError = result.error ?? `Row ${i + 1} failed`
        setRowResultsByTab((prev) => ({
          ...prev,
          [tabId]: {
            ...(prev[tabId] ?? {}),
            [i]: { status: 'error', error: lastError },
          },
        }))
      } else {
        setRowResultsByTab((prev) => ({
          ...prev,
          [tabId]: {
            ...(prev[tabId] ?? {}),
            [i]: { status: 'success', id: result.responseId },
          },
        }))
      }

      processed += 1
      const nextProgress = Math.round((processed / rows.length) * 100)

      setProcessedByTab((prev) => ({ ...prev, [tabId]: processed }))
      setFailedByTab((prev) => ({ ...prev, [tabId]: failed }))
      setUploadProgressByTab((prev) => ({ ...prev, [tabId]: nextProgress }))
      if (lastError) {
        setUploadErrorByTab((prev) => ({ ...prev, [tabId]: lastError }))
      }

      if (!result.ok && result.fatal) {
        stoppedEarly = true
        break
      }

      if (!result.ok && result.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 800))
      }
    }

    setSubmittingTabId(null)
    if (!cancelUploadRef.current) {
      setCompletedByTab((prev) => ({ ...prev, [tabId]: !stoppedEarly }))
      if (!stoppedEarly && failed < processed) {
        playCompletionTone()
      }
    }
  }

  const handleBackHome = () => {
    window.history.pushState({}, '', '/')
    setCurrentPath('/')
  }

  if (currentPath !== '/') {
    return (
      <ErrorPage code={404} path={currentPath} onBackHome={handleBackHome} />
    )
  }

  return (
    <div className="app-layout">
      <aside className="side-menu">
        <div className="side-menu-top">
          <div className="side-brand">
            <span className="side-brand-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                <path d="M12 12v9" />
                <path d="m8 16 4-4 4 4" />
              </svg>
            </span>
            <span className="side-brand-title">Form Uploader</span>
          </div>

          <nav
            className="side-menu-list"
            role="tablist"
            aria-orientation="vertical"
            aria-label="Home sections"
          >
            {TABS.map((tab, index) => {
              const isActive = tab.id === activeTab
              const isDisabled = lockOtherTabs && !isActive
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  disabled={isDisabled}
                  aria-selected={isActive}
                  aria-disabled={isDisabled || undefined}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isActive ? 0 : -1}
                  className={`side-menu-item${isActive ? ' active' : ''}`}
                  onClick={() => {
                    if (!isDisabled) {
                      setActiveTab(tab.id)
                    }
                  }}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  <TabIcon type={tab.icon} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="side-menu-footer">
          <button
            type="button"
            className="clear-all-btn"
            disabled={isAnyUploading || !hasAnyFiles}
            onClick={handleClearAll}
          >
            Clear All
          </button>
        </div>
      </aside>

      <main
        id={`panel-${currentTab.id}`}
        role="tabpanel"
        aria-labelledby={`tab-${currentTab.id}`}
        className={`tab-panel${isUnderDevelopment ? ' is-locked' : ''}`}
      >
        {isUnderDevelopment && (
          <div
            className="under-dev-overlay animate-enter"
            role="status"
            aria-live="polite"
          >
            <div className="under-dev-card">
              <div className="under-dev-icon" aria-hidden="true">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h2 className="under-dev-title">{currentTab.label}</h2>
              <p className="under-dev-message">
                Under development &mdash; it will be available as soon as possible.
              </p>
              <button
                type="button"
                className="under-dev-btn"
                onClick={() => setActiveTab('ftc-calling-data')}
              >
                Go to FTC Calling Data
              </button>
            </div>
          </div>
        )}

        <div key={currentTab.id} className="panel-container animate-enter">
          <header className="panel-header">
            <div className="panel-header-left">
              <div className="panel-header-icon" aria-hidden="true">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </div>
              <div>
                <h1 className="panel-title">{currentTab.label}</h1>
                <p className="tab-subtitle">
                  Upload Excel files (.xlsx, .xls) and map columns for {currentTab.label}.
                </p>
              </div>
            </div>

            <div className="panel-header-actions">
              <div
                className={`form-status-indicator ${isFormConnected ? 'connected' : 'disconnected'}`}
                role="status"
                aria-label={`Form connection status: ${isFormConnected ? 'Connected' : 'Not Connected'}`}
              >
                <span className="form-status-dot" aria-hidden="true" />
                <span>{isFormConnected ? 'Form Connected' : 'Form Not Connected'}</span>
              </div>

              <button
                type="button"
                className="open-form-btn"
                disabled={currentTargetColumns.length === 0}
                onClick={() =>
                  downloadExcelTemplate(currentTab.label, currentTargetColumns)
                }
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download Template
              </button>

              {currentFormUrl ? (
                <a
                  href={currentFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="open-form-btn"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  Open Form
                </a>
              ) : (
                <button type="button" className="open-form-btn" disabled>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                  Open Form
                </button>
              )}
            </div>
          </header>

          <div className="upload-sections-grid">
            <ExcelUploader
              key={`${currentTab.id}-${resetVersion}`}
              tabLabel={currentTab.label}
              isUploading={uploadingTabId === currentTab.id}
              onUploadStart={() => setUploadingTabId(currentTab.id)}
              onUploadEnd={() => setUploadingTabId(null)}
              onFileSelect={(file, parsedData) =>
                handleFileSelect(currentTab.id, file, parsedData)
              }
            />

            <ColumnMapping
              targetColumns={currentTargetColumns}
              excelHeaders={currentRawTableData?.headers ?? []}
              mapping={currentMapping}
              manualValues={currentManualValues}
              disabled={uploadingTabId === currentTab.id}
              isLoading={uploadingTabId === currentTab.id}
              onMappingChange={(targetCol, excelHeader) =>
                handleMappingChange(currentTab.id, targetCol, excelHeader)
              }
              onManualValueChange={(targetCol, value) =>
                handleManualValueChange(currentTab.id, targetCol, value)
              }
            />
          </div>

          <UploadedFileSection
            tabLabel={currentTab.label}
            file={filesByTab[currentTab.id] ?? null}
            sheetNames={currentSheetNames}
            selectedSheet={currentSelectedSheet}
            disabled={submittingTabId === currentTab.id}
            isLoading={uploadingTabId === currentTab.id}
            onSheetChange={(sheetName) =>
              handleSheetChange(currentTab.id, sheetName)
            }
          />

          {currentTargetColumns.length > 0 && (
            <CallingDataTable
              key={`table-${currentTab.id}-${resetVersion}-${filesByTab[currentTab.id]?.name ?? 'empty'}-${currentSelectedSheet}`}
              title={`${currentTab.label} Table`}
              defaultColumns={currentTargetColumns}
              tableData={currentMappedTableData}
              rowResults={currentRowResults}
              isLoading={uploadingTabId === currentTab.id}
            />
          )}
        </div>

        <div className="upload-action-bar-sticky">
          <UploadProgressBar
            hasFile={Boolean(filesByTab[currentTab.id])}
            isFormConnected={isFormConnected}
            rowCount={currentMappedTableData?.rows?.length ?? 0}
            processedCount={processedByTab[currentTab.id] ?? 0}
            failedCount={failedByTab[currentTab.id] ?? 0}
            progress={uploadProgressByTab[currentTab.id] ?? 0}
            isSubmitting={submittingTabId === currentTab.id}
            isCompleted={Boolean(completedByTab[currentTab.id])}
            errorMessage={uploadErrorByTab[currentTab.id] ?? ''}
            onUploadClick={() => void handleFinalUpload(currentTab.id)}
          />
        </div>
      </main>
    </div>
  )
}

export default App
