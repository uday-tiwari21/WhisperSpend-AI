import dotenv from 'dotenv'

// Load the TEST settings. override makes them win over anything already set.
dotenv.config({ path: '.env.test', override: true, quiet: true })

// Safety net: these tests delete data, so refuse to run against anything that
// isn't clearly a test database.
const databaseUrl = process.env.DATABASE_URL ?? ''
const databaseName = databaseUrl ? new URL(databaseUrl).pathname.replace('/', '') : ''

if (!databaseName.endsWith('_test')) {
  throw new Error(
    `Refusing to run tests: database "${databaseName}" does not look like a test database. ` +
      'Check DATABASE_URL in .env.test.',
  )
}