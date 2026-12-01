export const money = (amount: number, currency = 'XAF') =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount)

export const day = (iso: string | Date) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))

export const percent = (ratio: number) => `${Math.round(ratio * 100)} %`

export const frequencyLabel = { weekly: 'Hebdomadaire', biweekly: 'Toutes les 2 semaines', monthly: 'Mensuelle' } as const

export const methodLabel = { cash: 'Espèces', orange_money: 'Orange Money', mtn_momo: 'MTN MoMo', bank: 'Virement' } as const

export const statusLabel = { draft: 'Brouillon', active: 'En cours', completed: 'Terminée' } as const

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
