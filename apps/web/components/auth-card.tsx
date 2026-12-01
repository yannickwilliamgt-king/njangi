import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from './logo'

export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <div className="wax hidden flex-col justify-between bg-brand-900 p-10 text-white md:flex">
        <Logo light />
        <blockquote className="max-w-sm text-2xl font-semibold leading-snug">
          « Chaque membre cotise, chacun reçoit à son tour. <span className="text-sun-400">Njangi garde les comptes.</span> »
        </blockquote>
        <p className="text-sm text-brand-100">Bun · ElysiaJS · Next.js · PostgreSQL</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 md:hidden">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">{title}</h1>
          <p className="mt-1 text-sm text-stone-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-6 text-center text-sm text-stone-500">{footer}</p>
          <p className="mt-10 text-center text-xs text-stone-400">
            <Link href="/">← Retour à l’accueil</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
