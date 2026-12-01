import { createApp } from './app'
import { createDb } from './db/client'

const isProd = process.env.NODE_ENV === 'production'
const jwtSecret = process.env.JWT_SECRET ?? (isProd ? undefined : 'dev-secret-change-me')
if (!jwtSecret || jwtSecret.length < 32 && isProd) {
  throw new Error('JWT_SECRET manquant ou trop court (32 caractères minimum en production)')
}

const db = await createDb({ url: process.env.DATABASE_URL, pgliteDir: process.env.DATABASE_URL ? undefined : '.data/pglite' })
if (process.env.SEED_DEMO === 'true') {
  // Remet le compte démo à zéro à chaque démarrage, puis toutes les nuits.
  const { seedDemo } = await import('./seed')
  await seedDemo(db, jwtSecret)
  setInterval(() => seedDemo(db, jwtSecret).catch(console.error), 24 * 3600 * 1000)
}

const app = createApp(db, jwtSecret).listen(Number(process.env.PORT ?? 3001))

console.log(`Njangi API sur http://localhost:${app.server?.port} (docs : /docs)`)
