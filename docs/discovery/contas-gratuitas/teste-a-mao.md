# Resultado do teste à mão (08/12/2026, Sidney + Claude)

| Item | Resultado |
|---|---|
| OpenCode instalado | Sim, 1.19.6 (`npm install -g opencode-ai`; em `%APPDATA%\npm\opencode`). Ignorar a oferta da 2.0 (avisa breaking changes); a fatia é feita e provada na 1.19.x |
| OpenCode sem login | **Funciona sem conta nenhuma**: o modelo grátis "Big Pickle" (OpenCode Zen) respondeu ao "oi". O `/connect` não abre navegador, pede chave colada; não é preciso para o uso grátis |
| Onde o OpenCode grava | `~\.config\opencode` (config), `~\.local\share\opencode` (banco `opencode.db`, conversas), `~\.cache\opencode` (modelos), `~\.local\state\opencode` (`prompt-history.jsonl`, `model.json`, `kv.json`) |
| OpenCode isola por variável | **Sim**, com `XDG_CONFIG_HOME`, `XDG_DATA_HOME`, `XDG_CACHE_HOME` numa pasta nova: tudo foi para ela e o `opencode.db` padrão não mudou. **Mas** sem `XDG_STATE_HOME` o histórico do que se digita foi para a pasta padrão. Conta isolada = as **quatro** variáveis |
| Antigravity (`agy`) | **Não instalado.** CG-C fica fora desta execução (marcar `bloqueada: agy não instalado`, sem STATUS: BLOQUEIO) |
| Codex com conta Free | Não testado (o `codex` nem está no PATH deste terminal). Sem promessa de Codex grátis |

## O que isso decide para a CG-B
- Pasta da conta OpenCode `<pasta>` → `XDG_CONFIG_HOME=<pasta>\config`, `XDG_DATA_HOME=<pasta>\data`,
  `XDG_CACHE_HOME=<pasta>\cache`, `XDG_STATE_HOME=<pasta>\state`. A conta padrão roda sem nenhuma delas.
- Nunca passar `HOME`, `USERPROFILE` diferente, nem chave. Nunca ler `opencode.db`, `auth.json` ou o histórico.
- O quadro pode abrir sem login: o próprio CLI mostra o modelo grátis.
