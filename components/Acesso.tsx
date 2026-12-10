'use client'

import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import Nav from '@/components/Nav'

export default function Acesso({ children }: { children: React.ReactNode }) {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault()
    setEntrando(true)
    setErro('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    setEntrando(false)
    if (!error) { setSenha(''); return }
    setErro(error.code === 'invalid_credentials'
      ? 'E-mail ou senha não conferem.'
      : 'Não foi possível entrar agora. Confira a internet. Se continuar, o banco de dados pode estar pausado no Supabase.')
  }

  if (sessao) {
    return (
      <>
        <Nav email={sessao.user.email ?? ''} sair={() => supabase.auth.signOut({ scope: 'local' })} />
        <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      </>
    )
  }

  return (
    <>
      <Nav />
      <main className="px-4 py-16">
        {sessao === undefined ? (
          <p className="text-center text-apoio">Abrindo o painel...</p>
        ) : (
          <form onSubmit={entrar} className="mx-auto max-w-sm bg-white border border-linha border-l-4 border-l-dourado rounded-md p-6 space-y-4">
            <h1 className="titulo-pagina">Entrar no painel</h1>
            <label className="rotulo">E-mail
              <input type="email" name="email" autoComplete="username" required className="campo" value={email} onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="rotulo">Senha
              <input type="password" name="password" autoComplete="current-password" required className="campo" value={senha} onChange={e => setSenha(e.target.value)} />
            </label>
            {erro && <p role="alert" className="text-sm font-semibold text-alerta">{erro}</p>}
            <button type="submit" disabled={entrando} className="botao w-full">{entrando ? 'Entrando...' : 'Entrar'}</button>
          </form>
        )}
      </main>
    </>
  )
}
