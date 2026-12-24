import { useMemo, useState, type JSX } from 'react'
import { LIMITES_BLOCOS, novoIdBloco } from '../../../../shared/blocos'
import { lerLista, MAXIMO_LISTA, temRecuo } from '../../../../shared/blocos/lista'
import { mostrar, quadrosDe, type Base } from './base'
import { Caixa, fecharJanela } from './CaixaJanela'
import { opsDaLista, type ComoColar } from './listaColada'

const EXEMPLO = 'Lançamento\n  Produto\n    Testes\n    Instalador\n  Divulgação\n    Vídeo\n    Site'

/** Colar uma lista (Fatia 53): o texto pode ser corrigido antes; o recuo de cada linha vira as setas. */
export function JanelaLista({ base, texto: colado }: { base: Base; texto: string }): JSX.Element {
  const [texto, setTexto] = useState(colado)
  const itens = useMemo(() => lerLista(texto), [texto])
  const demais = itens.length > MAXIMO_LISTA
  const longo = texto.length > LIMITES_BLOCOS.letras.texto
  const criar = (como: ComoColar): void => {
    const r = base.area.current?.getBoundingClientRect()
    const meio = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 600, y: 400 }
    const em = base.instancia.current?.screenToFlowPosition(meio) ?? meio
    const { ops, ids, caixa } = opsDaLista({ doc: base.docRef.current, quadros: quadrosDe(base), itens, texto, como, em, novoId: novoIdBloco })
    fecharJanela()
    base.escolherAoChegar(ids)
    void base.enviar(ops).then((x) => x && x.inversas.length > 0 && mostrar(base, caixa))
  }
  const jeito = (como: ComoColar, nome: string, dica: string, pode = !demais): JSX.Element => (
    <button type="button" disabled={itens.length === 0 || !pode} onClick={() => criar(como)}>
      <strong>{nome}</strong>
      <span>{dica}</span>
    </button>
  )
  return (
    <Caixa titulo="Lista vira blocos">
      <p>Cole tópicos, uma tabela ou a resposta de um agente. Cada linha vira um bloco; o recuo diz o que vem depois do quê.</p>
      <textarea rows={9} aria-label="Lista" placeholder={EXEMPLO} autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} />
      <p role="status">
        {demais ? `São ${itens.length} linhas, e dá para criar até ${MAXIMO_LISTA} blocos por vez. Cole em partes, ou use um bloco só.` : itens.length > 0 ? `${itens.length} ${itens.length === 1 ? 'linha' : 'linhas'}` : 'Nada para criar ainda.'}
      </p>
      <div className="lista-jeitos">
        {temRecuo(itens) && jeito('esquema', 'Esquema ligado', 'O recuo da lista vira as setas')}
        {jeito('stickies', 'Um sticky por linha', 'Prontos para mover e agrupar')}
        {jeito('um', 'Um bloco só', longo ? 'O texto passa do tamanho de um bloco' : 'O texto inteiro numa caixa de texto', !longo)}
      </div>
      <footer><button type="button" onClick={fecharJanela}>Cancelar</button></footer>
    </Caixa>
  )
}
