import { treaty } from '@elysiajs/eden'
import { eq } from 'drizzle-orm'
import { createApp } from './app'
import type { DB } from './db/client'
import { users } from './db/schema'
import { addPeriods } from './lib/schedule'

export const DEMO = { email: 'demo@njangi.app', password: 'demo-njangi-2026', name: 'Compte démo' }

/**
 * Crée (ou recrée) le compte de démonstration avec des données réalistes :
 * une tontine en cours avec un retard, et une tontine en préparation.
 * Passe par l'API elle-même pour respecter toutes les règles métier.
 */
export async function seedDemo(db: DB, secret: string) {
  await db.delete(users).where(eq(users.email, DEMO.email))
  const api = treaty(createApp(db, secret), { parseDate: false })

  const { data: auth, error } = await api.auth.register.post(DEMO)
  if (error) throw new Error(`Seed : inscription impossible (${error.status})`)
  const h = { headers: { authorization: `Bearer ${auth.token}` } }

  const today = new Date().toISOString().slice(0, 10)
  // Démarrée il y a un peu plus de 2 mois : le 3e tour est échu, avec 2 retardataires.
  const start = addPeriods(addPeriods(today, 'monthly', -2), 'weekly', -1)

  const { data: t } = await api.tontines.post(
    {
      name: 'Njangi des collègues',
      description: 'Tontine mensuelle de l’équipe : la cagnotte est remise le premier samedi du mois.',
      contributionAmount: 25_000,
      frequency: 'monthly',
      startDate: start,
    },
    h,
  )
  const tontine = api.tontines({ id: t!.id })
  const names = ['Awa Ndiaye', 'Boris Tchoumi', 'Chantal Mbarga', 'Paul Essomba', 'Fatou Bello', 'Hervé Kamga', 'Grace Nkeng', 'Ibrahim Moussa']
  for (const [i, name] of names.entries()) await tontine.members.post({ name, phone: `+237 6${String(70_000_000 + i * 1_234_567).slice(0, 8)}` }, h)
  const { data: started } = await tontine.start.post({ order: 'current' }, h)

  const methods = ['orange_money', 'mtn_momo', 'cash', 'orange_money', 'bank'] as const
  const [r1, r2, r3] = started!.dashboard.rounds
  for (const round of [r1!, r2!]) {
    for (const [i, m] of started!.members.entries()) {
      await tontine.rounds({ roundId: round.id }).contributions.post({ memberId: m.id, method: methods[i % methods.length]!, reference: `TX${round.number}${i}0${i + 3}` }, h)
    }
    await tontine.rounds({ roundId: round.id }).payout.post({}, h)
  }
  // Tour en cours : deux membres n'ont pas encore payé
  for (const [i, m] of started!.members.slice(0, 6).entries()) {
    await tontine.rounds({ roundId: r3!.id }).contributions.post({ memberId: m.id, method: methods[i % methods.length]! }, h)
  }

  const { data: draft } = await api.tontines.post(
    { name: 'Épargne famille Kamga', contributionAmount: 10_000, frequency: 'weekly', startDate: addPeriods(today, 'weekly', 1) },
    h,
  )
  for (const name of ['Maman Odile', 'Tonton Jules', 'Sandrine', 'Kevin']) await api.tontines({ id: draft!.id }).members.post({ name }, h)
}

// Exécution directe : `bun src/seed.ts`
if (import.meta.main) {
  const { createDb } = await import('./db/client')
  const db = await createDb({ url: process.env.DATABASE_URL, pgliteDir: process.env.DATABASE_URL ? undefined : '.data/pglite' })
  await seedDemo(db, process.env.JWT_SECRET ?? 'dev-secret-change-me')
  console.log(`Compte démo prêt : ${DEMO.email} / ${DEMO.password}`)
  process.exit(0)
}
