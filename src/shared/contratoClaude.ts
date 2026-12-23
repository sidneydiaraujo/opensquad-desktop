// Contrato com o Claude Code (R4.21): tudo que o Mãozinha supoe sobre o claude.exe, num lugar so,
// com a versao em que cada item foi provado. A cada atualizacao do Claude, rode a prova
// `contrato-claude` (Claude de verdade, conta Pessoal, pede o ok do Sidney; nao manda mensagem) e,
// se tudo passar, troque `VERSAO_CONFERIDA`. Item que mudou: corrija aqui e no codigo que o usa.

/** Ultima versao do claude.exe em que a prova `contrato-claude` passou inteira. */
export const VERSAO_CONFERIDA = '2.1.357'

/** Nome do processo filho do PowerShell do quadro (terminais/filhos.ts, perfis/conta.ts). T29.1, 21/10. */
export const PROCESSO_CLAUDE = 'claude.exe'

/**
 * Program Status Protocol, OSC 7501 (terminais/status.ts, D16): os estados e motivos que o Claude
 * manda. Lido no 2.1.295; desde o 2.1.311 so manda estado depois do primeiro trabalho (D49).
 */
export const ESTADOS_OSC_7501 = ['working', 'blocked', 'done', 'idle', 'clear', 'error'] as const
export const MOTIVOS_OSC_7501 = ['permission', 'question', 'auth'] as const

/**
 * Ganchos (hooks) do --settings que dao o estado do agente (agentes/estadoPorGancho.ts, D63). Desde
 * o 2.1.317 o OSC 7501 nao chega: o ConPTY responde o DA1 da sondagem antes da resposta da Lousa e o
 * Claude registra "programStatus=no". Campos lidos: source, notification_type (permission_prompt,
 * elicitation_dialog, idle_prompt), message e last_assistant_message. Provado no 2.1.319 (09/11).
 */
export const EVENTOS_DOS_GANCHOS = [
  'SessionStart',
  'UserPromptSubmit',
  'PreToolUse',
  'PostToolUse',
  'Notification',
  'Stop',
  'StopFailure',
  // so marca que compactou (A17): o /compact de fora nao vira um segundo /compact da Lousa (D76)
  'PreCompact',
  'SessionEnd',
] as const

/**
 * Pausa entre o texto e o Enter: texto e Enter juntos o Claude trata como colagem e nao envia
 * (D21, 2.1.30x). Vale para tudo que a Lousa digita no agente (tela e main).
 */
export const PAUSA_ENTER_MS = 150

/** Ctrl+S: o "stash" da caixa do Claude; guarda o rascunho e limpa (A28, 2.1.317, 03/11). */
export const GUARDAR_CAIXA = '\x13'

/** Texto da descricao do /compact no menu de comandos (A28, 2.1.317): sem ele, a Lousa nao aperta Enter. */
export const TEXTO_MENU_COMPACT = 'Free up context'

/**
 * Esforco ao vivo (D70, 2.1.330, 22/11): `/effort` sem argumento abre um seletor (low..max, ←/→,
 * para no low e no max) em que `s` vale "so nesta sessao" e nao grava o padrao da conta; abre e
 * vale com o agente trabalhando (a proxima chamada ao modelo ja usa o nivel novo).
 */
export const TEXTO_MENU_EFFORT = "Set the model's effort level"
export const TEXTO_SELETOR_EFFORT = 'to use this session only'
export const TECLA_SO_ESTA_SESSAO = 's'

/**
 * Trabalhando, o Claude redesenha o contador da tela ("✻ Hatching… (4s · ↓ 190 tokens") pelo menos
 * uma vez por segundo, ate rodando ferramenta. Esc e Ctrl+C interrompem sem gancho nenhum (e nem
 * sempre escrevem "Interrupted"): terminal quieto por este tempo com o agente "trabalhando" quer
 * dizer que ele parou (D63, 2.1.319, 09/11).
 */
export const SILENCIO_DE_QUEM_PAROU_MS = 30_000

/** Chave do --settings que desliga a aceleracao da roda no Windows (A31, 2.1.318). */
export const SEM_ACELERACAO_DA_RODA = { wheelScrollAccelerationEnabled: false } as const

/** Opcoes da linha de comando que a Lousa usa (`claude --help`). */
export const OPCOES_DA_LINHA = ['--settings', '--resume', '--session-id', '--model', '--effort', '--mcp-config', '--add-dir', '--remote-control'] as const

/**
 * O servidor MCP do Mãozinha pelo --mcp-config (A19; blocos na F6, D81): no `/mcp` do Claude ele aparece com
 * este nome e "connected", com estas ferramentas (as mesmas de src/main/mcp/ferramentas.ts, que o teste confere).
 */
export const SERVIDOR_MCP = 'maozinha'
export const FERRAMENTAS_MCP = ['criar_colegas', 'esperar_colegas', 'ler_blocos', 'criar_blocos', 'atualizar_blocos'] as const

export interface ItemDoContrato {
  item: string
  provadoEm: string
  /** O que a prova `contrato-claude` confere (ou "manual" quando so da para ver com mensagem). */
  prova: string
}

/** O contrato inteiro, para a ARQUITETURA e para o teste que barra item sem versao. */
export const CONTRATO_CLAUDE: readonly ItemDoContrato[] = [
  { item: `processo ${PROCESSO_CLAUDE} filho do PowerShell`, provadoEm: '2.1.30x (21/10)', prova: 'temClaude ve o agente aberto' },
  { item: 'OSC 7501: pergunta "?" e resposta em teclas win32-input-mode', provadoEm: '2.1.295 (18/10)', prova: 'o Claude abre e nao reclama do terminal' },
  { item: `OSC 7501: estados ${ESTADOS_OSC_7501.join(', ')}`, provadoEm: '2.1.311', prova: 'manual; desde o 2.1.317 o Claude desliga (programStatus=no)' },
  { item: `ganchos de estado: ${EVENTOS_DOS_GANCHOS.join(', ')}`, provadoEm: '2.1.337 (04/12, PreCompact)', prova: 'o SessionStart traz "parado" ao abrir; /compact grava o PreCompact' },
  { item: 'linha de status em JSON pelo --settings (painel)', provadoEm: '2.1.304 (T17.0)', prova: 'o painel chega com modelo, esforco e limites' },
  { item: `${OPCOES_DA_LINHA.join(', ')} no claude --help`, provadoEm: '2.1.312', prova: 'claude --help lista todas' },
  { item: `menu do /compact com "${TEXTO_MENU_COMPACT}"`, provadoEm: '2.1.317 (03/11)', prova: 'digita /compact sem Enter, ve o texto e apaga' },
  {
    item: `/effort: menu "${TEXTO_MENU_EFFORT}", seletor "${TEXTO_SELETOR_EFFORT}", ${TECLA_SO_ESTA_SESSAO} sem gravar na conta, vale trabalhando`,
    provadoEm: '2.1.330 (22/11, D70)',
    prova: 'manual (provas/apoio/esforco-claude.mjs <pasta> rascunho: precisa mandar mensagem)',
  },
  {
    item: '--remote-control <nome>: conecta sozinho (sem a pergunta do /remote-control), aparece no app do Claude, vai junto com --resume e e arquivada ao sair',
    provadoEm: '2.1.332 (27/11, D71)',
    prova: 'manual (provas/apoio/celular-claude.mjs <pasta> abrir, com DEPURAR=<log>: state=connected)',
  },
  {
    item: `/mcp mostra "${SERVIDOR_MCP}" conectado, com ${FERRAMENTAS_MCP.join(', ')}`,
    provadoEm: '2.1.337 (06/12, F6)',
    prova: 'digita /mcp, ve o servidor conectado e o total de ferramentas ("✔ maozinha 5 tools")',
  },
  { item: 'Ctrl+S guarda e limpa a caixa', provadoEm: '2.1.317 (03/11)', prova: 'rascunho some da caixa com Ctrl+S' },
  { item: `pausa de ${PAUSA_ENTER_MS} ms antes do Enter (senao vira colagem)`, provadoEm: '2.1.30x (D21)', prova: 'manual (precisa mandar mensagem)' },
  { item: `trabalhando redesenha a tela; ${SILENCIO_DE_QUEM_PAROU_MS / 1000} s quieto = parou (Esc, Ctrl+C)`, provadoEm: '2.1.319 (09/11)', prova: 'manual (precisa mandar mensagem)' },
  {
    item: 'pergunta da pasta: "Trust this folder?", o caminho, "No, exit" marcado e "Yes, I trust this folder"; seta marca, Enter responde (terminais/preparo.ts)',
    provadoEm: '2.1.357 (23/12, D105)',
    prova: 'a prova `preparo` abre numa pasta nova e o Mãozinha responde sozinho',
  },
  { item: 'wheelScrollAccelerationEnabled no --settings', provadoEm: '2.1.318 (04/11)', prova: 'o Claude abre com o settings sem aviso de chave invalida' },
  {
    item: '--add-dir le a pasta e permissions.deny Edit(//c/...) barra salvar nela; --add-dir engole o que vem depois (so opcoes com -- depois dele)',
    provadoEm: '2.1.330 (21/11, D68)',
    prova: 'manual (claude -p: leu o skill.md, Write recusado na pasta, ok.txt criado na outra)',
  },
]
