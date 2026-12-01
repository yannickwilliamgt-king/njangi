import { beforeAll, describe, expect, test } from 'bun:test'
import { treaty } from '@elysiajs/eden'
import { createApp } from '../src/app'
import { createDb } from '../src/db/client'

// Vraie base PostgreSQL (PGlite en mémoire) avec les migrations de production.
const app = createApp(await createDb(), 'test-secret-test-secret-test-secret')
const api = treaty(app, { parseDate: false })

async function signup(email: string) {
  const { data, error } = await api.auth.register.post({ name: 'Organisatrice', email, password: 'motdepasse123' })
  if (error) throw error
  return { headers: { authorization: `Bearer ${data.token}` } }
}

describe('auth', () => {
  test('inscription, connexion et profil', async () => {
    await signup('awa@example.com')
    const dup = await api.auth.register.post({ name: 'Awa', email: 'AWA@example.com', password: 'motdepasse123' })
    expect(dup.status).toBe(409)

    const bad = await api.auth.login.post({ email: 'awa@example.com', password: 'mauvais-mdp' })
    expect(bad.status).toBe(401)

    const ok = await api.auth.login.post({ email: 'awa@example.com', password: 'motdepasse123' })
    expect(ok.status).toBe(200)
    const me = await api.auth.me.get({ headers: { authorization: `Bearer ${ok.data!.token}` } })
    expect(me.data).toMatchObject({ email: 'awa@example.com' })
  })

  test('routes protégées sans jeton → 401', async () => {
    expect((await api.tontines.get()).status).toBe(401)
  })
})

describe('cycle complet d’une tontine', () => {
  let auth: { headers: { authorization: string } }
  let tontineId: string

  beforeAll(async () => {
    auth = await signup('organisateur@example.com')
  })

  test('création et ajout des membres', async () => {
    const { data, status } = await api.tontines.post(
      { name: 'Njangi des collègues', contributionAmount: 25_000, frequency: 'monthly', startDate: '2027-01-05' },
      auth,
    )
    expect(status).toBe(200)
    tontineId = data!.id

    const t = api.tontines({ id: tontineId })
    expect((await t.start.post({}, auth)).status).toBe(400) // pas encore de membres

    for (const name of ['Awa', 'Boris', 'Chantal']) {
      expect((await t.members.post({ name }, auth)).status).toBe(200)
    }
  })

  test('un autre utilisateur ne voit pas la tontine', async () => {
    const other = await signup('intrus@example.com')
    expect((await api.tontines({ id: tontineId }).get(other)).status).toBe(404)
  })

  test('démarrage : calendrier généré, membres verrouillés', async () => {
    const t = api.tontines({ id: tontineId })
    const { data } = await t.start.post({ order: 'current' }, auth)
    expect(data!.status).toBe('active')
    expect(data!.dashboard.rounds.map((r) => r.dueDate)).toEqual(['2027-01-05', '2027-02-05', '2027-03-05'])
    expect(data!.dashboard.totalExpected).toBe(225_000)

    expect((await t.members.post({ name: 'Retardataire' }, auth)).status).toBe(409)
  })

  test('cotisations, versement et clôture', async () => {
    const t = api.tontines({ id: tontineId })
    let detail = (await t.get(auth)).data!

    for (const round of detail.dashboard.rounds) {
      const r = t.rounds({ roundId: round.id })
      // Versement refusé tant que tout le monde n'a pas cotisé
      expect((await r.payout.post({}, auth)).status).toBe(409)

      for (const m of detail.members) {
        const res = await r.contributions.post({ memberId: m.id, method: 'orange_money', reference: 'OM-123' }, auth)
        expect(res.status).toBe(200)
        expect(res.data!.amount).toBe(25_000)
      }
      // Double paiement refusé
      expect((await r.contributions.post({ memberId: detail.members[0]!.id, method: 'cash' }, auth)).status).toBe(409)

      const paid = await r.payout.post({}, auth)
      expect(paid.status).toBe(200)
      detail = paid.data!
    }

    expect(detail.status).toBe('completed')
    expect(detail.dashboard.totalCollected).toBe(225_000)
    expect(detail.dashboard.roundsPaidOut).toBe(3)

    const list = await api.tontines.get(auth)
    expect(list.data![0]).toMatchObject({ memberCount: 3, totalCollected: 225_000, nextRound: null })
  })
})
