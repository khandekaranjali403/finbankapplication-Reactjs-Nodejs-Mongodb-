import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import authRouter from './routes/auth.js'
import mobileRouter from './routes/mobile.js'
import upiRouter from './routes/upi.js'
import accountRouter from './routes/account.js'
import recordsRouter from './routes/records.js'
import { migrateLegacyUsers } from './services/migrateLegacyUsers.js'
import { ensureSharedCollectionIndexes } from './services/ensureCollectionIndexes.js'

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) })

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET']
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key])
if (missingEnvironment.length) {
  const setupInstructions = process.env.VERCEL
    ? 'Add them in Vercel Project Settings → Environment Variables for the deployment environment, then redeploy.'
    : 'Copy backend/.env.example to backend/.env and set the required values.'
  throw new Error(
    `Missing required environment variables: ${missingEnvironment.join(', ')}. ${setupInstructions}`,
  )
}
if (/[<>]/.test(process.env.MONGODB_URI)) {
  throw new Error('MONGODB_URI still contains placeholder text like <cluster>. Set the real MongoDB Atlas connection string.')
}
if (process.env.JWT_SECRET.startsWith('replace-this-') || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long.')
}

const app = express()
// Vercel sits behind one proxy; without this, rate limits would key on the proxy IP.
app.set('trust proxy', 1)
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '10kb' }))

let databaseReady
function connectDatabase() {
  databaseReady ??= (async () => {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB || 'finabank',
      autoIndex: false,
    })
    await ensureSharedCollectionIndexes()
    const migratedUsers = await migrateLegacyUsers()
    if (migratedUsers > 0) console.log(`Migrated ${migratedUsers} user account(s) to anjali-finabank.`)
  })().catch((error) => {
    databaseReady = undefined
    throw error
  })
  return databaseReady
}

if (process.env.VERCEL) {
  // Serverless functions cannot listen on a port; connect on first request instead.
  app.use((_request, _response, next) => connectDatabase().then(() => next(), next))
}

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))
app.use('/api/auth', authRouter)
app.use('/api/mobile', mobileRouter)
app.use('/api/upi', upiRouter)
app.use('/api', accountRouter)
app.use('/api', recordsRouter)
app.use((request, response) => response.status(404).json({ message: 'API endpoint not found.' }))
app.use((error, request, response, next) => {
  console.error(`API request failed for ${request.method} ${request.path}:`, error.message)
  if (response.headersSent) return next(error)
  return response.status(500).json({ message: 'An unexpected server error occurred.' })
})

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 4000)
  await connectDatabase()
  app.listen(port, () => {
    console.log(`Finabank API listening on port ${port}`)
  })
}

export default app
