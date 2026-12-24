import { useCallback, useEffect, useState } from 'react'
import type { AppInfo } from '../../shared/ipc'
import type { Ligacao, Quadro, Repo } from '../../shared/model'
import { alternarTelaLimpa } from './ambiente/ambiente'
import { Abertura } from './componentes/Abertura'
import { mensagemDe } from './componentes/erro'
import { JanelaConfig } from './config/JanelaConfig'
import { pedirConfig, useConfig } from './config/useConfig'
import { Lateral } from './lateral/Lateral'
import { alternarLateral } from './lateral/recolher'
import { Leitor } from './leitor/Leitor'
import { useArquivoAberto } from './leitor/useArquivoAberto'
import { AvisoBranches } from './lousa/AvisoBranches'
import { useContarCompactar } from './lousa/useContarCompactar'
import { pedirFoco, pedirNovoBloco, pedirNovoQuadro, pedirTemplates } from './lousa/foco'
import { janela } from './lousa/esquema/janelas'
import { Lousa } from './lousa/Lousa'
import { PedidoColegas } from './lousa/PedidoColegas'
import { mandarAosAlvos } from './lousa/mandar'
import { pedirVista } from './lousa/vistas'
import { Paleta } from './paleta/Paleta'
import { usePaleta } from './paleta/usePaleta'
import { BarraTopo } from './topo/BarraTopo'
import { useContas } from './topo/useContas'

interface Pastas {
  repos: Repo[]
  quadros: Quadro[]
  ligacoes: Ligacao[]
}

export function App(): React.JSX.Element {
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [versaoLousa, setVersaoLousa] = useState(0)
  const [pastas, setPastas] = useState<Pastas>({ repos: [], quadros: [], ligacoes: [] })
  const [carregou, setCarregou] = useState(false) // a lousa respondeu pela primeira vez: a abertura pode sair
  const contas = useContas(useCallback(() => setVersaoLousa((v) => v + 1), []))
  const arquivo = useArquivoAberto()
  const { aberto, fechar, abrir: abrirArquivo, avisar } = arquivo
  const paleta = usePaleta()
  const config = useConfig()
  useContarCompactar(setErro)

  useEffect(() => {
    window.lousa
      .appInfo()
      .then(setInfo)
      .catch((e: unknown) => setErro(mensagemDe(e)))
  }, [])

  // clique na notificacao do Windows (T8.1): a lousa enquadra o quadro
  useEffect(() => window.lousa.quadros.aoFocar(pedirFoco), [])

  // pasta tirada da lista: o leitor de um arquivo dela fecha
  useEffect(() => {
    if (aberto && !pastas.repos.some((r) => r.id === aberto.repoId)) fechar()
  }, [aberto, pastas.repos, fechar])

  const aoMudarPastas = useCallback(
    (repos: Repo[], quadros: Quadro[], ligacoes: Ligacao[]) => {
      setPastas({ repos, quadros, ligacoes })
      setCarregou(true)
    },
    [],
  )
  const abrir = useCallback((repoId: string, relativo: string) => void abrirArquivo(repoId, relativo), [abrirArquivo])

  // O `npm run smoke` procura "Sidi v<versao>" na tela: fica no canto da barra de cima (D45).
  // O Electron continua por baixo; a versao dele fica na dica do mouse.
  const versao = info ? `Sidi v${info.version}` : ''
  const motor = info ? `Feito sobre o Electron ${info.electron}` : ''
  return (
    <div className="app">
      <Abertura carregou={carregou} quadros={pastas.quadros.length} />
      <BarraTopo
        contas={contas}
        versao={versao}
        motor={motor}
        {...pastas}
        aoAbrirPaleta={paleta.abrir}
        aoAbrirConfig={config.abrir}
      />
      <div className="app-corpo">
        <Lateral
          repos={pastas.repos}
          quadros={pastas.quadros}
          perfis={contas.perfis ?? []}
          selecionado={aberto}
          aviso={arquivo.aviso}
          aoAbrir={abrir}
        />
        {aberto && (
          <Leitor
            key={`${aberto.repoId}|${aberto.relativo}`}
            arquivo={aberto}
            repoNome={pastas.repos.find((r) => r.id === aberto.repoId)?.nome ?? ''}
            aoFechar={fechar}
            aoAbrir={abrir}
            aoAvisar={avisar}
          />
        )}
        <main className="area-lousa">
          {erro && <p role="alert">Falha ao falar com o processo principal: {erro}</p>}
          <Lousa versao={versaoLousa} aoMudarPastas={aoMudarPastas} aoAbrirArquivo={abrir} />
          <AvisoBranches />
        </main>
      </div>
      {config.aberta && <JanelaConfig inicial={config.secao} contas={contas} versao={info?.version ?? ''} aoFechar={config.fechar} />}
      <PedidoColegas repos={pastas.repos} quadros={pastas.quadros} perfis={contas.perfis ?? []} />
      {paleta.aberta && (
        <Paleta
          repos={pastas.repos}
          quadros={pastas.quadros}
          perfis={contas.perfis ?? []}
          aoFechar={paleta.fechar}
          aoEscolher={(item) => {
            paleta.fechar()
            if (item.tipo === 'quadro') pedirFoco(item.quadroId)
            else if (item.tipo === 'pasta') pedirNovoQuadro(item.repoId)
            else if (item.tipo === 'mensagem') void mandarAosAlvos(item.texto)
            else if (item.tipo === 'novoBloco') pedirNovoBloco(item.bloco)
            else if (item.tipo === 'janela') janela.por(item.janela)
            else if (item.tipo === 'telaLimpa') alternarTelaLimpa()
            else if (item.tipo === 'ajustes') pedirConfig(item.secao)
            else if (item.tipo === 'lateral') alternarLateral()
            else if (item.tipo === 'templates') pedirTemplates()
            else if (item.tipo === 'vista') pedirVista(item.pedido)
            else abrir(item.repoId, item.relativo)
          }}
        />
      )}
    </div>
  )
}
