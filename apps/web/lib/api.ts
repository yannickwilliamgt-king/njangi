import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { treaty } from '@elysiajs/eden'
import type { App } from '@njangi/api'

export const TOKEN_COOKIE = 'njangi_token'
const API_URL = process.env.API_URL ?? 'http://localhost:3001'

/**
 * Client Eden Treaty typé à partir de l'API Elysia.
 * Appelé uniquement côté serveur : le jeton ne quitte jamais le cookie httpOnly.
 */
export async function api() {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value
  return treaty<App>(API_URL, {
    parseDate: false,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    fetch: { cache: 'no-store' },
  })
}

/** Utilisateur connecté, ou redirection vers /login. */
export async function requireUser() {
  const { data, error } = await (await api()).auth.me.get()
  if (error || !data) redirect('/login')
  return data
}

export function errorMessage(error: { status: number; value: unknown } | null): string {
  if (!error) return ''
  const v = error.value as { message?: string; summary?: string } | string | undefined
  if (typeof v === 'string') return v
  if (error.status === 422) return v?.summary ?? 'Certains champs sont invalides'
  return v?.message ?? 'Une erreur est survenue'
}
