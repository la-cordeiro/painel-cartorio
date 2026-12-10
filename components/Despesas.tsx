'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Janela from '@/components/Janela'
import AvisoErro from '@/components/AvisoErro'

type Tipo = 'despesa' | 'obrigacao'
type StatusObrig = 'pendente' | 'pago' | 'isento'

interface Despesa {
  id: string
  descricao: string
  tipo: Tipo
  valor: number | null
  vencimento: string | null
  status: StatusObrig
  mes_ref: string
  created_at: string
}

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

export default function Despesas() {
  const [itens, setItens] = useState<Despesa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)
  const [mes, setMes] = useState('')
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ descricao: '', tipo: 'despesa' as Tipo, valor: '', vencimento: '', status: 'pendente' as StatusObrig })
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const { data, error } = await supabase
      .from('despesas')
      .select('*')
      .eq('mes_ref', mes)
      .order('vencimento', { ascending: true, nullsFirst: false })
    setErro(Boolean(error))
    setItens(data ?? [])
    setCarregando(false)
  }

  useEffect(() => {
    if (!mes) {
      const d = new Date()
      setMes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
      return
    }
    setCarregando(true)
    carregar()
  }, [mes])

  async function salvar() {
    if (!form.descricao.trim()) return
    setSalvando(true)
    await supabase.from('despesas').insert({
      descricao: form.descricao.trim(),
      tipo: form.tipo,
      valor: form.valor ? parseFloat(form.valor) : null,
      vencimento: form.vencimento || null,
      status: form.status,
      mes_ref: mes,
    })
    setForm({ descricao: '', tipo: 'despesa', valor: '', vencimento: '', status: 'pendente' })
    setModal(false)
    setSalvando(false)
    carregar()
  }

  async function alterarStatus(id: string, status: StatusObrig) {
    await supabase.from('despesas').update({ status }).eq('id', id)
    setItens(prev => prev.map(d => d.id === id ? { ...d, status } : d))
  }

  async function excluir(id: string) {
    if (!confirm('Excluir?')) return
    await supabase.from('despesas').delete().eq('id', id)
    setItens(prev => prev.filter(d => d.id !== id))
  }

  const total = itens.filter(d => d.status !== 'isento').reduce((s, d) => s + (d.valor ?? 0), 0)
  const pago = itens.filter(d => d.status === 'pago').reduce((s, d) => s + (d.valor ?? 0), 0)

  const [ano, m] = mes.split('-')
  const nomeMes = `${MESES[parseInt(m) - 1]} ${ano}`

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="titulo-pagina">Despesas e obrigações</h1>
          <input
            type="month"
            value={mes}
            onChange={e => setMes(e.target.value)}
            className="campo !mt-0 !w-auto"
          />
        </div>
        <button
          onClick={() => setModal(true)}
          className="botao"
        >
          + Adicionar
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total lançado', valor: total, cor: 'text-tinta' },
          { label: 'Pago', valor: pago, cor: 'text-green-700' },
          { label: 'A pagar', valor: total - pago, cor: 'text-alerta' },
          { label: 'Itens', valor: itens.length, cor: 'text-marinho', unidade: '' },
        ].map(c => (
          <div key={c.label} className="bg-white rounded-md border border-linha p-4">
            <p className="text-xs text-apoio">{c.label}</p>
            <p className={`text-lg font-bold ${c.cor}`}>
              {c.unidade === '' ? c.valor : `R$ ${Number(c.valor).toFixed(2).replace('.', ',')}`}
            </p>
          </div>
        ))}
      </div>

      {carregando ? (
        <p className="text-apoio text-sm">Carregando...</p>
      ) : erro ? (
        <AvisoErro tentar={carregar} />
      ) : (
        <div className="bg-white rounded-md border border-linha overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-linha">
              <tr>
                <th className="text-left px-4 py-3 text-apoio font-medium">Descrição</th>
                <th className="text-left px-4 py-3 text-apoio font-medium">Tipo</th>
                <th className="text-left px-4 py-3 text-apoio font-medium">Vencimento</th>
                <th className="text-right px-4 py-3 text-apoio font-medium">Valor</th>
                <th className="text-center px-4 py-3 text-apoio font-medium">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {itens.map(d => (
                <tr key={d.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-tinta">{d.descricao}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${d.tipo === 'obrigacao' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-marinho'}`}>
                      {d.tipo === 'obrigacao' ? 'Obrigação' : 'Despesa'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-apoio">
                    {d.vencimento ? new Date(d.vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-tinta">
                    {d.valor != null ? `R$ ${d.valor.toFixed(2).replace('.', ',')}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <select
                      value={d.status}
                      onChange={e => alterarStatus(d.id, e.target.value as StatusObrig)}
                      className={`text-xs px-2 py-1 rounded border font-medium ${
                        d.status === 'pago' ? 'bg-green-50 border-green-300 text-green-700' :
                        d.status === 'isento' ? 'bg-gray-100 border-gray-300 text-apoio' :
                        'bg-yellow-50 border-yellow-300 text-yellow-700'
                      }`}
                    >
                      <option value="pendente">Pendente</option>
                      <option value="pago">Pago</option>
                      <option value="isento">Isento</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => excluir(d.id)} className="text-xs text-alerta hover:text-alerta">Excluir</button>
                  </td>
                </tr>
              ))}
              {itens.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-apoio text-sm">Nenhum lançamento em {nomeMes}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Janela titulo={`Novo lançamento em ${nomeMes}`} fechar={() => setModal(false)}>

            <div>
              <label className="rotulo">Descrição *</label>
              <input className="campo" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))} />
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="rotulo">Tipo</label>
                <select className="campo" value={form.tipo} onChange={e => setForm(f => ({ ...f, tipo: e.target.value as Tipo }))}>
                  <option value="despesa">Despesa</option>
                  <option value="obrigacao">Obrigação</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="rotulo">Status</label>
                <select className="campo" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as StatusObrig }))}>
                  <option value="pendente">Pendente</option>
                  <option value="pago">Pago</option>
                  <option value="isento">Isento</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="rotulo">Valor (R$)</label>
                <input type="number" step="0.01" className="campo" value={form.valor} onChange={e => setForm(f => ({ ...f, valor: e.target.value }))} />
              </div>
              <div className="flex-1">
                <label className="rotulo">Vencimento</label>
                <input type="date" className="campo" value={form.vencimento} onChange={e => setForm(f => ({ ...f, vencimento: e.target.value }))} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setModal(false)} className="botao-leve">Cancelar</button>
              <button onClick={salvar} disabled={salvando || !form.descricao.trim()} className="botao">
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
        </Janela>
      )}
    </div>
  )
}
