import Link from 'next/link'
import type { Metadata } from 'next'
import { register } from '../actions'
import { ActionForm, Submit } from '@/components/action-form'
import { AuthCard } from '@/components/auth-card'

export const metadata: Metadata = { title: 'Créer un compte' }

export default function RegisterPage() {
  return (
    <AuthCard
      title="Créer votre compte"
      subtitle="Gratuit. Votre première tontine en 2 minutes."
      footer={
        <>
          Déjà inscrit ?{' '}
          <Link href="/login" className="font-semibold text-brand-700">
            Se connecter
          </Link>
        </>
      }
    >
      <ActionForm action={register} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Nom complet</label>
          <input className="input" id="name" name="name" required minLength={2} autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="email">E-mail</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          <p className="mt-1 text-xs text-stone-400">8 caractères minimum.</p>
        </div>
        <Submit className="btn-primary w-full">Créer mon compte</Submit>
      </ActionForm>
    </AuthCard>
  )
}
