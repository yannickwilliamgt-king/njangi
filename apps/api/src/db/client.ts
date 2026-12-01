import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import * as schema from './schema'

/** Type commun aux deux pilotes (postgres-js en production, PGlite en dev et en test). */
export type DB = PgDatabase<PgQueryResultHKT, typeof schema>

const migrationsFolder = fileURLToPath(new URL('../../drizzle', import.meta.url))

type Options = {
  /** URL PostgreSQL. Absente : PostgreSQL embarqué (PGlite). */
  url?: string
  /** Dossier de données PGlite. Absent : base en mémoire (tests). */
  pgliteDir?: string
}

export async function createDb({ url, pgliteDir }: Options = {}): Promise<DB> {
  if (url) {
    const { default: postgres } = await import('postgres')
    const { drizzle } = await import('drizzle-orm/postgres-js')
    const { migrate } = await import('drizzle-orm/postgres-js/migrator')
    const db = drizzle(postgres(url, { max: 10 }), { schema })
    await migrate(db, { migrationsFolder })
    return db as unknown as DB
  }

  const { PGlite } = await import('@electric-sql/pglite')
  const { drizzle } = await import('drizzle-orm/pglite')
  const { migrate } = await import('drizzle-orm/pglite/migrator')
  if (pgliteDir) mkdirSync(pgliteDir, { recursive: true })
  const db = drizzle(new PGlite(pgliteDir), { schema })
  await migrate(db, { migrationsFolder })
  return db as unknown as DB
}
