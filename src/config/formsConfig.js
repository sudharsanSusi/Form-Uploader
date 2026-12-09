export const FORMS_CONFIG = {
  'ftc-calling-data': {
    formUrl:
      'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=0-ENcQEpR0aJ5zsB8cKAbeUjsbwdYYJNilmegHTcGWNUN1paMzA3NVNOUlNBMjJMWjdQR1E3RTMyTi4u',
    endpoint:
      "/msforms-api/formapi/api/710de1d3-2901-4647-89e7-3b01f1c2806d/users/bcb123e5-611d-4d82-8a59-9e8074dc1963/forms('0-ENcQEpR0aJ5zsB8cKAbeUjsbwdYYJNilmegHTcGWNUN1paMzA3NVNOUlNBMjJMWjdQR1E3RTMyTi4u')/responses",
    muid: '28DBA6998E9961951A76B0D38F2960C5',
    userSessionId: '9f0ba0ae-e459-4dbc-ab79-f75cbd5be7e4',
    requestVerificationToken:
      'hEAO5m_H_BZJCgpALrcaRV38QRF3P_SsvYuOfCh8SSaBtCdNEPTsDj4wcSzutmKSepr3dMOy5UjHsMcMUwNeJta2Ylgo2YhsGD5xP3l-MGY1',
    fields: [
      { key: 'field1', column: 'Customer ID', questionId: 'r09ac000d97654908a607096ce82526f6' },
      { key: 'field2', column: 'Customer Name', questionId: 'rb6e3f48c9e664bb0b956d470c7df2b5c' },
      { key: 'field3', column: 'Gender', questionId: 'r571d31b49ab14a818b082ce0f8c9eeca' },
      { key: 'field4', column: 'Profile', questionId: 'r30864d757b6a44f28550cab6136747c4' },
      { key: 'field5', column: 'Contact No', questionId: 'r0556f985afbe4fe0a937b3cd9b26f2ae' },
      { key: 'field6', column: 'Status ( Disposition )', questionId: 'r12ecbb7c17c94a5da5511d065b48aa27' },
      { key: 'field7', column: 'Remarks', questionId: 'rba0eba04a38f49babb2532e8afa9d0f7' },
      { key: 'field8', column: 'Follow up Date', questionId: 'ra8e2fe116b03474dab59d965869f3f46', type: 'date' },
      { key: 'field9', column: 'FTC EMP ID', questionId: 'r84d69e28bdbc455aa253e1034135dd42' },
    ],
  },
  'ftc-pipeline': null,
  'rrpl-visit': null,
}

const REQUEST_TIMEOUT_MS = 15000

const HTTP_ERROR_MESSAGES = {
  400: '400 Bad Request — Invalid form payload or field format.',
  401: '401 Unauthorized — Session expired or invalid verification token.',
  403: '403 Forbidden — Access denied or verification token expired.',
  404: '404 Not Found — Form API endpoint was not found.',
  408: '408 Request Timeout — Server took too long to respond.',
  429: '429 Too Many Requests — Rate limited by server. Please retry shortly.',
}

function toIsoDateOnly(rawValue) {
  const value = String(rawValue ?? '').trim()
  if (!value) return ''

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  // Convert MM/DD/YYYY (or M/D/YYYY) -> YYYY-MM-DD for Microsoft Forms Date questions
  const slashMatch = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (slashMatch) {
    const [, mm, dd, yyyy] = slashMatch
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
  }

  const parsed = new Date(value)
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear()
    const mm = String(parsed.getMonth() + 1).padStart(2, '0')
    const dd = String(parsed.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }

  return value
}

function formatHttpError(status, detailText) {
  const baseMessage =
    HTTP_ERROR_MESSAGES[status] ??
    (status >= 500
      ? `${status} Server Error — Form server is temporarily unavailable.`
      : `HTTP ${status} — Request failed.`)

  if (!detailText) return baseMessage

  try {
    const parsed = JSON.parse(detailText)
    const msg = parsed?.error?.message
    if (msg) {
      return `${baseMessage} (${String(msg).slice(0, 350)})`
    }
  } catch {
    // not JSON, fall back to raw text
  }

  return `${baseMessage} (${detailText.slice(0, 350)})`
}

export async function submitFormRecord(formConfig, rowValues) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      status: 0,
      fatal: true,
      error: 'No internet connection. Please check your network and try again.',
    }
  }

  const answers = []
  for (let index = 0; index < formConfig.fields.length; index += 1) {
    const field = formConfig.fields[index]
    const rawValue = String(rowValues[index] ?? '').trim()
    if (!rawValue) continue

    const answer1 =
      field.type === 'date' ? toIsoDateOnly(rawValue) : rawValue

    answers.push({
      questionId: field.questionId,
      answer1,
    })
  }

  const nowIso = new Date().toISOString()
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(formConfig.endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'odata-maxverion': '4.0',
        'odata-version': '4.0',
        __requestverificationtoken: formConfig.requestVerificationToken,
        'x-correlationid': crypto.randomUUID(),
        'x-ms-form-muid': formConfig.muid,
        'x-ms-form-request-ring': 'business',
        'x-ms-form-request-source': 'ms-formweb',
        'x-usersessionid': formConfig.userSessionId,
      },
      body: JSON.stringify({
        startDate: nowIso,
        submitDate: nowIso,
        answers: JSON.stringify(answers),
      }),
    })

    if (!response.ok) {
      let detailText = ''
      try {
        const text = await response.text()
        if (text) detailText = text
      } catch {
        // ignore body read failure
      }

      const isFatal =
        response.status === 401 ||
        response.status === 403 ||
        response.status === 404

      return {
        ok: false,
        status: response.status,
        fatal: isFatal,
        error: formatHttpError(response.status, detailText),
      }
    }

    let responseId = null
    try {
      const data = await response.json()
      responseId = data?.id ?? data?.Id ?? data?.d?.id ?? null
    } catch {
      // ignore non-JSON body
    }

    return { ok: true, status: response.status, fatal: false, responseId }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        ok: false,
        status: 0,
        fatal: false,
        error: 'Request timed out after 15s. Please check your connection.',
      }
    }

    return {
      ok: false,
      status: 0,
      fatal: true,
      error:
        'Network error: Unable to reach the form server. Check your internet or dev proxy.',
    }
  } finally {
    clearTimeout(timeoutId)
  }
}
