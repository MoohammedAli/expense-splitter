// Vercel serverless entry point: every /api/* request is handled by the compiled Express app.
module.exports = require('../server/dist/index.js').default
