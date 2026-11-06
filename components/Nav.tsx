'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const abas = [
  { href: '/',           label: 'Pendências' },
  { href: '/despesas',   label: 'Despesas' },
  { href: '/escrituras', label: 'Escrituras' },
]

export default function Nav() {
  const path = usePathname()
  return (
    <header className="bg-blue-900 text-white shadow">
      <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 h-14">
        <span className="font-bold text-sm mr-4 whitespace-nowrap">1º Ofício de Chaval</span>
        {abas.map(a => (
          <Link
            key={a.href}
            href={a.href}
            className={`px-4 py-1.5 rounded text-sm font-medium transition ${
              path === a.href
                ? 'bg-white text-blue-900'
                : 'hover:bg-blue-800 text-white'
            }`}
          >
            {a.label}
          </Link>
        ))}
      </div>
    </header>
  )
}
