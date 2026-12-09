// Runs before the app is imported: use a fresh in-memory database and a test secret.
process.env.DB_PATH = ':memory:'
process.env.JWT_SECRET_KEY = 'test-secret'
