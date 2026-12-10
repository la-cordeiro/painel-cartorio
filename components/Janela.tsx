'use client'

import { useEffect, useRef } from 'react'

export default function Janela({ titulo, fechar, children }: { titulo: string; fechar: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={e => { e.preventDefault(); fechar() }}
      className="janela m-0 ml-auto h-dvh max-h-none w-full max-w-lg bg-white text-tinta border-l-4 border-dourado"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-titulo text-2xl font-semibold text-marinho">{titulo}</h2>
          <button onClick={fechar} className="botao-leve shrink-0">Fechar</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
