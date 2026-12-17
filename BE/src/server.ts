import { createApp } from './app.js'
import { env } from './config/env.js'

const app = createApp()

// Express 5 passes an error to this callback if the server could not start.
app.listen(env.PORT, (error?: Error) => {
  if (error) {
    console.error('Could not start the API:', error.message)
    process.exit(1)
  }
  console.log(`API listening on http://localhost:${env.PORT}`)
})