# Fatia 48 — Claude e Codex em paralelo (D100)

Pedido do Sidney (15/12/2026): "vou adicionar um plano do codex, prepara tudo no mãozinha para paralelisar com duas contas, veja
se tem lacunas, erros para corrigir, detalhes que precisam ser melhorados".

## Levantamento (Codex CLI 0.175.0 instalado; nenhuma conta Codex logada neste PC)

**Erros**
- E1. O status de conta Codex era fixo em "sem login" (T1.4b adiada): o login do plano terminaria em "não deu certo" e o cartão
  ficaria "Sem login" para sempre.

**Lacunas do agente Codex** (o quadro digitava só `codex`)
- L1. Não recebia a regra do kanban, a dos colegas nem a dos blocos.
- L2. Não tinha as ferramentas do Mãozinha (MCP: criar colegas, ler e desenhar blocos).
- L3. Não retoma a conversa ao reabrir (o Codex não aceita id escolhido por fora, como o `--session-id` do Claude).
- L4. Sem estado (trabalhando, esperando, terminou): sem selo, sem repasse do time, sem `esperar_colegas`, e o atualizar
  sozinho conta o Codex como parado (pode fechar um Codex trabalhando).
- L5. `criar_colegas` só cria Claude na mesma conta: o líder não consegue mandar trabalho para a conta Codex.
- L6. O uso do plano (5 h e semana) do Codex não aparece no topo.
- L7. Modelo e esforço do cabeçalho só existem para o Claude.
- L8. Skills: o Codex lê `~/.agents/skills` e `.agents/skills` do repositório, não `claude-pessoal/skills`.

## O que o Codex 0.175 aceita (provado aqui, sem login)
- `-c developer_instructions=<texto>`: entra no prompt (`codex debug prompt-input`), com acentos e aspas tipográficas, digitado
  como o terminal digita (PowerShell 5.1, texto literal).
- `-c mcp_servers.maozinha.url=...`, `...bearer_token_env_var=MAOZINHA_MCP_CHAVE`, `...tool_timeout_sec=600`: o
  `codex mcp list --json` mostra o servidor HTTP com a chave por variável.
- `codex login status`: "Not logged in" e código 1 sem login. O executável nativo fica no pacote do npm
  (`node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe`).
- Ganchos (`hooks`) existem e são estáveis, mas todo gancho que não é gerenciado precisa ser aprovado no `/hooks`
  (a aprovação é pelo hash) ou rodar com `--dangerously-bypass-hook-trust`. `notify` só tem `agent-turn-complete`.

## Tarefas

- **T48.1 (agora):** status da conta Codex pelo `codex login status` (logado sim/não; e-mail e plano ficam vazios). Função pura
  que interpreta a saída e acha o exe, com teste. Não lê `auth.json`.
- **T48.2 (agora):** o agente Codex abre com a regra (kanban, colegas, blocos) em `developer_instructions` e com o servidor do
  Mãozinha por `-c`; a chave vai na variável `MAOZINHA_MCP_CHAVE` do terminal dele (nunca na linha de comando, que fica na tela).
- **T48.3 (depois do login):** retomar a conversa: achar a sessão nova do quadro em `<CODEX_HOME>/sessions` (só leitura) e
  reabrir com `codex resume <id>`.
- **T48.4 (depois do login, decisão do Sidney):** estado do Codex. Opção A: `notify` (só "terminou", sem aprovação). Opção B:
  ganchos pelo `-c` com `--dangerously-bypass-hook-trust` (estado completo, mas desliga a aprovação de ganchos naquela sessão).
- **T48.5 (depois da T48.4):** `criar_colegas` com a conta: o líder escolhe "codex" e o colega nasce na conta Codex logada.
- **T48.6 (depois do login):** uso do plano Codex no topo, se o Codex gravar os limites nos arquivos da sessão.
- **T48.7 (feita, D102):** modelo e esforço do Codex no cabeçalho (`-m`, `model_reasoning_effort`), com a lista de modelos
  da conta (`models_cache.json`, só leitura); o kanban e o uso no Novo quadro e nos Ajustes também passam a valer no Codex.
- **T48.8 (feita, D103):** o anel compacta o Codex pelo `/compact` dele; a vigia ignora as conversas do revisor
  (`codex-auto-review`), que davam "terminou" falso e tomavam o lugar da conversa do quadro.
- **L8 é decisão do Sidney:** ligar as skills por `[[skills.config]]` no `config.toml` da conta Codex (o Mãozinha não escreve
  lá) ou por junção em `~/.agents/skills` (que a conta da empresa também enxerga).

## Pronto quando (T48.1 e T48.2)
`npm run check` verde; teste das funções puras; o comando do Codex digitado no PowerShell 5.1 aceito pelo `codex mcp list` e
pelo `codex debug prompt-input`; item do roteiro para o login real.
