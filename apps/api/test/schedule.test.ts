import { describe, expect, test } from 'bun:test'
import { addPeriods, buildSchedule, computeDashboard, shuffle } from '../src/lib/schedule'
import type { Contribution, Round } from '../src/db/schema'

describe('addPeriods', () => {
  test('hebdomadaire et bimensuel', () => {
    expect(addPeriods('2026-12-28', 'weekly', 1)).toBe('2027-01-04')
    expect(addPeriods('2026-12-01', 'biweekly', 2)).toBe('2026-12-29')
  })

  test('mensuel : ramène au dernier jour du mois si besoin', () => {
    expect(addPeriods('2027-01-31', 'monthly', 1)).toBe('2027-02-28')
    expect(addPeriods('2028-01-31', 'monthly', 1)).toBe('2028-02-29')
    expect(addPeriods('2027-01-31', 'monthly', 2)).toBe('2027-03-31')
    expect(addPeriods('2026-11-15', 'monthly', 3)).toBe('2027-02-15')
  })
})

test('buildSchedule : un tour par membre, dans l’ordre', () => {
  expect(buildSchedule(['a', 'b', 'c'], '2027-01-10', 'monthly')).toEqual([
    { number: 1, dueDate: '2027-01-10', beneficiaryId: 'a' },
    { number: 2, dueDate: '2027-02-10', beneficiaryId: 'b' },
    { number: 3, dueDate: '2027-03-10', beneficiaryId: 'c' },
  ])
})

test('shuffle garde les mêmes éléments', () => {
  const input = [1, 2, 3, 4, 5]
  expect(shuffle(input).sort()).toEqual(input)
  expect(input).toEqual([1, 2, 3, 4, 5])
})

describe('computeDashboard', () => {
  const members = [
    { id: 'm1', name: 'Awa' },
    { id: 'm2', name: 'Boris' },
  ]
  const round = (n: number, dueDate: string, paidOut = false): Round => ({
    id: `r${n}`,
    tontineId: 't',
    number: n,
    dueDate,
    beneficiaryId: `m${n}`,
    paidOutAt: paidOut ? new Date() : null,
  })
  const pay = (roundId: string, memberId: string): Contribution => ({
    id: `${roundId}-${memberId}`,
    roundId,
    memberId,
    amount: 10_000,
    method: 'cash',
    reference: null,
    paidAt: new Date(),
  })

  test('taux de recouvrement et retards', () => {
    const d = computeDashboard(
      { contributionAmount: 10_000 },
      members,
      [round(1, '2027-01-01', true), round(2, '2027-02-01')],
      [pay('r1', 'm1'), pay('r1', 'm2'), pay('r2', 'm1')],
      '2027-02-05',
    )
    expect(d.totalExpected).toBe(40_000)
    expect(d.totalCollected).toBe(30_000)
    expect(d.collectionRate).toBe(0.75)
    expect(d.currentRound?.number).toBe(2)
    expect(d.late).toEqual([{ roundNumber: 2, memberId: 'm2', memberName: 'Boris', dueDate: '2027-02-01', daysLate: 4 }])
  })

  test('rien d’échu : taux à 100 %', () => {
    const d = computeDashboard({ contributionAmount: 5_000 }, members, [round(1, '2027-06-01')], [], '2027-01-01')
    expect(d.collectionRate).toBe(1)
    expect(d.late).toEqual([])
  })
})
