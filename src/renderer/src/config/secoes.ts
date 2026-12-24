// As sete secoes da janela de Configuracoes (F9a) e a busca entre elas. Puro: sem tela, sem armazenamento.

export type IdSecao = 'aparencia' | 'ambiente' | 'contas' | 'terminal' | 'agentes' | 'atalhos' | 'atualizacao'

export interface Secao {
  id: IdSecao
  titulo: string
  /** Palavras que levam a esta secao (alem do titulo), em minusculas e sem acento. */
  palavras: string[]
}

/** Na ordem da foto (ajustes.png). */
export const SECOES: Secao[] = [
  {
    id: 'aparencia',
    titulo: 'Aparência',
    palavras: ['tema', 'claro', 'escuro', 'cor', 'cores', 'destaque', 'turquesa', 'azul', 'roxo', 'rosa', 'verde', 'grafite', 'visual', 'noite'],
  },
  {
    id: 'ambiente',
    titulo: 'Meu espaço',
    palavras: ['espaco', 'ambiente', 'mostrar', 'esconder', 'ocultar', 'botoes', 'ferramentas', 'planejamento', 'zoom', 'mapa', 'apresentar', 'apresentacao', 'tela limpa', 'icone'],
  },
  {
    id: 'contas',
    titulo: 'Contas',
    palavras: ['conta', 'contas', 'claude', 'codex', 'chatgpt', 'gratis', 'login', 'entrar', 'sair', 'git', 'github', 'pasta', 'pasta livre', 'nova conta', 'renomear', 'nome', 'cor', 'plano', 'compartilhado', 'repositorio', 'registros', 'log'],
  },
  {
    id: 'terminal',
    titulo: 'Terminal',
    palavras: ['fonte', 'letra', 'tamanho', 'entrelinha', 'paleta', 'cor', 'cores', 'abyss', 'cascadia', 'consolas', 'xterm', 'console', 'voltar ao padrao'],
  },
  {
    id: 'agentes',
    titulo: 'Agentes e times',
    palavras: ['agente', 'agentes', 'time', 'times', 'colegas', 'juntar', 'juntar o time', 'contexto', 'anel', 'ambar', 'vermelho', 'limiar', 'compactar', 'uso', 'barrinhas', 'limite', 'conversa'],
  },
  {
    id: 'atalhos',
    titulo: 'Atalhos',
    palavras: ['atalho', 'tecla', 'teclas', 'teclado', 'ctrl', 'comando', 'copiar', 'colar', 'desfazer'],
  },
  {
    id: 'atualizacao',
    titulo: 'Atualização',
    palavras: ['atualizar', 'versao', 'instalar', 'nova versao', 'update', 'baixar'],
  },
]

/** Minuscula e sem acento: "Aparência" casa com "aparencia" e "ESCURO" com "escuro". */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** Cada termo digitado precisa aparecer no titulo ou numa palavra da secao (pedaco de palavra vale). */
function casa(secao: Secao, termos: string[]): boolean {
  const alvo = [secao.titulo, ...secao.palavras].map(normalizar)
  return termos.every((t) => alvo.some((a) => a.includes(t)))
}

/** As secoes que a busca acha, na ordem da lista. Busca vazia devolve todas. */
export function buscarSecoes(busca: string, secoes: Secao[] = SECOES): Secao[] {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean)
  if (termos.length === 0) return secoes
  return secoes.filter((s) => casa(s, termos))
}

/** A secao que fica aberta: a atual, se a busca ainda a acha; senao a primeira achada; sem achado, a atual. */
export function secaoAberta(atual: IdSecao, achadas: Secao[]): IdSecao {
  if (achadas.some((s) => s.id === atual)) return atual
  return achadas[0]?.id ?? atual
}
