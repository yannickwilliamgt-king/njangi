import { Elysia, t } from 'elysia'
import { and, asc, count, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { DB } from '../db/client'
import { contributions, members, rounds, tontines, type Tontine } from '../db/schema'
import { authGuard } from '../lib/auth'
import { buildSchedule, computeDashboard, shuffle } from '../lib/schedule'

const today = () => new Date().toISOString().slice(0, 10)

/** Erreur métier : Elysia appelle toResponse() pour produire la réponse HTTP. */
class HttpError extends Error {
  constructor(
    public status: 400 | 404 | 409,
    message: string,
  ) {
    super(message)
  }
  toResponse() {
    return Response.json({ message: this.message }, { status: this.status })
  }
}

async function ownedTontine(db: DB, id: string, userId: string): Promise<Tontine> {
  const [row] = await db
    .select()
    .from(tontines)
    .where(and(eq(tontines.id, id), eq(tontines.ownerId, userId)))
  if (!row) throw new HttpError(404, 'Tontine introuvable')
  return row
}

function requireDraft(tontine: Tontine) {
  if (tontine.status !== 'draft') {
    throw new HttpError(409, 'La tontine a démarré : les membres et les paramètres ne peuvent plus changer')
  }
}

async function loadDetail(db: DB, tontine: Tontine) {
  const memberList = await db.select().from(members).where(eq(members.tontineId, tontine.id)).orderBy(asc(members.position))
  const roundList = await db.select().from(rounds).where(eq(rounds.tontineId, tontine.id)).orderBy(asc(rounds.number))
  const contributionList = roundList.length
    ? await db.select().from(contributions).where(inArray(contributions.roundId, roundList.map((r) => r.id)))
    : []
  return {
    ...tontine,
    members: memberList,
    contributions: contributionList,
    dashboard: computeDashboard(tontine, memberList, roundList, contributionList, today()),
  }
}

const id = t.String({ format: 'uuid' })
const tontineBody = {
  name: t.String({ minLength: 2, maxLength: 80 }),
  description: t.Optional(t.String({ maxLength: 500 })),
  contributionAmount: t.Integer({ minimum: 100, maximum: 100_000_000 }),
  frequency: t.Union([t.Literal('weekly'), t.Literal('biweekly'), t.Literal('monthly')]),
  startDate: t.String({ format: 'date' }),
}

export const tontineRoutes = (db: DB, secret: string) =>
  new Elysia({ prefix: '/tontines', tags: ['Tontines'] })
    .use(authGuard(secret))
    .guard({ auth: true }, (app) =>
      app
        .get('/', async ({ userId }) => {
          const list = await db.select().from(tontines).where(eq(tontines.ownerId, userId)).orderBy(desc(tontines.createdAt))
          if (!list.length) return []
          const ids = list.map((x) => x.id)
          const memberCounts = await db
            .select({ tontineId: members.tontineId, n: count() })
            .from(members)
            .where(inArray(members.tontineId, ids))
            .groupBy(members.tontineId)
          const collected = await db
            .select({ tontineId: rounds.tontineId, total: sql<number>`coalesce(sum(${contributions.amount}), 0)::int` })
            .from(contributions)
            .innerJoin(rounds, eq(rounds.id, contributions.roundId))
            .where(inArray(rounds.tontineId, ids))
            .groupBy(rounds.tontineId)
          const nextRounds = await db
            .select({ tontineId: rounds.tontineId, number: rounds.number, dueDate: rounds.dueDate })
            .from(rounds)
            .where(and(inArray(rounds.tontineId, ids), isNull(rounds.paidOutAt)))
            .orderBy(asc(rounds.number))
          return list.map((x) => ({
            ...x,
            memberCount: memberCounts.find((m) => m.tontineId === x.id)?.n ?? 0,
            totalCollected: Number(collected.find((c) => c.tontineId === x.id)?.total ?? 0),
            nextRound: nextRounds.find((r) => r.tontineId === x.id) ?? null,
          }))
        })

        .post(
          '/',
          async ({ body, userId }) => {
            const [row] = await db.insert(tontines).values({ ...body, ownerId: userId }).returning()
            return row!
          },
          { body: t.Object(tontineBody) },
        )

        .get('/:id', async ({ params, userId }) => loadDetail(db, await ownedTontine(db, params.id, userId)), {
          params: t.Object({ id }),
        })

        .patch(
          '/:id',
          async ({ params, body, userId }) => {
            requireDraft(await ownedTontine(db, params.id, userId))
            const [row] = await db.update(tontines).set(body).where(eq(tontines.id, params.id)).returning()
            return row!
          },
          { params: t.Object({ id }), body: t.Partial(t.Object(tontineBody)) },
        )

        .delete(
          '/:id',
          async ({ params, userId }) => {
            await ownedTontine(db, params.id, userId)
            await db.delete(tontines).where(eq(tontines.id, params.id))
            return { deleted: true }
          },
          { params: t.Object({ id }) },
        )

        // ---------- Membres (modifiables tant que la tontine n'a pas démarré) ----------
        .post(
          '/:id/members',
          async ({ params, body, userId }) => {
            requireDraft(await ownedTontine(db, params.id, userId))
            const [{ max } = { max: 0 }] = await db
              .select({ max: sql<number>`coalesce(max(${members.position}), 0)::int` })
              .from(members)
              .where(eq(members.tontineId, params.id))
            const [row] = await db
              .insert(members)
              .values({ tontineId: params.id, name: body.name.trim(), phone: body.phone?.trim() || null, position: Number(max) + 1 })
              .returning()
            return row!
          },
          {
            params: t.Object({ id }),
            body: t.Object({ name: t.String({ minLength: 2, maxLength: 80 }), phone: t.Optional(t.String({ maxLength: 30 })) }),
          },
        )

        .delete(
          '/:id/members/:memberId',
          async ({ params, userId }) => {
            requireDraft(await ownedTontine(db, params.id, userId))
            const [row] = await db
              .delete(members)
              .where(and(eq(members.id, params.memberId), eq(members.tontineId, params.id)))
              .returning()
            if (!row) throw new HttpError(404, 'Membre introuvable')
            return { deleted: true }
          },
          { params: t.Object({ id, memberId: id }) },
        )

        .put(
          '/:id/members/order',
          async ({ params, body, userId }) => {
            requireDraft(await ownedTontine(db, params.id, userId))
            const current = await db.select({ id: members.id }).from(members).where(eq(members.tontineId, params.id))
            const known = new Set(current.map((m) => m.id))
            if (body.memberIds.length !== known.size || !body.memberIds.every((m) => known.has(m))) {
              throw new HttpError(400, 'La liste doit contenir chaque membre exactement une fois')
            }
            await db.transaction(async (tx) => {
              for (const [i, memberId] of body.memberIds.entries()) {
                await tx.update(members).set({ position: i + 1 }).where(eq(members.id, memberId))
              }
            })
            return { ok: true }
          },
          { params: t.Object({ id }), body: t.Object({ memberIds: t.Array(id) }) },
        )

        // ---------- Démarrage : génère le calendrier des tours ----------
        .post(
          '/:id/start',
          async ({ params, body, userId }) => {
            const tontine = await ownedTontine(db, params.id, userId)
            requireDraft(tontine)
            const memberList = await db.select().from(members).where(eq(members.tontineId, tontine.id)).orderBy(asc(members.position))
            if (memberList.length < 2) throw new HttpError(400, 'Il faut au moins 2 membres pour démarrer')

            const ordered = body.order === 'random' ? shuffle(memberList) : memberList
            await db.transaction(async (tx) => {
              for (const [i, m] of ordered.entries()) {
                await tx.update(members).set({ position: i + 1 }).where(eq(members.id, m.id))
              }
              await tx.insert(rounds).values(
                buildSchedule(ordered.map((m) => m.id), tontine.startDate, tontine.frequency).map((r) => ({ ...r, tontineId: tontine.id })),
              )
              await tx.update(tontines).set({ status: 'active' }).where(eq(tontines.id, tontine.id))
            })
            return loadDetail(db, await ownedTontine(db, params.id, userId))
          },
          {
            params: t.Object({ id }),
            body: t.Object({ order: t.Optional(t.Union([t.Literal('current'), t.Literal('random')])) }),
          },
        )

        // ---------- Cotisations ----------
        .post(
          '/:id/rounds/:roundId/contributions',
          async ({ params, body, userId }) => {
            const tontine = await ownedTontine(db, params.id, userId)
            if (tontine.status !== 'active') throw new HttpError(409, "La tontine n'est pas en cours")
            const [round] = await db
              .select()
              .from(rounds)
              .where(and(eq(rounds.id, params.roundId), eq(rounds.tontineId, tontine.id)))
            if (!round) throw new HttpError(404, 'Tour introuvable')
            if (round.paidOutAt) throw new HttpError(409, 'Ce tour est déjà clôturé')
            const [member] = await db
              .select()
              .from(members)
              .where(and(eq(members.id, body.memberId), eq(members.tontineId, tontine.id)))
            if (!member) throw new HttpError(404, 'Membre introuvable')

            const [row] = await db
              .insert(contributions)
              .values({
                roundId: round.id,
                memberId: member.id,
                amount: tontine.contributionAmount,
                method: body.method,
                reference: body.reference?.trim() || null,
              })
              .onConflictDoNothing()
              .returning()
            if (!row) throw new HttpError(409, `${member.name} a déjà cotisé pour ce tour`)
            return row
          },
          {
            params: t.Object({ id, roundId: id }),
            body: t.Object({
              memberId: id,
              method: t.Union([t.Literal('cash'), t.Literal('orange_money'), t.Literal('mtn_momo'), t.Literal('bank')]),
              reference: t.Optional(t.String({ maxLength: 60 })),
            }),
          },
        )

        .delete(
          '/:id/contributions/:contributionId',
          async ({ params, userId }) => {
            await ownedTontine(db, params.id, userId)
            const [c] = await db
              .select({ id: contributions.id, paidOutAt: rounds.paidOutAt })
              .from(contributions)
              .innerJoin(rounds, eq(rounds.id, contributions.roundId))
              .where(and(eq(contributions.id, params.contributionId), eq(rounds.tontineId, params.id)))
            if (!c) throw new HttpError(404, 'Cotisation introuvable')
            if (c.paidOutAt) throw new HttpError(409, 'Impossible d’annuler une cotisation d’un tour clôturé')
            await db.delete(contributions).where(eq(contributions.id, c.id))
            return { deleted: true }
          },
          { params: t.Object({ id, contributionId: id }) },
        )

        // ---------- Versement au bénéficiaire ----------
        .post(
          '/:id/rounds/:roundId/payout',
          async ({ params, userId }) => {
            const tontine = await ownedTontine(db, params.id, userId)
            const [round] = await db
              .select()
              .from(rounds)
              .where(and(eq(rounds.id, params.roundId), eq(rounds.tontineId, tontine.id)))
            if (!round) throw new HttpError(404, 'Tour introuvable')
            if (round.paidOutAt) throw new HttpError(409, 'Ce tour a déjà été versé')

            const [{ n: memberCount } = { n: 0 }] = await db.select({ n: count() }).from(members).where(eq(members.tontineId, tontine.id))
            const [{ n: paidCount } = { n: 0 }] = await db.select({ n: count() }).from(contributions).where(eq(contributions.roundId, round.id))
            if (paidCount < memberCount) {
              throw new HttpError(409, `Cotisations incomplètes : ${paidCount}/${memberCount} membres ont payé`)
            }
            const [{ n: openBefore } = { n: 0 }] = await db
              .select({ n: count() })
              .from(rounds)
              .where(and(eq(rounds.tontineId, tontine.id), isNull(rounds.paidOutAt), sql`${rounds.number} < ${round.number}`))
            if (openBefore > 0) throw new HttpError(409, 'Les tours précédents doivent être versés d’abord')

            await db.transaction(async (tx) => {
              await tx.update(rounds).set({ paidOutAt: new Date() }).where(eq(rounds.id, round.id))
              const [{ n: remaining } = { n: 0 }] = await tx
                .select({ n: count() })
                .from(rounds)
                .where(and(eq(rounds.tontineId, tontine.id), isNull(rounds.paidOutAt)))
              if (remaining === 0) await tx.update(tontines).set({ status: 'completed' }).where(eq(tontines.id, tontine.id))
            })
            return loadDetail(db, await ownedTontine(db, params.id, userId))
          },
          { params: t.Object({ id, roundId: id }) },
        ),
    )
