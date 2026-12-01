import type { Contribution, Member, Round, Tontine } from '../db/schema'

export type Frequency = Tontine['frequency']

/** Ajoute n périodes à une date ISO (AAAA-MM-JJ), sans dépendre du fuseau horaire. */
export function addPeriods(start: string, frequency: Frequency, n: number): string {
  const [y, m, d] = start.split('-').map(Number) as [number, number, number]
  if (frequency === 'monthly') {
    // Le 31 janvier + 1 mois donne le 28/29 février, pas le 3 mars.
    const lastDay = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate()
    return new Date(Date.UTC(y, m - 1 + n, Math.min(d, lastDay))).toISOString().slice(0, 10)
  }
  const days = (frequency === 'weekly' ? 7 : 14) * n
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Un tour par membre, dans l'ordre de passage : chaque membre est bénéficiaire une fois. */
export function buildSchedule(memberIds: string[], startDate: string, frequency: Frequency) {
  return memberIds.map((beneficiaryId, i) => ({
    number: i + 1,
    dueDate: addPeriods(startDate, frequency, i),
    beneficiaryId,
  }))
}

/** Mélange de Fisher-Yates, pour le tirage au sort de l'ordre de passage. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
}

/**
 * Calcule le tableau de bord d'une tontine : montants, taux de recouvrement,
 * retards et état de chaque tour. Fonction pure pour être testée sans base.
 */
export function computeDashboard(
  tontine: Pick<Tontine, 'contributionAmount'>,
  memberList: Pick<Member, 'id' | 'name'>[],
  roundList: Round[],
  contributionList: Contribution[],
  today: string,
) {
  const perRound = tontine.contributionAmount * memberList.length
  const byRound = new Map<string, Contribution[]>()
  for (const c of contributionList) byRound.set(c.roundId, [...(byRound.get(c.roundId) ?? []), c])

  const sorted = [...roundList].sort((a, b) => a.number - b.number)
  const late: { roundNumber: number; memberId: string; memberName: string; dueDate: string; daysLate: number }[] = []

  const roundsView = sorted.map((r) => {
    const paid = byRound.get(r.id) ?? []
    const paidIds = new Set(paid.map((c) => c.memberId))
    const collected = paid.reduce((s, c) => s + c.amount, 0)
    if (r.dueDate < today && !r.paidOutAt) {
      for (const m of memberList) {
        if (!paidIds.has(m.id)) {
          late.push({ roundNumber: r.number, memberId: m.id, memberName: m.name, dueDate: r.dueDate, daysLate: daysBetween(r.dueDate, today) })
        }
      }
    }
    return {
      ...r,
      collected,
      expected: perRound,
      paidMemberIds: [...paidIds],
      isFullyCollected: paidIds.size === memberList.length,
    }
  })

  const due = roundsView.filter((r) => r.dueDate <= today)
  const expectedToDate = due.length * perRound
  const collectedToDate = due.reduce((s, r) => s + r.collected, 0)

  return {
    totalCollected: roundsView.reduce((s, r) => s + r.collected, 0),
    totalExpected: perRound * sorted.length,
    expectedToDate,
    collectionRate: expectedToDate === 0 ? 1 : collectedToDate / expectedToDate,
    currentRound: roundsView.find((r) => !r.paidOutAt) ?? null,
    roundsPaidOut: roundsView.filter((r) => r.paidOutAt).length,
    late: late.sort((a, b) => b.daysLate - a.daysLate),
    rounds: roundsView,
  }
}
