import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import Nav from '@/components/Nav'

const corpo = localFont({ src: './fontes/public-sans-latin-wght-normal.woff2', weight: '100 900', variable: '--font-corpo' })
const titulo = localFont({
  src: [
    { path: './fontes/spectral-latin-500-normal.woff2', weight: '500' },
    { path: './fontes/spectral-latin-600-normal.woff2', weight: '600' },
  ],
  variable: '--font-titulo-serif',
})

export const metadata: Metadata = {
  title: 'Painel — 1º Ofício de Chaval',
  description: 'Painel de gestão do cartório',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${corpo.variable} ${titulo.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        <Nav />
        <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  )
}
