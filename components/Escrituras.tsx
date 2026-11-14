'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type StatusEsc = 'entrada' | 'em_andamento' | 'aguardando_docs' | 'pronto' | 'entregue'
type TipoEsc = 'compra_venda' | 'doacao' | 'permuta' | 'procuracao' | 'declaracao' | 'inventario' | 'outro'

interface Escritura {
  id: string
  tipo: TipoEsc
  partes: string
  descricao: string | null
  status: StatusEsc
  valor: number | null
  data_entrada: string
  data_prevista: string | null
  created_at: string
}

const STATUS_INFO: Record<StatusEsc, { label: string; cor: string }> = {
  entrada:          { label: 'Entrada',          cor: 'bg-blue-100 text-blue-700' },
  em_andamento:     { label: 'Em andamento',      cor: 'bg-yellow-100 text-yellow-700' },
  aguardando_docs:  { label: 'Aguard. docs',      cor: 'bg-orange-100 text-orange-700' },
  pronto:           { label: 'Pronto',            cor: 'bg-green-100 text-green-700' },
  entregue:         { label: 'Entregue',          cor: 'bg-gray-100 text-gray-500' },
}

const TIPO_LABEL: Record<TipoEsc, string> = {
  compra_venda: 'Compra e Venda',
  doacao: 'Doação',
  permuta: 'Permuta',
  procuracao: 'Procuração',
  declaracao: 'Declaração',
  inventario: 'Inventário',
  outro: 'Outro',
}

const STATUS_ORDEM: StatusEsc[] = ['entrada', 'em_andamento', 'aguardando_docs', 'pronto', 'entregue']

export default function Escrituras() {
  const [itens, setItens] = useState<Escritura[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState<StatusEsc | 'todos'>('todos')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ tipo: 'compra_venda' as TipoEsc, partes: '', descricao: '', valor: '', data_entrada: '', data_prevista: '' })
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const { data } = await supabase.from('escrituras').select('*').order('data_entrada', { ascending: false })
    setItens(data ?? [])
    setCarregando(false)
  }

  useEffect(() => {
    setForm(f => ({ ...f, data_entrada: new Date().toISOString().split('T')[0] }))
    carregar()
  }, [])

  async function salvar() {
    if (!form.partes.trim()) return
    setSalvando(true)
    await supabase.from('escrituras').insert({
      tipo: form.tipo,
      partes: form.partes.trim(),
      descricao: form.descricao.trim() || null,
      valor: form.valor ? parseFloat(form.valor) : null,
      data_entrada: form.data_entrada,
      data_prevista: form.data_prevista || null,
      status: 'entrada',
    })
    setForm({ tipo: 'compra_venda', partes: '', descricao: '', valor: '', data_entrada: new Date().toISOString().split('T')[0], data_prevista: '' })
    setModal(false)
    setSalvando(false)
    carregar()
  }

  async function alterarStatus(id: string, status: StatusEsc) {
    await supabase.from('escrituras').update({ status }).eq('id', id)
    setItens(prev => prev.map(e => e.id === id ? { ...e, status } : e))
  }

  async function excluir(id: string) {
    if (!confirm('Excluir esta escritura?')) return
    await supabase.from('escrituras').delete().eq('id', id)
    setItens(prev => prev.filter(e => e.id !== id))
  }

  const visiveis = filtro === 'todos' ? itens : itens.filter(e => e.status === filtro)

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="text-xl font-bold text-gray-800">Escrituras</h1>
        <div className="flex gap-2 flex-wrap">
          <select
            value={filtro}
            onChange={e => setFiltro(e.target.value as StatusEsc | 'todos')}
            className="border rounded px-3 py-2 text-sm"
          >
            <option value="todos">Todos os status</option>
            {STATUS_ORDEM.map(s => <option key={s} value={s}>{STATUS_INFO[s].label}</option>)}
          </select>
          <button
            onClick={() => setModal(true)}
            className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded text-sm font-medium"
          >
            + Nova escritura
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {STATUS_ORDEM.map(s => {
          const n = itens.filter(e => e.status === s).length
          return (
            <button
              key={s}
              onClick={() => setFiltro(filtro === s ? 'todos' : s)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium border transition ${filtro === s ? STATUS_INFO[s].cor + ' border-transparent' : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'}`}
            >
              {STATUS_INFO[s].label} ({n})
            </button>
          )
        })}
      </div>

      {carregando ? (
        <p className="text-gray-500 text-sm">Carregando...</p>
      ) : (
        <div className="bg-white rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Partes</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Tipo</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Entrada</th>
                <th className="text-left px-4 py-3 text-gray-600 font-medium">Previsão</th>
                <th className="text-right px-4 py-3 text-gray-600 font-medium">Valor</th>
                <th className="text-center px-4 py-3 text-gray-600 font-medium">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visiveis.map(e => (
                <tr key={e.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{e.partes}</p>
                    {e.descricao && <p className="text-xs text-gray-400">{e.descricao}</p>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{TIPO_LABEL[e.tipo]}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {new Date(e.data_entrada + 'T12:00:00').toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {e.data_prevista ? new Date(e.data_prevista + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {e.valor != null ? `R$ ${e.valor.toFixed(2).replace('.', ',')}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <select
                      value={e.status}
                      onChange={ev => alterarStatus(e.id, ev.target.value as StatusEsc)}
                      className={`text-xs px-2 py-1 rounded border font-medium ${STATUS_INFO[e.status].cor}`}
                    >
                      {STATUS_ORDEM.map(s => <option key={s} value={s}>{STATUS_INFO[s].label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => excluir(e.id)} className="text-xs text-red-400 hover:text-red-600">Excluir</button>
                  </td>
                </tr>
              ))}
              {visiveis.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400 text-sm">Nenhuma escritura</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="font-bold text-gray-800">Nova escritura</h2>
            <div>
              <label className="text-sm font-medium text-gray-700">Partes envolvidas *</label>
              <input className="mt-1 w-full border rounded px-3 py-2 text-sm" placeholder="Ex: João da Silva e Maria Souza" value={form.partes} onChange={e => setForm(f => ({ ...f, partes: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Tipo</label>
              <select className="mt-1 w-full border rounded px-3 py-2 text-sm" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value as TipoEsc }))}>
                {Object.entries(TIPO_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Descrição</label>
              <input className="mt-1 w-full border rounded px-3 py-2 text-sm" placeholder="Ex: Imóvel na Rua X..." value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700">Valor (R$)</label>
                <input type="number" step="0.01" className="mt-1 w-full border rounded px-3 py-2 text-sm" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} />
              </div>
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700">Data de entrada</label>
                <input type="date" className="mt-1 w-full border rounded px-3 py-2 text-sm" value={form.data_entrada} onChange={e => setForm(f => ({ ...f, data_entrada: e.target.value }))} />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Previsão de entrega</label>
              <input type="date" className="mt-1 w-full border rounded px-3 py-2 text-sm" value={form.data_prevista} onChange={e => setForm(f => ({ ...f, data_prevista: e.target.value }))} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800">Cancelar</button>
              <button onClick={salvar} disabled={salvando || !form.partes.trim()} className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded text-sm font-medium disabled:opacity-50">
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
