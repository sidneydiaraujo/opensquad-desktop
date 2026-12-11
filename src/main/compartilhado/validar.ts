// Regras do repositorio compartilhado da conta (D68), puras. O endereco nunca leva senha nem token
// (o login fica no Gerenciador de Credenciais, na gaveta da conta, D42) e a copia nunca fica dentro
// das pastas das contas nem dos dados do Mãozinha.
import type { PerfilId } from '../../shared/model'

const TAMANHO_MAXIMO = 500

/** Confere e devolve o endereco aparado. Lanca a mensagem em portugues para a tela. */
export function validarUrl(texto: string): string {
  const url = texto.trim()
  if (url === '' || url.length > TAMANHO_MAXIMO) throw new Error('Endereço inválido')
  // espaco, aspas e caracteres de controle nao entram no argumento do git
  // eslint-disable-next-line no-control-regex
  if (/[\s"'`<>\u0000-\u001f\u007f]/.test(url)) throw new Error('Endereço inválido')
  let lido: URL
  try {
    lido = new URL(url)
  } catch {
    throw new Error('Endereço inválido')
  }
  if (lido.protocol !== 'https:') throw new Error('Use um endereço https://')
  // o usuario antes do @ e normal no Azure DevOps (https://org@dev.azure.com/...); senha, nunca
  if (lido.password !== '') throw new Error('Tire a senha ou o token do endereço: o login é pedido na primeira vez')
  if (lido.hostname === '' || lido.pathname.length < 2) throw new Error('Endereço inválido')
  return url
}

const BARRA = '\\'
const semBarraNoFim = (c: string): string => c.replace(/[\\/]+$/, '')
const normalizar = (c: string): string => semBarraNoFim(c.replace(/\//g, BARRA)).toLowerCase()

/** `filho` e `pai` ou fica dentro dele (sem diferenciar maiusculas, barra invertida ou normal). */
export function dentroDe(filho: string, pai: string): boolean {
  const f = normalizar(filho)
  const p = normalizar(pai)
  return f === p || f.startsWith(p + BARRA)
}

/** Lanca se a pasta for proibida para a copia. `home` = USERPROFILE, `dados` = pasta de dados do app. */
export function validarPasta(pasta: string, home: string, dados: string): string {
  const limpa = semBarraNoFim(pasta.trim())
  if (!/^[a-z]:[\\/]/i.test(limpa + BARRA)) throw new Error('Pasta inválida')
  if (dentroDe(limpa, dados)) throw new Error('Escolha uma pasta fora dos dados do Mãozinha')
  if (dentroDe(home, limpa)) throw new Error('Escolha uma pasta só para o repositório, não a pasta do usuário')
  if (dentroDe(limpa, home)) {
    const partes = normalizar(limpa).slice(normalizar(home).length + 1).split(BARRA)
    // ~/.claude* e ~/.codex*: o Mãozinha nunca escreve la (CLAUDE.md)
    if (/^\.(claude|codex)/.test(partes[0] ?? '')) {
      throw new Error('Escolha uma pasta fora das pastas das contas')
    }
  }
  return limpa
}

/** Onde a copia nasce quando o Sidney nao escolhe: <home>/Maozinha/compartilhado/<conta>. */
export function pastaPadrao(home: string, perfilId: PerfilId): string {
  return [semBarraNoFim(home), 'Maozinha', 'compartilhado', perfilId.replace(/[^a-z0-9-]/gi, '-')].join(BARRA)
}

/** Pasta compartilhada so abre quadro da conta dona (D68). Lanca para qualquer outra. Puro. */
export function exigirDona(repo: { compartilhadoDe?: PerfilId }, perfilId: PerfilId): void {
  if (repo.compartilhadoDe && repo.compartilhadoDe !== perfilId) {
    throw new Error('Esta pasta é o repositório compartilhado de outra conta: só ela abre quadros aqui')
  }
}
