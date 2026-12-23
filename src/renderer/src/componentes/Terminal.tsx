import { FitAddon } from '@xterm/addon-fit'
import { Unicode11Addon } from '@xterm/addon-unicode11'
import { Terminal as XTerm, type ITheme } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { useEffect, useRef, useState } from 'react'
import type { AlvoTerminal, AvisoAgente } from '../../../shared/model'
import type { FasePreparo } from '../../../shared/preparo'
import '../estilos/terminal.css'
import { guardarFonte, lerFonte, proximaFonte } from './fonte'
import { BuscaTerminal } from './BuscaTerminal'
import { ligarDesenhista } from './desenhista'
import { ligarEscala } from './escala'
import { EVENTO_VISTA_PAROU, ligarNitidez, type Nitidez } from './nitidez'
import { arquivoDeUri, ligarLinks, type AcoesLink } from './links'
import { ligarSoltar } from './soltar'
import { ligarTeclas } from './teclas'
import { aoMudarTema, temaAtual } from '../temas/aplicar'
import {
  aoMudarAparencia,
  CONTRASTE_MINIMO_DO_TERMINAL,
  familiaDaFonte,
  lerAparencia,
  paletaEfetiva,
  temaDoXterm,
  type Aparencia,
} from './tema'

interface Props {
  alvo: AlvoTerminal
  aoSair?: (codigo: number) => void
  /** Ultimo estado do agente, que o main guardou enquanto a tela nao estava montada (T8.2). */
  aoAviso?: (aviso: AvisoAgente) => void
  /** O agente estava abrindo quando a tela montou (Fatia 51); null = nao. */
  aoPreparo?: (fase: FasePreparo | null) => void
  /** Arquivo citado no terminal vira link (T8.3), se existir numa pasta salva. */
  arquivos?: AcoesLink['arquivo']
  /** Zoom da lousa: o terminal redesenha a letra no tamanho da tela (A1). Sem ele, 100%. */
  zoom?: number
  /** Mostrada no lugar do terminal com a lousa vista de cima (D46): o xterm para de desenhar. */
  capa?: React.ReactNode
}

const chaveDoAlvo = (alvo: AlvoTerminal): string =>
  alvo.tipo === 'login' ? `login:${alvo.perfilId}` : `quadro:${alvo.quadroId}`

/** O main so abre http(s) no navegador (T7.1); o resto ele recusa. */
const abrirUrl = (url: string): void => void window.lousa.arquivos.abrirLink(url).catch(() => undefined)

/** Link OSC 8 (o programa marcou o texto como link): file:// vai para o leitor, o resto para o navegador. */
function abrirUri(uri: string, acoes: AcoesLink): void {
  const arquivo = arquivoDeUri(uri)
  if (arquivo === null) acoes.abrirUrl(uri)
  else if (acoes.arquivo) {
    const { memoria, repoIds, abrir } = acoes.arquivo
    const pergunta = { repoIds, pastas: [] }
    void memoria.pedir(pergunta, [arquivo]).then(() => {
      const achado = memoria.sabe(pergunta, arquivo)
      if (achado) abrir(achado)
    })
  }
}

/** Linhas que a rolagem guarda (T8.4): uma sessao longa do Claude passa das 1.000 do padrao. */
const HISTORICO = 10_000

/** As cores do xterm: a paleta escolhida a mao (Abyss) vence; senao segue o tema da tela. */
const coresDoXterm = (aparencia: Aparencia): ITheme => temaDoXterm(paletaEfetiva(aparencia.paleta, temaAtual()))

/** O fundo do quadro em volta do terminal acompanha a paleta (variavel CSS na raiz). */
function pintarFundo(cores: ITheme): void {
  document.documentElement.style.setProperty('--terminal-fundo', cores.background ?? '')
}

function criarXterm(el: HTMLElement, fonte: number, acoes: () => AcoesLink): { term: XTerm; ajustar: FitAddon } {
  const aparencia = lerAparencia()
  const cores = coresDoXterm(aparencia)
  pintarFundo(cores)
  const term = new XTerm({
    cursorBlink: true,
    fontFamily: familiaDaFonte(aparencia.fonte),
    fontSize: fonte,
    lineHeight: aparencia.entrelinha,
    scrollback: HISTORICO,
    theme: cores,
    minimumContrastRatio: CONTRASTE_MINIMO_DO_TERMINAL,
    // Necessario para term.unicode (API marcada como "proposta" no xterm).
    allowProposedApi: true,
    linkHandler: { activate: (_evento, uri) => abrirUri(uri, acoes()), allowNonHttpProtocols: true },
  })
  // Emoji como ❌ e 🟡 ocupam 2 colunas no Claude Code; sem a tabela Unicode 11 o xterm conta 1,
  // e cada redesenho escreve na coluna errada: palavras se misturam (print de 17/10/2026).
  term.loadAddon(new Unicode11Addon())
  term.unicode.activeVersion = '11'
  const ajustar = new FitAddon()
  term.loadAddon(ajustar)
  term.open(el)
  ajustar.fit()
  return { term, ajustar }
}

/** Ctrl+roda dentro do terminal muda a letra (sem zoom na lousa nem na pagina). */
function ligarFonte(term: XTerm, chave: string, nitidez: Nitidez): void {
  term.attachCustomWheelEventHandler((e) => {
    if (!e.ctrlKey) return true
    e.preventDefault()
    const tamanho = proximaFonte(nitidez.base(), e.deltaY)
    if (tamanho !== nitidez.base()) {
      guardarFonte(chave, tamanho)
      nitidez.fonte(tamanho)
    }
    return false
  })
}

/**
 * Mudou a Aparencia na engrenagem (T15.1) ou o tema da tela (F1b): troca na hora, sem reabrir o
 * terminal. O tema so mexe nas cores, e so se a paleta nao for a escolhida a mao.
 */
function ligarAparencia(term: XTerm, chave: string, nitidez: Nitidez): () => void {
  const pintar = (aparencia: Aparencia): void => {
    const cores = coresDoXterm(aparencia)
    pintarFundo(cores)
    term.options.theme = cores
  }
  const pararAparencia = aoMudarAparencia((aparencia) => {
    term.options.fontFamily = familiaDaFonte(aparencia.fonte)
    term.options.lineHeight = aparencia.entrelinha
    pintar(aparencia)
    // quadro sem Ctrl+roda guardado segue o tamanho novo; o outro fica como esta
    nitidez.fonte(lerFonte(chave))
  })
  const pararTema = aoMudarTema(() => pintar(lerAparencia()))
  return () => {
    pararAparencia()
    pararTema()
  }
}

/** Reajusta colunas e linhas quando o quadro muda de tamanho (100 ms depois do ultimo ajuste). */
function acompanharTamanho(
  el: HTMLElement,
  term: XTerm,
  ajustar: FitAddon,
  id: () => string | null,
): { reajustar(): void; parar(): void } {
  let relogio: ReturnType<typeof setTimeout> | undefined
  let enviado = ''
  const reajustar = (): void => {
    clearTimeout(relogio)
    relogio = setTimeout(() => {
      ajustar.fit()
      const terminalId = id()
      // o zoom da lousa (A1) troca a letra e reajusta, quase sempre sem mudar colunas e linhas:
      // so avisa o programa quando mudou, para ele nao redesenhar a tela a toa
      const medida = `${terminalId}:${term.cols}x${term.rows}`
      if (terminalId && medida !== enviado) {
        enviado = medida
        void window.lousa.terminais.redimensionar(terminalId, term.cols, term.rows)
      }
    }, 100)
  }
  const observador = new ResizeObserver(reajustar)
  observador.observe(el)
  return {
    reajustar,
    parar: () => {
      clearTimeout(relogio)
      observador.disconnect()
    },
  }
}

/** O ultimo terminal em que o usuario clicou ou digitou: so ele fica nitido de longe (D46). */
let terminalAtivo: Nitidez | null = null

/**
 * Clique ou foco aqui torna este o terminal ativo (e tira do anterior). Sair dele (clicar num
 * botao, na lousa, dar zoom) nao tira: ativo e onde o usuario esta trabalhando. E a lousa parou
 * de mexer: o canvas volta ao pixel inteiro.
 */
function ligarEventosNitidez(el: HTMLElement, nitidez: Nitidez): () => void {
  const entrou = (): void => {
    if (terminalAtivo === nitidez) return
    terminalAtivo?.ativo(false)
    terminalAtivo = nitidez
    nitidez.ativo(true)
  }
  // na captura: o xterm segura alguns eventos do mouse antes de subirem
  el.addEventListener('focusin', entrou, true)
  el.addEventListener('pointerdown', entrou, true)
  window.addEventListener(EVENTO_VISTA_PAROU, nitidez.alinhar)
  return () => {
    if (terminalAtivo === nitidez) terminalAtivo = null
    window.removeEventListener(EVENTO_VISTA_PAROU, nitidez.alinhar)
    el.removeEventListener('focusin', entrou, true)
    el.removeEventListener('pointerdown', entrou, true)
  }
}

/**
 * Terminal xterm.js ligado a um terminal que vive no main (D8): desmontar
 * este componente NAO fecha o terminal, so para de mostrá-lo.
 */
export function Terminal({ alvo, aoSair, aoAviso, aoPreparo, arquivos, zoom = 1, capa }: Props): React.JSX.Element {
  const recipiente = useRef<HTMLDivElement>(null)
  const nitidez = useRef<Nitidez | null>(null)
  // Ctrl+F (T12.2): o xterm vivo fica aqui para a busca ler o historico
  const [busca, setBusca] = useState<XTerm | null>(null)
  const [pausado, setPausado] = useState(false)
  const atual = useRef({ alvo, aoSair, aoAviso, aoPreparo, arquivos, zoom })
  atual.current = { alvo, aoSair, aoAviso, aoPreparo, arquivos, zoom }
  const chave = chaveDoAlvo(alvo)

  useEffect(() => {
    const el = recipiente.current
    if (!el) return
    const acoesLink = (): AcoesLink => ({ abrirUrl, arquivo: atual.current.arquivos })
    const { term, ajustar } = criarXterm(el, lerFonte(chave), acoesLink)
    const soltarDesenhista = ligarDesenhista(term, el)
    // selecao, duplo clique e link no lugar certo com a lousa fora de 100%
    const desligarEscala = ligarEscala(el)
    let terminalId: string | null = null
    let ativo = true
    const escrever = (dados: string): void => {
      if (terminalId) void window.lousa.terminais.escrever(terminalId, dados)
    }
    // Eventos que chegam antes da resposta de `abrir` ja estao no bufferInicial: ignorados.
    const cancelarDados = window.lousa.terminais.aoDados((id, dados) => {
      if (id === terminalId) term.write(dados)
    })
    const cancelarSaida = window.lousa.terminais.aoSair((id, codigo) => {
      if (id === terminalId) atual.current.aoSair?.(codigo)
    })
    const tamanho = acompanharTamanho(el, term, ajustar, () => terminalId)
    window.lousa.terminais
      .abrir(atual.current.alvo, term.cols, term.rows)
      .then((r) => {
        if (!ativo) return
        terminalId = r.terminalId
        term.write(r.bufferInicial)
        atual.current.aoPreparo?.(r.preparo)
        if (r.aviso) atual.current.aoAviso?.(r.aviso)
        // o primeiro ajuste (e o do zoom) vem antes do id e nao chega ao programa; e o terminal
        // que ja estava aberto continua com o tamanho da tela antiga: manda a medida de agora
        tamanho.reajustar()
      })
      .catch((e: unknown) => {
        term.write(`\r\n[erro] ${e instanceof Error ? e.message : String(e)}\r\n`)
      })

    const digitou = term.onData(escrever)
    const desligarTeclas = ligarTeclas(term, el, escrever, () => setBusca(term))
    const links = ligarLinks(term, el, acoesLink)
    const desligarSoltar = ligarSoltar(el, (texto) => term.paste(texto))
    const nitido = ligarNitidez(el, term, lerFonte(chave), { reajustar: tamanho.reajustar, aoPausar: setPausado })
    nitido.zoom(atual.current.zoom)
    const desligarEventos = ligarEventosNitidez(el, nitido)
    nitidez.current = nitido
    ligarFonte(term, chave, nitido)
    const pararAparencia = ligarAparencia(term, chave, nitido)

    return () => {
      ativo = false
      nitidez.current = null
      desligarEventos()
      setPausado(false)
      pararAparencia()
      tamanho.parar()
      links.dispose()
      desligarSoltar()
      desligarTeclas()
      digitou.dispose()
      cancelarDados()
      cancelarSaida()
      setBusca(null)
      soltarDesenhista()
      desligarEscala()
      term.dispose()
    }
  }, [chave])

  // chega ja parado (useZoomParado); ampliar e voltar valem na hora
  useEffect(() => nitidez.current?.zoom(zoom), [zoom])

  return (
    <div className="terminal-moldura">
      <div ref={recipiente} className="terminal nodrag nowheel" />
      {pausado && capa}
      {busca && <BuscaTerminal term={busca} aoFechar={() => setBusca(null)} />}
    </div>
  )
}
