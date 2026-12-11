# Fatia 45 — Sai o OpenCode; terminal grátis só sem vazamento (11/12/2026)

## Por quê
Em 11/12 o Sidney achou que o OpenCode padrão (modelo grátis `big-pickle`, que pode treinar com o que recebe) tinha lido
a pasta da conta da empresa (`~/.claude`) e copiado 15 skills para `~/.agents/skills`. O OpenCode roda com acesso à pasta
inteira do usuário e o modelo padrão dele guarda e pode treinar. Decisão dele: "os terminais gratuitos não serão aceitos
se tiverem esses problemas de vazamento"; sai o OpenCode do Mãozinha e do PC; os **chats de site** (ChatGPT, DeepSeek,
Gemini, D91) ficam, só para pesquisa.

## Já feito fora do código (11/12, claude-53)
- `npm uninstall -g opencode-ai`; apagadas `~/.config/opencode`, `~/.local/share/opencode`, `~/.cache/opencode`,
  `~/.local/state/opencode`, `%TEMP%\opencode`, `~/.local/share/opentui`, a quarentena das 15 skills e restos de `~/.gemini`.
- O estado do Mãozinha instalado não tinha conta nem quadro OpenCode.

## T45.1 — Tirar o provedor do código
- `src/shared/model.ts`: `PROVEDORES = ['claude', 'codex'] as const`; sai `opencode` de `NOME_DO_PROVEDOR` e dos comentários;
  `temLogin` some ou vira sempre verdadeiro (escolha a costura menor e ajuste quem chama).
- Tudo que o compilador apontar em `src/` (perfis/ambiente: as quatro `XDG_*` somem; detectar, conta, servico, terminais/alvo e
  comandos, blocos/abrir e enviar, compartilhado/validar, montar/base, tela: NovaConta, JanelaLogin, PassosLogin, CartaoConta,
  CartaoContaConfig, icones, pastaDaConta, contaResumo, secoes, NovoTipo, abaDaConta, topo/uso).
- **Estado antigo:** um perfil salvo com `provedor: 'opencode'` é tratado como provedor desconhecido (o mesmo caminho do
  `'gemini'` no `esquema.test.ts`): o app abre, a conta e os quadros dela somem, nada quebra. Teste disso no `esquema.test.ts`.
- `montarAmbiente()` não pode mais emitir nenhuma `XDG_*`: teste que confere isso.
- Testes: tire os casos de OpenCode, mantenha os de Claude e Codex.

## T45.2 — Provas
- Apagar `provas/apoio/falso-opencode.mjs`, `provas/apoio/provedor-novo.mjs`, `provas/cenarios/provedor-novo.js` e as
  entradas do OpenCode em `provas/estados.mjs`; tirar `provedor-novo` do `provas/README.md` e da tabela do `CLAUDE.md`.

## T45.3 — Docs
- `docs/DECISOES.md`: **D96** — sai o OpenCode (substitui a D92). Regra nova: terminal de IA grátis só entra se o modelo
  não guardar nem treinar com o conteúdo **e** não puder ler fora da pasta do quadro sem pedir; chat de site fica para
  pesquisa (nada de código, dado pessoal ou da empresa colado nele).
- `docs/ARQUITETURA.md` e `docs/FUNCIONALIDADES.md`: tirar o OpenCode (regra das XDG inclusive). `CLAUDE.md`: tirar a linha
  "Conta OpenCode (D92)…" e o `provedor-novo`.
- `docs/aceite/roteiro.md`: itens do OpenCode marcados "retirado na Fatia 45 (D96)".
- `docs/ESTADO.md` (seção da próxima versão) e diário de 12/2026: uma linha.
- `docs/CODEBASE_MAP.md`: tirar as menções.

## Pronto quando
`git grep -i opencode -- src provas` sem resultado; `npm run check` verde; `npm run smoke` verde; provas `fatia8`,
`lateral` e `front-fotos` verdes; um commit `feat: remove OpenCode provider (Fatia 45, D96)`.
