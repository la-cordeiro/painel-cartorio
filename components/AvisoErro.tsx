export default function AvisoErro({ tentar }: { tentar: () => void }) {
  return (
    <div role="alert" className="aviso-erro">
      <p className="font-semibold text-alerta">O painel não conseguiu acessar os dados.</p>
      <p className="mt-1 text-apoio">
        Isso não significa que a lista está vazia. Confira a internet. Se continuar, o banco de dados pode estar pausado: entre no Supabase e clique em Resume project.
      </p>
      <button onClick={tentar} className="botao mt-3">Tentar de novo</button>
    </div>
  )
}
