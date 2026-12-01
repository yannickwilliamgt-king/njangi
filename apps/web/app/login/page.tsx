import Link from 'next/link'
import type { Metadata } from 'next'
import { login } from '../actions'
import { ActionForm, Submit } from '@/components/action-form'
import { AuthCard } from '@/components/auth-card'

export const metadata: Metadata = { title: 'Connexion' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const demo = (await searchParams).demo === '1'
  return (
    <AuthCard
      title="Bon retour 👋"
      subtitle="Connectez-vous pour gérer vos tontines."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link href="/register" className="font-semibold text-brand-700">
            Créer un compte
          </Link>
        </>
      }
    >
      {demo && (
        <p className="mb-5 rounded-xl bg-sun-400/15 px-4 py-3 text-sm text-stone-700">
          Compte de démonstration pré-rempli : cliquez simplement sur <b>Se connecter</b>.
        </p>
      )}
      <ActionForm action={login} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" defaultValue={demo ? 'demo@njangi.app' : ''} />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input className="input" id="password" name="password" type="password" required autoComplete="current-password" defaultValue={demo ? 'demo-njangi-2026' : ''} />
        </div>
        <Submit className="btn-primary w-full">Se connecter</Submit>
      </ActionForm>
    </AuthCard>
  )
}
