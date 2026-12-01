'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { api, errorMessage, TOKEN_COOKIE } from '@/lib/api'

export type ActionState = { error?: string; ok?: boolean } | undefined

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

async function saveToken(token: string) {
  ;(await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
}

// ---------------- Auth ----------------

export async function login(_: ActionState, f: FormData): Promise<ActionState> {
  const { data, error } = await (await api()).auth.login.post({ email: str(f, 'email'), password: str(f, 'password') })
  if (error) return { error: errorMessage(error) }
  await saveToken(data.token)
  redirect('/app')
}

export async function register(_: ActionState, f: FormData): Promise<ActionState> {
  const { data, error } = await (await api()).auth.register.post({
    name: str(f, 'name'),
    email: str(f, 'email'),
    password: str(f, 'password'),
  })
  if (error) return { error: error.status === 422 ? 'Vérifiez les champs : mot de passe de 8 caractères minimum, e-mail valide.' : errorMessage(error) }
  await saveToken(data.token)
  redirect('/app')
}

export async function logout() {
  ;(await cookies()).delete(TOKEN_COOKIE)
  redirect('/')
}

// ---------------- Tontines ----------------

export async function createTontine(_: ActionState, f: FormData): Promise<ActionState> {
  const { data, error } = await (await api()).tontines.post({
    name: str(f, 'name'),
    description: str(f, 'description') || undefined,
    contributionAmount: Number(str(f, 'contributionAmount')),
    frequency: str(f, 'frequency') as 'weekly' | 'biweekly' | 'monthly',
    startDate: str(f, 'startDate'),
  })
  if (error) return { error: errorMessage(error) }
  redirect(`/app/tontines/${data.id}`)
}

export async function deleteTontine(_: ActionState, f: FormData): Promise<ActionState> {
  const { error } = await (await api()).tontines({ id: str(f, 'id') }).delete()
  if (error) return { error: errorMessage(error) }
  revalidatePath('/app')
  redirect('/app')
}

async function onTontine(id: string, run: () => Promise<{ error: { status: number; value: unknown } | null }>): Promise<ActionState> {
  const { error } = await run()
  revalidatePath(`/app/tontines/${id}`)
  return error ? { error: errorMessage(error) } : { ok: true }
}

export async function addMember(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () =>
    (await api()).tontines({ id }).members.post({ name: str(f, 'name'), phone: str(f, 'phone') || undefined }),
  )
}

export async function removeMember(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () => (await api()).tontines({ id }).members({ memberId: str(f, 'memberId') }).delete())
}

export async function moveMember(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  const order = str(f, 'order').split(',')
  const i = order.indexOf(str(f, 'memberId'))
  const j = i + (str(f, 'dir') === 'up' ? -1 : 1)
  if (i < 0 || j < 0 || j >= order.length) return { ok: true }
  ;[order[i], order[j]] = [order[j]!, order[i]!]
  return onTontine(id, async () => (await api()).tontines({ id }).members.order.put({ memberIds: order }))
}

export async function startTontine(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () =>
    (await api()).tontines({ id }).start.post({ order: str(f, 'order') === 'random' ? 'random' : 'current' }),
  )
}

export async function recordContribution(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () =>
    (await api())
      .tontines({ id })
      .rounds({ roundId: str(f, 'roundId') })
      .contributions.post({
        memberId: str(f, 'memberId'),
        method: str(f, 'method') as 'cash' | 'orange_money' | 'mtn_momo' | 'bank',
        reference: str(f, 'reference') || undefined,
      }),
  )
}

export async function cancelContribution(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () =>
    (await api()).tontines({ id }).contributions({ contributionId: str(f, 'contributionId') }).delete(),
  )
}

export async function payout(_: ActionState, f: FormData) {
  const id = str(f, 'id')
  return onTontine(id, async () => (await api()).tontines({ id }).rounds({ roundId: str(f, 'roundId') }).payout.post({}))
}
