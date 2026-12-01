import { date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'

export const frequency = pgEnum('frequency', ['weekly', 'biweekly', 'monthly'])
export const tontineStatus = pgEnum('tontine_status', ['draft', 'active', 'completed'])
export const paymentMethod = pgEnum('payment_method', ['cash', 'orange_money', 'mtn_momo', 'bank'])

export const users = pgTable('users', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const tontines = pgTable(
  'tontines',
  {
    id: uuid().primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    description: text(),
    /** Montant de la cotisation par membre et par tour, en unités entières (XAF n'a pas de centimes). */
    contributionAmount: integer('contribution_amount').notNull(),
    currency: text().notNull().default('XAF'),
    frequency: frequency().notNull(),
    startDate: date('start_date', { mode: 'string' }).notNull(),
    status: tontineStatus().notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('tontines_owner_idx').on(t.ownerId)],
)

export const members = pgTable(
  'members',
  {
    id: uuid().primaryKey().defaultRandom(),
    tontineId: uuid('tontine_id')
      .notNull()
      .references(() => tontines.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    phone: text(),
    /** Ordre de passage comme bénéficiaire (1 = premier servi). */
    position: integer().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('members_tontine_idx').on(t.tontineId)],
)

export const rounds = pgTable(
  'rounds',
  {
    id: uuid().primaryKey().defaultRandom(),
    tontineId: uuid('tontine_id')
      .notNull()
      .references(() => tontines.id, { onDelete: 'cascade' }),
    number: integer().notNull(),
    dueDate: date('due_date', { mode: 'string' }).notNull(),
    beneficiaryId: uuid('beneficiary_id')
      .notNull()
      .references(() => members.id, { onDelete: 'restrict' }),
    paidOutAt: timestamp('paid_out_at', { withTimezone: true }),
  },
  (t) => [uniqueIndex('rounds_tontine_number_uq').on(t.tontineId, t.number)],
)

export const contributions = pgTable(
  'contributions',
  {
    id: uuid().primaryKey().defaultRandom(),
    roundId: uuid('round_id')
      .notNull()
      .references(() => rounds.id, { onDelete: 'cascade' }),
    memberId: uuid('member_id')
      .notNull()
      .references(() => members.id, { onDelete: 'cascade' }),
    amount: integer().notNull(),
    method: paymentMethod().notNull(),
    reference: text(),
    paidAt: timestamp('paid_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('contributions_round_member_uq').on(t.roundId, t.memberId)],
)

export type Tontine = typeof tontines.$inferSelect
export type Member = typeof members.$inferSelect
export type Round = typeof rounds.$inferSelect
export type Contribution = typeof contributions.$inferSelect
