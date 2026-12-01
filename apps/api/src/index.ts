import { createApp } from './app'
import { createDb } from './db/client'

const isProd = process.env.NODE_ENV === 'production'
const jwtSecret = process.env.JWT_SECRET ?? (isProd ? undefined : 'dev-secret-change-me')
if (!jwtSecret || jwtSecret.length < 32 && isProd) {
  throw new Error('JWT_SECRET manquant ou trop court (32 caractères minimum en production)')
}

const db = await createDb({ url: process.env.DATABASE_URL, pgliteDir: process.env.DATABASE_URL ? undefined : '.data/pglite' })
const app = createApp(db, jwtSecret).listen(Number(process.env.PORT ?? 3001))

console.log(`Njangi API sur http://localhost:${app.server?.port} (docs : /docs)`)
