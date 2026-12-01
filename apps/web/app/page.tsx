import Link from 'next/link'
import { Logo } from '@/components/logo'

const features = [
  { icon: '🗓️', title: 'Calendrier automatique', text: 'Ordre de passage manuel ou tiré au sort, échéances hebdomadaires, bimensuelles ou mensuelles.' },
  { icon: '📱', title: 'Mobile Money', text: 'Encaissez en espèces, Orange Money ou MTN MoMo et gardez la référence de chaque transaction.' },
  { icon: '⏰', title: 'Retards visibles', text: 'Qui n’a pas payé, depuis combien de jours : fini les discussions sur le groupe WhatsApp.' },
  { icon: '🤝', title: 'Versements sûrs', text: 'Le bénéficiaire n’est servi que lorsque tout le monde a cotisé, dans l’ordre prévu.' },
]

export default function Home() {
  return (
    <main>
      <section className="wax relative overflow-hidden bg-brand-900 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <nav className="flex items-center justify-between py-6">
            <Logo light />
            <div className="flex gap-3">
              <Link href="/login" className="btn text-white/90 hover:text-white">
                Connexion
              </Link>
              <Link href="/register" className="btn bg-sun-400 text-brand-900 hover:bg-sun-500">
                Créer un compte
              </Link>
            </div>
          </nav>

          <div className="grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
            <div>
              <p className="mb-4 inline-block rounded-full bg-white/10 px-3 py-1 text-sm text-brand-100">Tontines · Njangi · Likelemba</p>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
                La tontine,
                <br />
                <span className="text-sun-400">sans le cahier.</span>
              </h1>
              <p className="mt-5 max-w-md text-lg text-brand-100">
                Membres, tours, cotisations Mobile Money et versements : tout est suivi, calculé et visible au même endroit.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/register" className="btn bg-sun-400 px-6 py-3 text-base text-brand-900 hover:bg-sun-500">
                  Démarrer gratuitement
                </Link>
                <Link href="/login?demo=1" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">
                  Voir la démo
                </Link>
              </div>
            </div>

            {/* Aperçu du produit */}
            <div className="rounded-3xl bg-white p-5 text-stone-800 shadow-2xl ring-1 ring-black/5 md:rotate-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-stone-400">Tour 3 sur 8</p>
                  <p className="font-semibold">Njangi des collègues</p>
                </div>
                <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">En cours</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                {[
                  ['Collecté', '525 000 F'],
                  ['Recouvrement', '94 %'],
                  ['Bénéficiaire', 'Chantal'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-stone-50 p-3">
                    <p className="text-xs text-stone-500">{k}</p>
                    <p className="mt-1 font-bold">{v}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {[
                  ['Awa N.', 'Orange Money', true],
                  ['Boris T.', 'MTN MoMo', true],
                  ['Paul E.', 'En retard · 3 j', false],
                ].map(([n, s, ok]) => (
                  <li key={String(n)} className="flex items-center justify-between rounded-xl border border-stone-100 px-3 py-2">
                    <span className="font-medium">{n}</span>
                    <span className={ok ? 'text-brand-600' : 'font-semibold text-red-600'}>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center text-3xl font-bold tracking-tight text-stone-900">Ce que le cahier ne fait pas</h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card p-6">
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-4 font-semibold text-stone-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-stone-200 py-8 text-center text-sm text-stone-500">
        Projet open source · Bun · ElysiaJS · Next.js · PostgreSQL ·{' '}
        <a className="text-brand-700 underline" href="https://github.com/yannickwilliamgt-king">
          GitHub
        </a>
      </footer>
    </main>
  )
}
