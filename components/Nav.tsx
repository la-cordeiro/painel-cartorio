'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const abas = [
  { href: '/escrituras', label: 'Escrituras' },
  { href: '/',           label: 'Pendências' },
  { href: '/despesas',   label: 'Despesas' },
]

export default function Nav({ email, sair }: { email?: string; sair?: () => void }) {
  const path = usePathname()
  return (
    <header className="bg-marinho text-white border-b-4 border-dourado">
      <div className="max-w-6xl mx-auto px-4 pt-4 flex items-end justify-between gap-x-8 gap-y-2 flex-wrap">
        <p className="font-titulo text-xl font-medium pb-3">Cartório do 1º Ofício de Chaval</p>
        {sair && <nav className="flex flex-wrap gap-x-6">
          {abas.map(a => (
            <Link
              key={a.href}
              href={a.href}
              aria-current={path === a.href ? 'page' : undefined}
              className={`pb-3 text-sm font-semibold border-b-4 -mb-1 transition-colors ${
                path === a.href ? 'border-white text-white' : 'border-transparent text-white/75 hover:text-white'
              }`}
            >
              {a.label}
            </Link>
          ))}
          <button onClick={sair} title={email} className="pb-3 text-sm font-semibold text-white/75 hover:text-white cursor-pointer">Sair</button>
        </nav>}
      </div>
    </header>
  )
}
