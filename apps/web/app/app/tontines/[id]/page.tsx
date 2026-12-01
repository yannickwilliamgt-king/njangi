import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import {
  addMember,
  cancelContribution,
  deleteTontine,
  moveMember,
  payout,
  recordContribution,
  removeMember,
  startTontine,
} from '@/app/actions'
import { api } from '@/lib/api'
import { day, frequencyLabel, initials, methodLabel, money, percent } from '@/lib/format'
import { ActionForm, Submit } from '@/components/action-form'
import { StatusBadge } from '@/components/status-badge'

type Params = { params: Promise<{ id: string }> }

async function load(id: string) {
  const { data, error } = await (await api()).tontines({ id }).get()
  if (error || !data) notFound()
  return data
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  return { title: (await load((await params).id)).name }
}

export default async function TontinePage({ params }: Params) {
  const t = await load((await params).id)
  const pot = t.contributionAmount * t.members.length

  return (
    <div>
      <Link href="/app" className="text-sm text-stone-500 hover:text-stone-800">
        ← Mes tontines
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">{t.name}</h1>
            <StatusBadge status={t.status} />
          </div>
          <p className="mt-1 text-sm text-stone-500">
            {money(t.contributionAmount, t.currency)} par membre · {frequencyLabel[t.frequency]} · 1er tour le {day(t.startDate)}
          </p>
          {t.description && <p className="mt-2 max-w-2xl text-sm text-stone-600">{t.description}</p>}
        </div>
        <ActionForm action={deleteTontine} confirm="Supprimer définitivement cette tontine et tout son historique ?">
          <input type="hidden" name="id" value={t.id} />
          <Submit className="btn-danger">Supprimer</Submit>
        </ActionForm>
      </div>

      {t.status === 'draft' ? <DraftView t={t} pot={pot} /> : <ActiveView t={t} pot={pot} />}
    </div>
  )
}

type Detail = Awaited<ReturnType<typeof load>>

/* ------------------------------------------------------------------ */
/* Brouillon : composition du groupe et ordre de passage               */
/* ------------------------------------------------------------------ */
function DraftView({ t, pot }: { t: Detail; pot: number }) {
  const order = t.members.map((m) => m.id).join(',')
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
      <section className="card p-6">
        <h2 className="font-semibold text-stone-900">Membres et ordre de passage</h2>
        <p className="mt-1 text-sm text-stone-500">Le membre n°1 reçoit la cagnotte au premier tour, et ainsi de suite.</p>

        <ol className="mt-5 divide-y divide-stone-100">
          {t.members.map((m, i) => (
            <li key={m.id} className="flex items-center gap-3 py-3">
              <span className="w-6 text-right text-sm font-semibold text-stone-400">{i + 1}</span>
              <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">{initials(m.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-stone-900">{m.name}</p>
                {m.phone && <p className="text-xs text-stone-500">{m.phone}</p>}
              </div>
              {(['up', 'down'] as const).map((dir) => (
                <ActionForm key={dir} action={moveMember}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="memberId" value={m.id} />
                  <input type="hidden" name="order" value={order} />
                  <input type="hidden" name="dir" value={dir} />
                  <Submit className="btn-ghost size-9 p-0" title={dir === 'up' ? 'Monter' : 'Descendre'}>
                    {dir === 'up' ? '↑' : '↓'}
                  </Submit>
                </ActionForm>
              ))}
              <ActionForm action={removeMember}>
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="memberId" value={m.id} />
                <Submit className="btn-ghost size-9 p-0 text-red-600" title={`Retirer ${m.name}`}>
                  ✕
                </Submit>
              </ActionForm>
            </li>
          ))}
        </ol>

        <ActionForm action={addMember} className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-5">
          <input type="hidden" name="id" value={t.id} />
          <input className="input min-w-40 flex-1" name="name" placeholder="Nom du membre" required minLength={2} />
          <input className="input w-44" name="phone" placeholder="Téléphone (facultatif)" />
          <Submit>Ajouter</Submit>
        </ActionForm>
      </section>

      <aside className="card h-fit p-6">
        <h2 className="font-semibold text-stone-900">Prêt à démarrer ?</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <Row k="Membres" v={String(t.members.length)} />
          <Row k="Cagnotte par tour" v={money(pot, t.currency)} />
          <Row k="Nombre de tours" v={String(t.members.length)} />
        </dl>
        <p className="mt-4 rounded-xl bg-stone-50 p-3 text-xs text-stone-500">
          Au démarrage, le calendrier est généré et la liste des membres est verrouillée.
        </p>
        <div className="mt-4 space-y-2">
          <ActionForm action={startTontine}>
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="order" value="current" />
            <Submit className="btn-primary w-full">Démarrer dans cet ordre</Submit>
          </ActionForm>
          <ActionForm action={startTontine}>
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="order" value="random" />
            <Submit className="btn-ghost w-full">🎲 Tirer l’ordre au sort</Submit>
          </ActionForm>
        </div>
      </aside>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* En cours / terminée : suivi des cotisations                         */
/* ------------------------------------------------------------------ */
function ActiveView({ t, pot }: { t: Detail; pot: number }) {
  const d = t.dashboard
  const today = new Date().toISOString().slice(0, 10)
  const memberById = new Map(t.members.map((m) => [m.id, m]))
  const paid = new Map(t.contributions.map((c) => [`${c.roundId}:${c.memberId}`, c]))
  const current = d.currentRound
  const lateIds = new Set(d.late.map((l) => `${d.rounds.find((r) => r.number === l.roundNumber)?.id}:${l.memberId}`))

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Collecté" value={money(d.totalCollected, t.currency)} hint={`sur ${money(d.totalExpected, t.currency)}`} />
        <Kpi
          label="Recouvrement"
          value={percent(d.collectionRate)}
          hint="des cotisations échues"
          tone={d.collectionRate >= 0.9 ? 'good' : d.collectionRate >= 0.7 ? 'warn' : 'bad'}
        />
        <Kpi label="Tours versés" value={`${d.roundsPaidOut} / ${d.rounds.length}`} hint={`${money(pot, t.currency)} par tour`} />
        <Kpi
          label={current ? 'Prochain bénéficiaire' : 'Statut'}
          value={current ? (memberById.get(current.beneficiaryId)?.name ?? '—') : 'Terminée 🎉'}
          hint={current ? `Tour ${current.number} · ${day(current.dueDate)}` : 'Tous les tours sont versés'}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        {current ? (
          <section className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Tour {current.number} en cours</p>
                <h2 className="mt-1 text-lg font-semibold text-stone-900">
                  Pour {memberById.get(current.beneficiaryId)?.name} · échéance {day(current.dueDate)}
                </h2>
              </div>
              <p className="text-right text-sm">
                <span className="font-bold text-stone-900">{money(current.collected, t.currency)}</span>
                <span className="text-stone-400"> / {money(current.expected, t.currency)}</span>
              </p>
            </div>
            <Progress ratio={current.collected / current.expected} />

            <ul className="mt-5 divide-y divide-stone-100">
              {t.members.map((m) => {
                const c = paid.get(`${current.id}:${m.id}`)
                const late = !c && current.dueDate < today
                return (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                    <span className={`grid size-9 place-items-center rounded-full text-sm font-bold ${c ? 'bg-brand-600 text-white' : late ? 'bg-red-100 text-red-700' : 'bg-stone-100 text-stone-600'}`}>
                      {c ? '✓' : initials(m.name)}
                    </span>
                    <div className="min-w-32 flex-1">
                      <p className="font-medium text-stone-900">{m.name}</p>
                      <p className={`text-xs ${c ? 'text-brand-700' : late ? 'font-semibold text-red-600' : 'text-stone-500'}`}>
                        {c ? `${methodLabel[c.method]}${c.reference ? ` · ${c.reference}` : ''}` : late ? 'En retard' : 'En attente'}
                      </p>
                    </div>
                    {c ? (
                      <ActionForm action={cancelContribution} confirm={`Annuler la cotisation de ${m.name} ?`}>
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="contributionId" value={c.id} />
                        <Submit className="btn-ghost px-3 py-1.5 text-xs">Annuler</Submit>
                      </ActionForm>
                    ) : (
                      <ActionForm action={recordContribution} className="flex flex-wrap gap-2">
                        <input type="hidden" name="id" value={t.id} />
                        <input type="hidden" name="roundId" value={current.id} />
                        <input type="hidden" name="memberId" value={m.id} />
                        <select name="method" className="input w-36 py-1.5" defaultValue="orange_money" aria-label="Moyen de paiement">
                          {Object.entries(methodLabel).map(([v, l]) => (
                            <option key={v} value={v}>{l}</option>
                          ))}
                        </select>
                        <input name="reference" className="input w-32 py-1.5" placeholder="Réf. (option)" aria-label="Référence" />
                        <Submit className="btn-primary px-3 py-1.5">Encaisser</Submit>
                      </ActionForm>
                    )}
                  </li>
                )
              })}
            </ul>

            <ActionForm action={payout} className="mt-5 border-t border-stone-100 pt-5" confirm="Confirmer le versement de la cagnotte au bénéficiaire ?">
              <input type="hidden" name="id" value={t.id} />
              <input type="hidden" name="roundId" value={current.id} />
              <Submit className={`w-full ${current.isFullyCollected ? 'btn-primary' : 'btn-ghost'}`} disabled={!current.isFullyCollected}>
                {current.isFullyCollected
                  ? `Verser ${money(current.expected, t.currency)} à ${memberById.get(current.beneficiaryId)?.name}`
                  : `Versement possible quand tout le monde a cotisé (${current.paidMemberIds.length}/${t.members.length})`}
              </Submit>
            </ActionForm>
          </section>
        ) : (
          <section className="card grid place-items-center p-10 text-center">
            <div className="text-5xl">🎉</div>
            <p className="mt-3 text-lg font-semibold text-stone-900">Tontine terminée</p>
            <p className="mt-1 text-sm text-stone-500">Chaque membre a reçu sa cagnotte de {money(pot, t.currency)}.</p>
          </section>
        )}

        <aside className="card h-fit p-6">
          <h2 className="font-semibold text-stone-900">Retards</h2>
          {d.late.length === 0 ? (
            <p className="mt-3 rounded-xl bg-brand-50 p-3 text-sm text-brand-700">Aucun retard. Tout le monde est à jour 👏</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {d.late.map((l) => (
                <li key={`${l.roundNumber}-${l.memberId}`} className="flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-sm">
                  <span className="font-medium text-stone-800">{l.memberName}</span>
                  <span className="text-xs font-semibold text-red-600">
                    Tour {l.roundNumber} · {l.daysLate} j
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Grille membres × tours */}
      <section className="card mt-6 overflow-x-auto p-6">
        <h2 className="font-semibold text-stone-900">Grille des cotisations</h2>
        <table className="mt-4 w-full min-w-max border-separate border-spacing-1 text-sm">
          <thead>
            <tr>
              <th className="px-2 py-1 text-left font-medium text-stone-500">Membre</th>
              {d.rounds.map((r) => (
                <th key={r.id} className="px-1 py-1 text-center font-medium text-stone-500">
                  <div>T{r.number}</div>
                  <div className="text-[10px] font-normal text-stone-400">{day(r.dueDate).replace(/ \d{4}$/, '')}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.members.map((m) => (
              <tr key={m.id}>
                <td className="whitespace-nowrap px-2 py-1 font-medium text-stone-800">{m.name}</td>
                {d.rounds.map((r) => {
                  const key = `${r.id}:${m.id}`
                  const isBenef = r.beneficiaryId === m.id
                  const cls = paid.has(key)
                    ? 'bg-brand-500 text-white'
                    : lateIds.has(key)
                      ? 'bg-red-100 text-red-700'
                      : 'bg-stone-100 text-stone-400'
                  return (
                    <td key={r.id} className="p-0 text-center">
                      <span className={`mx-auto grid size-8 place-items-center rounded-lg text-xs font-bold ${cls} ${isBenef ? 'ring-2 ring-sun-400 ring-offset-1' : ''}`}>
                        {paid.has(key) ? '✓' : lateIds.has(key) ? '!' : '·'}
                      </span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 flex flex-wrap gap-4 text-xs text-stone-500">
          <Legend cls="bg-brand-500" label="Payé" />
          <Legend cls="bg-red-100" label="En retard" />
          <Legend cls="bg-stone-100" label="À venir" />
          <Legend cls="bg-white ring-2 ring-sun-400" label="Bénéficiaire du tour" />
        </p>
      </section>
    </>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-stone-500">{k}</dt>
      <dd className="font-semibold text-stone-900">{v}</dd>
    </div>
  )
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: 'good' | 'warn' | 'bad' }) {
  const color = tone === 'good' ? 'text-brand-600' : tone === 'warn' ? 'text-amber-600' : tone === 'bad' ? 'text-red-600' : 'text-stone-900'
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-stone-400">{label}</p>
      <p className={`mt-2 truncate text-2xl font-bold tracking-tight ${color}`}>{value}</p>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
    </div>
  )
}

function Progress({ ratio }: { ratio: number }) {
  return (
    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-stone-100">
      <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sun-400 transition-all" style={{ width: `${Math.min(100, ratio * 100)}%` }} />
    </div>
  )
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-3 rounded ${cls}`} />
      {label}
    </span>
  )
}
