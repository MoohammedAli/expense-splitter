// Vercel serverless entry point: every /api/* request is handled by the compiled Express app.
//
// If the app fails to start (for example, a missing environment variable), answer every
// request with a short JSON explanation instead of Vercel's generic FUNCTION_INVOCATION_FAILED,
// and log the full error to the Vercel runtime logs.

const requiredEnv = ['DATABASE_URL', 'DATABASE_AUTH_TOKEN', 'JWT_SECRET_KEY']

let app
let startupError

try {
  app = require('../server/dist/index.js').default
} catch (err) {
  startupError = err
  console.error('API failed to start:', err)
}

// Hide anything that could be a database URL or a token before showing the error publicly.
function redact(text) {
  return String(text)
    .split('\n')[0]
    .replace(/(libsql|https?|wss?|file):\/\/\S+/gi, '[url hidden]')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token hidden]')
    .slice(0, 300)
}

module.exports = (req, res) => {
  if (app) return app(req, res)

  res.statusCode = 500
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify({
    error: 'server failed to start',
    missingEnv: requiredEnv.filter((name) => !process.env[name]),
    reason: startupError ? redact(startupError.message || startupError) : 'unknown',
  }))
}
