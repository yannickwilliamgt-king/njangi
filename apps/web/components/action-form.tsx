'use client'

import { useActionState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { ActionState } from '@/app/actions'

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>

/** Formulaire branché sur une Server Action, avec affichage de l'erreur renvoyée par l'API. */
export function ActionForm({
  action,
  children,
  className,
  confirm,
}: {
  action: Action
  children: ReactNode
  className?: string
  confirm?: string
}) {
  const [state, formAction] = useActionState(action, undefined)
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault()
      }}
    >
      {children}
      {state?.error && (
        <p role="alert" className="mt-2 basis-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  )
}

export function Submit({
  children,
  className = 'btn-primary',
  title,
  disabled,
}: {
  children: ReactNode
  className?: string
  title?: string
  disabled?: boolean
}) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending || disabled} className={className} title={title} aria-label={title}>
      {pending ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  )
}
