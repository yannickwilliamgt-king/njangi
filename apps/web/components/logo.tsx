import Link from 'next/link'

export function Logo({ light = false, href = '/' }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <circle cx="16" cy="16" r="15" className="fill-brand-600" />
        {/* Les membres en cercle : la cotisation tourne */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i * Math.PI) / 3
          return <circle key={i} cx={16 + 8.5 * Math.cos(a)} cy={16 + 8.5 * Math.sin(a)} r="2.6" className={i === 0 ? 'fill-sun-400' : 'fill-white'} />
        })}
        <circle cx="16" cy="16" r="3.4" className="fill-sun-400" />
      </svg>
      <span className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-stone-900'}`}>Njangi</span>
    </Link>
  )
}
