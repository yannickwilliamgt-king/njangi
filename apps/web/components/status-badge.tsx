import { statusLabel } from '@/lib/format'

const styles = {
  draft: 'bg-stone-100 text-stone-600',
  active: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
  completed: 'bg-sun-400/20 text-amber-800',
} as const

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}>{statusLabel[status]}</span>
}
