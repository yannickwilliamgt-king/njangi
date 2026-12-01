import { Elysia } from 'elysia'
import { jwt } from '@elysiajs/jwt'

/**
 * Vérifie le jeton Bearer et expose `userId` aux routes qui déclarent `{ auth: true }`.
 * Le front Next.js garde le jeton dans un cookie httpOnly et appelle l'API côté serveur.
 */
export const authGuard = (secret: string) =>
  new Elysia({ name: 'auth-guard', seed: secret })
    .use(jwt({ name: 'jwt', secret, exp: '7d' }))
    .macro({
      auth: {
        async resolve({ jwt, headers, status }) {
          const token = headers.authorization?.replace(/^Bearer\s+/i, '')
          const payload = token ? await jwt.verify(token) : false
          if (!payload || typeof payload.sub !== 'string') {
            return status(401, { message: 'Authentification requise' })
          }
          return { userId: payload.sub }
        },
      },
    })
