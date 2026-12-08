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
      { key: 'field8', column: 'Follow up Date', questionId: 'ra8e2fe116b03474dab59d965869f3f46' },
      { key: 'field9', column: 'FTC EMP ID', questionId: 'r84d69e28bdbc455aa253e1034135dd42' },
    ],
  },
  'ftc-pipeline': null,
  'rrpl-visit': null,
}

export async function submitFormRecord(formConfig, rowValues) {
  const answers = formConfig.fields.map((field, index) => ({
    questionId: field.questionId,
    answer1: String(rowValues[index] ?? ''),
  }))

  const nowIso = new Date().toISOString()

  const response = await fetch(formConfig.endpoint, {
    method: 'POST',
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
    let message = `HTTP ${response.status}`
    try {
      const text = await response.text()
      if (text) message = `${message}: ${text.slice(0, 160)}`
    } catch {
      // ignore body read failure
    }
    return { ok: false, status: response.status, error: message }
  }

  return { ok: true, status: response.status }
}
