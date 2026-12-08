import * as XLSX from 'xlsx'

function formatDateMMDDYYYY(date) {
  // Add 60s tolerance for SheetJS 1ms rounding on local midnight dates
  const rounded = new Date(date.getTime() + 60 * 1000)
  const month = String(rounded.getMonth() + 1).padStart(2, '0')
  const day = String(rounded.getDate()).padStart(2, '0')
  const year = rounded.getFullYear()
  return `${month}/${day}/${year}`
}

function formatCellValue(cell) {
  if (cell instanceof Date && !Number.isNaN(cell.getTime())) {
    return formatDateMMDDYYYY(cell)
  }
  return cell
}

function parseWorksheet(worksheet, sheetName) {
  const rawRows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: '',
    raw: true,
  })

  const nonEmptyRows = []
  let maxCols = 0

  for (let i = 0; i < rawRows.length; i += 1) {
    const row = rawRows[i]
    if (!Array.isArray(row)) continue

    let hasValue = false
    const formattedRow = new Array(row.length)
    for (let j = 0; j < row.length; j += 1) {
      const val = formatCellValue(row[j])
      formattedRow[j] = val
      if (!hasValue && String(val).trim() !== '') {
        hasValue = true
      }
    }

    if (hasValue) {
      nonEmptyRows.push(formattedRow)
      if (formattedRow.length > maxCols) {
        maxCols = formattedRow.length
      }
    }
  }

  if (nonEmptyRows.length === 0) {
    return { sheetName, headers: [], rows: [] }
  }

  const rawHeaders = nonEmptyRows[0]
  const headers = Array.from({ length: maxCols }, (_, i) => {
    const value = String(rawHeaders[i] ?? '').trim()
    return value || `Column ${i + 1}`
  })
  const rows = nonEmptyRows.slice(1)

  return { sheetName, headers, rows }
}

self.onmessage = (event) => {
  try {
    const { buffer } = event.data
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true })
    const sheetNames = workbook.SheetNames ?? []
    const sheetsByName = {}

    for (const name of sheetNames) {
      const worksheet = workbook.Sheets[name]
      if (worksheet) {
        sheetsByName[name] = parseWorksheet(worksheet, name)
      }
    }

    self.postMessage({
      ok: true,
      result: {
        sheetNames,
        selectedSheet: sheetNames[0] ?? '',
        sheetsByName,
      },
    })
  } catch (error) {
    self.postMessage({
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to parse Excel file.',
    })
  }
}
