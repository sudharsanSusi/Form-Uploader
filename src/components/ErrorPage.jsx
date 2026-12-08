const ERROR_DETAILS = {
  400: {
    title: 'Bad Request',
    message: 'The request could not be understood due to invalid syntax or parameters.',
  },
  401: {
    title: 'Unauthorized',
    message: 'Authentication is required or your session token has expired.',
  },
  403: {
    title: 'Access Denied',
    message: 'You do not have permission to access this resource.',
  },
  404: {
    title: 'Page Not Found',
    message: 'The page you are looking for does not exist or has been moved.',
  },
  408: {
    title: 'Request Timeout',
    message: 'The server timed out waiting for the request.',
  },
  429: {
    title: 'Too Many Requests',
    message: 'Too many requests were sent in a short time. Please wait and try again.',
  },
  500: {
    title: 'Internal Server Error',
    message: 'Something went wrong on our end. Please try again later.',
  },
  502: {
    title: 'Bad Gateway',
    message: 'The server received an invalid response from an upstream server.',
  },
  503: {
    title: 'Service Unavailable',
    message: 'The service is temporarily unavailable. Please try again shortly.',
  },
  504: {
    title: 'Gateway Timeout',
    message: 'The upstream server failed to respond in time.',
  },
}

export default function ErrorPage({ code = 404, path = '', onBackHome }) {
  const details = ERROR_DETAILS[code] ?? {
    title: code >= 500 ? 'Server Error' : 'Error',
    message: 'An unexpected error occurred while loading this page.',
  }

  return (
    <div className="error-page">
      <div className="error-page-card animate-enter" role="alert">
        <span className="error-code-badge">{code}</span>
        <h1 className="error-page-title">{details.title}</h1>
        <p className="error-page-message">{details.message}</p>
        {path && (
          <p className="error-page-path">
            Requested URL: <code>{path}</code>
          </p>
        )}
        <div className="error-page-actions">
          <button type="button" className="under-dev-btn" onClick={onBackHome}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}
