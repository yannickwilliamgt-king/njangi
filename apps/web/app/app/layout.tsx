import { logout } from '../actions'
import { requireUser } from '@/lib/api'
import { initials } from '@/lib/format'
import { Logo } from '@/components/logo'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Logo href="/app" />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-stone-600 sm:block">{user.name}</span>
            <span className="grid size-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{initials(user.name)}</span>
            <form action={logout}>
              <button className="btn-ghost px-3 py-2">Déconnexion</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  )
}
