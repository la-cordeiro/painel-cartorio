'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Origem = 'manual' | 'crc' | 'email' | 'digisac'
type Status = 'a_fazer' | 'em_andamento' | 'concluido'

interface Pendencia {
  id: string
  titulo: string
  descricao: string | null
  origem: Origem
  status: Status
  responsavel: string | null
  created_at: string
}

const COLUNAS: { key: Status; label: string; cor: string }[] = [
  { key: 'a_fazer',      label: 'A fazer',       cor: 'bg-gray-100 border-gray-300' },
  { key: 'em_andamento', label: 'Em andamento',   cor: 'bg-yellow-50 border-yellow-300' },
  { key: 'concluido',    label: 'Concluído',      cor: 'bg-green-50 border-green-300' },
]

const ORIGEM_COR: Record<Origem, string> = {
  manual:  'bg-blue-100 text-blue-800',
  crc:     'bg-purple-100 text-purple-800',
  email:   'bg-orange-100 text-orange-800',
  digisac: 'bg-green-100 text-green-800',
}

const ORIGEM_LABEL: Record<Origem, string> = {
  manual:  'Manual',
  crc:     'CRC',
  email:   'E-mail',
  digisac: 'Digisac',
}

export default function Pendencias() {
  const [itens, setItens] = useState<Pendencia[]>([])
  const [carregando, setCarregando] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ titulo: '', descricao: '', origem: 'manual' as Origem, responsavel: '' })
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const { data } = await supabase
      .from('pendencias')
      .select('*')
      .order('created_at', { ascending: false })
    setItens(data ?? [])
    setCarregando(false)
  }

  useEffect(() => { carregar() }, [])

  async function salvar() {
    if (!form.titulo.trim()) return
    setSalvando(true)
    await supabase.from('pendencias').insert({
      titulo: form.titulo.trim(),
      descricao: form.descricao.trim() || null,
      origem: form.origem,
      responsavel: form.responsavel.trim() || null,
      status: 'a_fazer',
    })
    setForm({ titulo: '', descricao: '', origem: 'manual', responsavel: '' })
    setModal(false)
    setSalvando(false)
    carregar()
  }

  async function moverStatus(id: string, status: Status) {
    await supabase.from('pendencias').update({ status }).eq('id', id)
    setItens(prev => prev.map(p => p.id === id ? { ...p, status } : p))
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta pendência?')) return
    await supabase.from('pendencias').delete().eq('id', id)
    setItens(prev => prev.filter(p => p.id !== id))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-800">Pendências</h1>
        <button
          onClick={() => setModal(true)}
          className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded text-sm font-medium"
        >
          + Nova pendência
        </button>
      </div>

      {carregando ? (
        <p className="text-gray-500 text-sm">Carregando...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COLUNAS.map(col => {
            const cards = itens.filter(p => p.status === col.key)
            return (
              <div key={col.key} className={`rounded-lg border-2 p-3 ${col.cor}`}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-sm text-gray-700">{col.label}</h2>
                  <span className="text-xs bg-white rounded-full px-2 py-0.5 font-medium text-gray-600">{cards.length}</span>
                </div>
                <div className="space-y-2">
                  {cards.map(p => (
                    <div key={p.id} className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-sm text-gray-900 leading-snug">{p.titulo}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap font-medium ${ORIGEM_COR[p.origem]}`}>
                          {ORIGEM_LABEL[p.origem]}
                        </span>
                      </div>
                      {p.descricao && <p className="text-xs text-gray-500 mt-1">{p.descricao}</p>}
                      {p.responsavel && <p className="text-xs text-gray-400 mt-1">👤 {p.responsavel}</p>}
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {COLUNAS.filter(c => c.key !== col.key).map(c => (
                          <button
                            key={c.key}
                            onClick={() => moverStatus(p.id, c.key)}
                            className="text-xs px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-gray-600"
                          >
                            → {c.label}
                          </button>
                        ))}
                        <button
                          onClick={() => excluir(p.id)}
                          className="text-xs px-2 py-1 bg-red-50 hover:bg-red-100 rounded text-red-500 ml-auto"
                        >
                          Excluir
                        </button>
                      </div>
                    </div>
                  ))}
                  {cards.length === 0 && (
                    <p className="text-xs text-gray-400 text-center py-4">Nenhuma pendência</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="font-bold text-gray-800">Nova pendência</h2>
            <div>
              <label className="text-sm font-medium text-gray-700">Título *</label>
              <input
                className="mt-1 w-full border rounded px-3 py-2 text-sm"
                value={form.titulo}
                onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                placeholder="Descreva a pendência"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Detalhes</label>
              <textarea
                className="mt-1 w-full border rounded px-3 py-2 text-sm"
                rows={3}
                value={form.descricao}
                onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))}
              />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700">Origem</label>
                <select
                  className="mt-1 w-full border rounded px-3 py-2 text-sm"
                  value={form.origem}
                  onChange={e => setForm(f => ({ ...f, origem: e.target.value as Origem }))}
                >
                  <option value="manual">Manual</option>
                  <option value="crc">CRC</option>
                  <option value="email">E-mail</option>
                  <option value="digisac">Digisac</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700">Responsável</label>
                <input
                  className="mt-1 w-full border rounded px-3 py-2 text-sm"
                  value={form.responsavel}
                  onChange={e => setForm(f => ({ ...f, responsavel: e.target.value }))}
                  placeholder="Nome"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button
                onClick={salvar}
                disabled={salvando || !form.titulo.trim()}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded text-sm font-medium disabled:opacity-50"
              >
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
