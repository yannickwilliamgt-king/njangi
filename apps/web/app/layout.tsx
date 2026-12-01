import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Njangi · La tontine, sans le cahier', template: '%s · Njangi' },
  description: 'Gérez vos tontines en ligne : membres, calendrier des tours, cotisations Mobile Money, retards et versements.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  )
}
