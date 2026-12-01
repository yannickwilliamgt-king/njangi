import { Elysia, t } from 'elysia'
import { eq } from 'drizzle-orm'
import type { DB } from '../db/client'
import { users } from '../db/schema'
import { authGuard } from '../lib/auth'

const publicUser = (u: typeof users.$inferSelect) => ({ id: u.id, name: u.name, email: u.email })

export const authRoutes = (db: DB, secret: string) =>
  new Elysia({ prefix: '/auth', tags: ['Auth'] })
    .use(authGuard(secret))
    .post(
      '/register',
      async ({ body, jwt, status }) => {
        const email = body.email.trim().toLowerCase()
        const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, email))
        if (exists) return status(409, { message: 'Un compte existe déjà avec cet e-mail' })

        const [user] = await db
          .insert(users)
          .values({ name: body.name.trim(), email, passwordHash: await Bun.password.hash(body.password) })
          .returning()
        return { token: await jwt.sign({ sub: user!.id }), user: publicUser(user!) }
      },
      {
        body: t.Object({
          name: t.String({ minLength: 2, maxLength: 80 }),
          email: t.String({ format: 'email' }),
          password: t.String({ minLength: 8, maxLength: 128 }),
        }),
      },
    )
    .post(
      '/login',
      async ({ body, jwt, status }) => {
        const [user] = await db.select().from(users).where(eq(users.email, body.email.trim().toLowerCase()))
        if (!user || !(await Bun.password.verify(body.password, user.passwordHash))) {
          return status(401, { message: 'E-mail ou mot de passe incorrect' })
        }
        return { token: await jwt.sign({ sub: user.id }), user: publicUser(user) }
      },
      { body: t.Object({ email: t.String(), password: t.String() }) },
    )
    .get(
      '/me',
      async ({ userId, status }) => {
        const [user] = await db.select().from(users).where(eq(users.id, userId))
        return user ? publicUser(user) : status(401, { message: 'Compte introuvable' })
      },
      { auth: true },
    )
