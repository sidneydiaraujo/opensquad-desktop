# CG-D2a · Os 9 sites, o login com Google e o aviso "programa não instalado"

Leia antes `briefs/_comum.md`, `briefs/CG-D1.md` (a parte do main que já existe), a **D91** em `docs/DECISOES.md`,
`src/main/sites/lista.ts` (+ teste) e `src/main/sites/view.ts`. Outro colega (CG-D2b) faz **ao mesmo tempo** a tela do
quadro de site em `src/renderer/src/lousa/**` e as provas: não toque lá.

O Opus já trocou `SITE_IDS` em `src/shared/model.ts` para os 9 ids:
`chatgpt, deepseek, gemini, claude, copilot, perplexity, grok, lechat, qwen`. O `tsc` do node quebra em `lista.ts`
até você completar o `SITES`: é esperado.

## O que fazer

1. **Lista fechada dos 9 sites** em `src/main/sites/lista.ts`. Os domínios de login ficam em constantes nomeadas e
   entram só nos sites que oferecem aquele login (decisão do Sidney: liberar o login Google):
   - `LOGIN_GOOGLE = ['accounts.google.com', 'accounts.google.com.br', 'accounts.youtube.com', 'consent.google.com']`
   - `LOGIN_MICROSOFT = ['login.live.com', 'login.microsoftonline.com', 'account.live.com']`
   - `LOGIN_APPLE = ['appleid.apple.com']`

   | id | nome | início | domínios próprios | logins |
   |---|---|---|---|---|
   | chatgpt | ChatGPT | `https://chatgpt.com/` | `chatgpt.com`, `openai.com` | Google, Microsoft, Apple |
   | deepseek | DeepSeek | `https://chat.deepseek.com/` | `deepseek.com` | Google |
   | gemini | Gemini | `https://gemini.google.com/` | `gemini.google.com` | Google |
   | claude | Claude | `https://claude.ai/` | `claude.ai` | Google |
   | copilot | Copilot | `https://copilot.microsoft.com/` | `copilot.microsoft.com` | Microsoft, Google, Apple |
   | perplexity | Perplexity | `https://www.perplexity.ai/` | `perplexity.ai` | Google, Apple |
   | grok | Grok | `https://grok.com/` | `grok.com`, `x.ai` | Google, Apple |
   | lechat | Le Chat | `https://chat.mistral.ai/` | `mistral.ai` | Google, Microsoft |
   | qwen | Qwen | `https://chat.qwen.ai/` | `qwen.ai` | Google |

   Nunca `google.com`, `microsoft.com`, `live.com`, `apple.com` ou `x.com` inteiros (abririam o domínio todo).
   **Testes** novos em `lista.test.ts`: o início de cada um dos 9 é permitido; `accounts.google.com` e
   `accounts.google.com.br` valem no ChatGPT e no DeepSeek; `login.live.com` vale no Copilot e **não** no DeepSeek;
   `www.google.com`, `google.com`, `accounts.google.com.evil.io`, `evilaccounts.google.com`, `mail.google.com` e
   `http://accounts.google.com` não valem em nenhum; nenhum domínio aparece com `http`, barra, porta ou maiúscula.
2. **Link para fora em prova.** Com a origem de prova ativa (`extra` em `view.ts`), `abrirNoNavegador` **não** chama
   `shell.openExternal`: só faz `log('info', 'site: abriria fora (prova)', link)`. O evento `fora-da-lista` continua
   saindo igual (o cenário `quadro-site` do colega confere por ele). Fora de prova, nada muda.
3. **Programa não instalado no login.** Hoje `shellLogin` em `src/main/terminais/comandos.ts` roda
   `codex login; exit $LASTEXITCODE`; sem o `codex` instalado o PowerShell dá erro, `$LASTEXITCODE` fica vazio, o
   terminal sai com **0** e a janela diz só "O login não terminou" (aconteceu com o Sidney). Troque por um comando
   que confere antes, por exemplo
   `if (Get-Command codex -ErrorAction SilentlyContinue) { codex login; exit $LASTEXITCODE } else { Write-Output ('LOUSA-SEM-' + 'PROGRAMA'); exit 127 }`
   (o mesmo para `claude auth login` com `claude`). Teste em `comandos.test.ts`.
   Na tela de login (`src/renderer/src/componentes/`):
   - `login.ts`: `faltaPrograma(bruto: string): boolean` (acha o marcador `LOUSA-SEM-PROGRAMA` na saída limpa) + teste;
   - `useLogin.ts`: fase nova `'sem-programa'` quando o terminal sai e `faltaPrograma(saida)` (não precisa chamar
     `atualizarConta`);
   - `PassosLogin.tsx` / `JanelaLogin.tsx`: o texto da fase depende da IA da conta. Título
     "O Codex não está instalado neste PC" (ou "O Claude Code…"); sub: "Instale e clique em Tentar de novo." e, embaixo,
     o comando para copiar (`npm install -g @openai/codex` ou `npm install -g @anthropic-ai/claude-code`), com o mesmo
     botão de copiar que a janela já usa para o link. A animação é a de `falhou`. Leia `JanelaLogin.tsx` para ver como
     a IA da conta chega até lá; se não chegar, passe o `provedor` pelo caminho mais curto.
4. **D91** em `docs/DECISOES.md`: acrescente um parágrafo "Ampliação (pedido 11)": os 9 sites, os domínios de login
   por site e por que nunca o domínio inteiro do Google/Microsoft/Apple; o Google pode recusar login em navegador
   embutido, e isso só o teste à mão mostra.

## Pode tocar

- `src/main/sites/lista.ts`, `lista.test.ts`, `src/main/sites/view.ts` (só o item 2)
- `src/main/terminais/comandos.ts`, `comandos.test.ts`
- `src/renderer/src/componentes/login.ts`, `login.test.ts`, `useLogin.ts`, `PassosLogin.tsx`, `JanelaLogin.tsx`
  (e o componente que passa a conta para a `JanelaLogin`, se precisar de uma prop a mais)
- `docs/DECISOES.md` (só a D91)

## Não pode

- `src/renderer/src/lousa/**`, `provas/**` (é a CG-D2b); `src/shared/**` (o Opus já mexeu).
- Afrouxar `urlPermitida`, as proteções da `view.ts` ou o isolamento (`montarAmbiente`).

## Pronto quando

- `npx vitest run src/main/sites src/main/terminais/comandos.test.ts src/renderer/src/componentes` verde;
  `npx tsc --noEmit -p tsconfig.node.json` limpo (o da tela pode quebrar só por arquivo da CG-D2b: diga qual);
  `npx eslint` limpo nos tocados; nenhum arquivo passa de 350 linhas.
