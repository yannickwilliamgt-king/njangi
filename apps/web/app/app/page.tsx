import Link from 'next/link'
import type { Metadata } from 'next'
import { createTontine } from '../actions'
import { api } from '@/lib/api'
import { day, frequencyLabel, money, statusLabel } from '@/lib/format'
import { ActionForm, Submit } from '@/components/action-form'
import { StatusBadge } from '@/components/status-badge'

export const metadata: Metadata = { title: 'Mes tontines' }

export default async function Dashboard() {
  const { data: list = [] } = await (await api()).tontines.get()
  const active = (list ?? []).filter((t) => t.status === 'active')
  const nextDate = new Date(Date.now() + 864e5).toISOString().slice(0, 10)

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <section>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">Mes tontines</h1>
            <p className="mt-1 text-sm text-stone-500">
              {list?.length ?? 0} tontine(s) · {active.length} en cours
            </p>
          </div>
        </div>

        {!list?.length ? (
          <div className="card mt-6 grid place-items-center px-6 py-16 text-center">
            <div className="text-5xl">🌱</div>
            <p className="mt-4 font-semibold text-stone-900">Aucune tontine pour l’instant</p>
            <p className="mt-1 max-w-xs text-sm text-stone-500">Créez votre première tontine avec le formulaire, puis ajoutez les membres.</p>
          </div>
        ) : (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {list.map((t) => (
              <li key={t.id}>
                <Link href={`/app/tontines/${t.id}`} className="card block p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold text-stone-900">{t.name}</h2>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="mt-1 text-sm text-stone-500">
                    {money(t.contributionAmount, t.currency)} · {frequencyLabel[t.frequency].toLowerCase()} · {t.memberCount} membres
                  </p>
                  <div className="mt-4 flex items-end justify-between border-t border-stone-100 pt-4 text-sm">
                    <div>
                      <p className="text-xs text-stone-400">Collecté</p>
                      <p className="font-bold text-stone-900">{money(t.totalCollected, t.currency)}</p>
                    </div>
                    <p className="text-right text-xs text-stone-500">
                      {t.nextRound ? (
                        <>
                          Tour {t.nextRound.number}
                          <br />
                          {day(t.nextRound.dueDate)}
                        </>
                      ) : (
                        statusLabel[t.status]
                      )}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside className="card h-fit p-6">
        <h2 className="font-semibold text-stone-900">Nouvelle tontine</h2>
        <ActionForm action={createTontine} className="mt-4 space-y-4">
          <div>
            <label className="label" htmlFor="name">Nom</label>
            <input className="input" id="name" name="name" required minLength={2} placeholder="Njangi de la famille" />
          </div>
          <div>
            <label className="label" htmlFor="contributionAmount">Cotisation par membre (FCFA)</label>
            <input className="input" id="contributionAmount" name="contributionAmount" type="number" min={100} step={100} required placeholder="25000" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="frequency">Fréquence</label>
              <select className="input" id="frequency" name="frequency" defaultValue="monthly">
                <option value="weekly">Hebdo</option>
                <option value="biweekly">2 semaines</option>
                <option value="monthly">Mensuelle</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="startDate">1er tour</label>
              <input className="input" id="startDate" name="startDate" type="date" required defaultValue={nextDate} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="description">Description <span className="text-stone-400">(facultatif)</span></label>
            <textarea className="input" id="description" name="description" rows={2} maxLength={500} />
          </div>
          <Submit className="btn-primary w-full">Créer la tontine</Submit>
        </ActionForm>
      </aside>
    </div>
  )
}
