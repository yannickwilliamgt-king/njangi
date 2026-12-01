import { Elysia } from 'elysia'
import { openapi } from '@elysiajs/openapi'
import type { DB } from './db/client'
import { authRoutes } from './modules/auth'
import { tontineRoutes } from './modules/tontines'

export function createApp(db: DB, jwtSecret: string) {
  return new Elysia()
    .use(
      openapi({
        path: '/docs',
        documentation: {
          info: { title: 'Njangi API', version: '1.0.0', description: 'Gestion de tontines : membres, tours, cotisations et versements.' },
          components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
        },
      }),
    )
    .get('/health', () => ({ status: 'ok' }))
    .use(authRoutes(db, jwtSecret))
    .use(tontineRoutes(db, jwtSecret))
}

/** Type de l'API, partagé avec le front via Eden Treaty (appels typés de bout en bout). */
export type App = ReturnType<typeof createApp>
