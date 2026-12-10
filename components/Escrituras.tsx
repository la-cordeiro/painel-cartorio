'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Janela from '@/components/Janela'
import AvisoErro from '@/components/AvisoErro'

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
  proximo_passo?: string | null
  link_conversa?: string | null
  atualizado_em?: string | null
}

const STATUS_LABEL: Record<StatusEsc, string> = {
  entrada: 'Entrada',
  em_andamento: 'Em andamento',
  aguardando_docs: 'Aguardando terceiros',
  pronto: 'Lavrada',
  entregue: 'Concluída',
}

const TIPO_LABEL: Record<TipoEsc, string> = {
  compra_venda: 'Compra e venda',
  doacao: 'Doação',
  permuta: 'Permuta',
  procuracao: 'Procuração',
  declaracao: 'Declaração',
  inventario: 'Inventário',
  outro: 'Outro',
}

const DIAS_PRAZO_PERTO = 15
const DIAS_PARADA = 7

const VAZIO = {
  tipo: 'compra_venda' as TipoEsc, partes: '', proximo_passo: '', descricao: '', status: 'entrada' as StatusEsc,
  valor: '', data_entrada: '', data_prevista: '', link_conversa: '',
}
type Form = typeof VAZIO

function dataLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / 86400000)
const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const dataBr = (d: string) => d.split('-').reverse().join('/')
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const linkSeguro = (l?: string | null) => (l && l.startsWith('https://') ? l : null)

export default function Escrituras() {
  const [itens, setItens] = useState<Escritura[]>([])
  const [hoje, setHoje] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)
  const [erroSalvar, setErroSalvar] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState<StatusEsc | 'todos'>('todos')
  const [editando, setEditando] = useState<string | 'nova' | null>(null)
  const [form, setForm] = useState<Form>(VAZIO)
  const [salvando, setSalvando] = useState(false)

  async function carregar() {
    const { data, error } = await supabase.from('escrituras').select('*').order('data_entrada', { ascending: false })
    setHoje(dataLocal())
    setErro(Boolean(error))
    setItens(data ?? [])
    setCarregando(false)
  }

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { carregar() }, [])

  function abrir(e: Escritura | null) {
    setErroSalvar('')
    setForm(e ? {
      tipo: e.tipo, partes: e.partes, proximo_passo: e.proximo_passo ?? '', descricao: e.descricao ?? '', status: e.status,
      valor: e.valor?.toString() ?? '', data_entrada: e.data_entrada, data_prevista: e.data_prevista ?? '', link_conversa: e.link_conversa ?? '',
    } : { ...VAZIO, data_entrada: dataLocal() })
    setEditando(e ? e.id : 'nova')
  }

  async function salvar() {
    setSalvando(true)
    const registro = {
      tipo: form.tipo,
      partes: form.partes.trim(),
      proximo_passo: form.proximo_passo.trim() || null,
      descricao: form.descricao.trim() || null,
      status: form.status,
      valor: form.valor ? parseFloat(form.valor) : null,
      data_entrada: form.data_entrada || dataLocal(),
      data_prevista: form.data_prevista || null,
      link_conversa: form.link_conversa.trim() || null,
      atualizado_em: dataLocal(),
    }
    const { error } = editando === 'nova'
      ? await supabase.from('escrituras').insert(registro)
      : await supabase.from('escrituras').update(registro).eq('id', editando)
    setSalvando(false)
    if (error) { setErroSalvar('Não foi salvo. Confira a internet e tente de novo.'); return }
    setEditando(null)
    carregar()
  }

  async function andouHoje(id: string) {
    const { error } = await supabase.from('escrituras').update({ atualizado_em: dataLocal() }).eq('id', id)
    if (error) setErro(true)
    else setItens(prev => prev.map(e => e.id === id ? { ...e, atualizado_em: dataLocal() } : e))
  }

  async function excluir() {
    if (!confirm('Excluir esta escritura do painel? Não dá para desfazer.')) return
    const { error } = await supabase.from('escrituras').delete().eq('id', editando)
    if (error) { setErroSalvar('Não foi excluída. Tente de novo.'); return }
    setEditando(null)
    carregar()
  }

  const parada = (e: Escritura) => dias(e.atualizado_em ?? e.data_entrada, hoje)
  const prazo = (e: Escritura) => (e.data_prevista ? dias(hoje, e.data_prevista) : null)

  const termo = semAcento(busca.trim())
  const visiveis = itens.filter(e =>
    (status === 'todos' || e.status === status) &&
    (!termo || semAcento(`${e.partes} ${e.descricao ?? ''} ${e.proximo_passo ?? ''}`).includes(termo)))
  const abertas = visiveis.filter(e => e.status !== 'entregue')
  const comPrazo = abertas.filter(e => (prazo(e) ?? Infinity) <= DIAS_PRAZO_PERTO).sort((a, b) => prazo(a)! - prazo(b)!)
  const demais = abertas.filter(e => !comPrazo.includes(e)).sort((a, b) => parada(b) - parada(a))
  const paradas = demais.filter(e => parada(e) > DIAS_PARADA)
  const emDia = demais.filter(e => parada(e) <= DIAS_PARADA)
  const concluidas = visiveis.filter(e => e.status === 'entregue')

  function linha(e: Escritura) {
    const p = prazo(e)
    const usaPrazo = e.status !== 'entregue' && p !== null && p <= DIAS_PRAZO_PERTO
    const n = usaPrazo ? Math.abs(p) : parada(e)
    const legenda = e.status === 'entregue' ? 'concluída'
      : usaPrazo ? (p < 0 ? 'vencido há' : 'prazo em') : 'sem andamento há'
    const cor = usaPrazo && p <= 5 ? 'text-alerta' : usaPrazo || parada(e) > DIAS_PARADA ? 'text-dourado-texto' : 'text-marinho'
    const link = linkSeguro(e.link_conversa)
    return (
      <li key={e.id} className="flex bg-white border-b border-linha last:border-b-0">
        <div className={`w-24 sm:w-32 shrink-0 px-2 py-4 text-center border-r-2 border-dourado ${cor}`}>
          <span className="block text-xs leading-tight text-apoio">{legenda}</span>
          {e.status !== 'entregue' && (
            <>
              <span className="block font-titulo text-4xl font-semibold leading-none mt-1 tabular-nums">{n}</span>
              <span className="block text-xs mt-1">{n === 1 ? 'dia' : 'dias'}</span>
            </>
          )}
        </div>
        <div className="flex-1 min-w-0 px-4 sm:px-5 py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="text-base font-bold text-marinho">{e.partes}</h3>
            <span className="text-sm text-apoio">{TIPO_LABEL[e.tipo]}, {STATUS_LABEL[e.status].toLowerCase()}</span>
          </div>
          <p className="mt-1 text-[0.9375rem] leading-relaxed max-w-[72ch]">
            {e.proximo_passo ?? <span className="text-apoio">Próximo passo não definido</span>}
          </p>
          {e.descricao && (
            <details className="mt-1 text-sm text-apoio max-w-[80ch]">
              <summary className="cursor-pointer w-fit hover:text-marinho">Histórico e dados</summary>
              <p className="mt-1 leading-relaxed whitespace-pre-line">{e.descricao}</p>
              <p className="mt-1">Entrada em {dataBr(e.data_entrada)}{e.valor != null && `. Valor ${brl(e.valor)}`}</p>
            </details>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-marinho">
            {link && <a href={link} target="_blank" rel="noreferrer" className="underline decoration-dourado decoration-2 underline-offset-4">Abrir conversa</a>}
            <button onClick={() => abrir(e)} className="cursor-pointer hover:underline underline-offset-4">Editar</button>
            {e.status !== 'entregue' && parada(e) > 0 && (
              <button onClick={() => andouHoje(e.id)} className="cursor-pointer hover:underline underline-offset-4">Andou hoje</button>
            )}
            {e.data_prevista && <span className="font-normal text-apoio">Prazo {dataBr(e.data_prevista)}</span>}
          </div>
        </div>
      </li>
    )
  }

  function grupo(titulo: string, lista: Escritura[]) {
    if (lista.length === 0) return null
    return (
      <section className="mt-8">
        <h2 className="font-titulo text-xl font-semibold text-marinho mb-2">{titulo} ({lista.length})</h2>
        <ul className="border border-linha rounded-md overflow-hidden">{lista.map(linha)}</ul>
      </section>
    )
  }

  const campo = (k: keyof Form) => ({
    value: form[k],
    onChange: (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: ev.target.value })),
  })

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="titulo-pagina">Escrituras</h1>
          {!carregando && !erro && (
            <p className="mt-1 text-apoio">
              {abertas.length} em aberto, {comPrazo.length} com prazo perto e {paradas.length} sem andamento há mais de {DIAS_PARADA} dias
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <input type="search" aria-label="Buscar" placeholder="Buscar parte, imóvel ou matrícula" value={busca} onChange={e => setBusca(e.target.value)} className="campo !mt-0 !w-64" />
          <select aria-label="Filtrar por situação" value={status} onChange={e => setStatus(e.target.value as StatusEsc | 'todos')} className="campo !mt-0 !w-auto">
            <option value="todos">Todas as situações</option>
            {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button onClick={() => abrir(null)} className="botao">Nova escritura</button>
        </div>
      </div>

      {carregando ? (
        <p className="mt-8 text-apoio">Carregando as escrituras...</p>
      ) : erro ? (
        <div className="mt-8"><AvisoErro tentar={carregar} /></div>
      ) : (
        <>
          {grupo('Prazo perto', comPrazo)}
          {grupo('Paradas', paradas)}
          {grupo('Em dia', emDia)}
          {concluidas.length > 0 && (
            <details className="mt-8">
              <summary className="font-titulo text-xl font-semibold text-marinho cursor-pointer w-fit">Concluídas ({concluidas.length})</summary>
              <ul className="mt-2 border border-linha rounded-md overflow-hidden">{concluidas.map(linha)}</ul>
            </details>
          )}
          {visiveis.length === 0 && (
            <p className="mt-8 text-apoio">
              {itens.length === 0 ? 'Nenhuma escritura cadastrada. Clique em Nova escritura para começar.' : 'Nenhuma escritura com esse filtro. Limpe a busca para ver todas.'}
            </p>
          )}
        </>
      )}

      {editando && (
        <Janela titulo={editando === 'nova' ? 'Nova escritura' : 'Editar escritura'} fechar={() => setEditando(null)}>
          <label className="rotulo">Partes<input className="campo" {...campo('partes')} /></label>
          <label className="rotulo">Próximo passo<textarea rows={2} className="campo" placeholder="O que falta fazer agora" {...campo('proximo_passo')} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="rotulo">Prazo<input type="date" className="campo" {...campo('data_prevista')} /></label>
            <label className="rotulo">Situação
              <select className="campo" {...campo('status')}>{Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="rotulo">Tipo
              <select className="campo" {...campo('tipo')}>{Object.entries(TIPO_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="rotulo">Valor (R$)<input type="number" step="0.01" className="campo" {...campo('valor')} /></label>
          </div>
          <label className="rotulo">Histórico e dados<textarea rows={5} className="campo" {...campo('descricao')} /></label>
          <label className="rotulo">Link da conversa no Claude<input type="url" className="campo" placeholder="https://claude.ai/chat/..." {...campo('link_conversa')} /></label>
          <label className="rotulo">Data de entrada<input type="date" className="campo" {...campo('data_entrada')} /></label>
          {erroSalvar && <p role="alert" className="text-sm font-semibold text-alerta">{erroSalvar}</p>}
          <div className="flex items-center gap-2 pt-2">
            <button onClick={salvar} disabled={salvando || !form.partes.trim()} className="botao">{salvando ? 'Salvando...' : 'Salvar'}</button>
            {editando !== 'nova' && <button onClick={excluir} className="botao-leve !text-alerta ml-auto">Excluir</button>}
          </div>
        </Janela>
      )}
    </div>
  )
}
