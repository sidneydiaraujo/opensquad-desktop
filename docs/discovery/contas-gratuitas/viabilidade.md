# Contas gratuitas no Mãozinha: viabilidade técnica

Estudo de 08/12/2026, feito pelo Opus a pedido do Sidney. A ideia é usar contas grátis (Gemini, DeepSeek, GPT,
Nano Banana e outras) como quadros da lousa. Assim, uma pesquisa simples ou um chat não gasta o plano do Claude
nem mistura contextos. Ele também pediu um selo que diga se a conta é **grátis** ou **pro**. **Nada foi
implementado.**

> **Cuidado com as fontes:** quase todas são blogs de terceiros, e os limites dos planos grátis mudam todo mês.
> Antes de implementar, confira cada número na página oficial e no próprio programa (`/status`, `/models`).

## 1. Resposta curta

**É possível, mas não do jeito "uma conta grátis de cada marca, como terminal".** Em dezembro de 2026, quase todas
as marcas fecharam o plano grátis na linha de comando:

| O que ele citou | Tem programa de terminal oficial? | Grátis no terminal hoje? | Veredito |
|---|---|---|---|
| **Gemini** | Sim. O Gemini CLI virou **Antigravity CLI (`agy`)** em 18/06/2026 | **Sim**, com uma conta Google pessoal: cota semanal, sem número publicado | ✅ Melhor candidato |
| **GPT (ChatGPT Free)** | Sim, o Codex, que o Mãozinha já suporta | Fontes dizem que o Free **não** usa o Codex no terminal (só a partir do Plus) | ⚠️ Testar com uma conta Free antes de prometer |
| **DeepSeek** | Não | O chat do site é grátis. A API é paga por uso (barata), sem plano grátis confiável | ❌ No terminal só pago, ou via OpenCode/OpenRouter |
| **Nano Banana** | Não é chat: é o modelo de **imagem** do Google | A API de imagem é só paga. Grátis só no app ou site do Gemini, com limite | ❌ Não vira terminal |
| *Extra:* **OpenCode** (código aberto) | Sim | **Sim.** Traz uma lista que roda de modelos grátis (inclui o DeepSeek V4.1 Flash Free), com limite por dia | ✅ Bom para "DeepSeek grátis" |
| *Extra:* **OpenRouter** (pelo OpenCode) | Pelo OpenCode | **Sim.** Modelos `:free`: 50 pedidos por dia, ou 1 000 por dia depois de comprar US$ 10 uma vez | ✅ Reserva |
| *Extra:* **Ollama** (modelo no próprio PC) | Sim | Sim, sem limite, mas o PC precisa de placa de vídeo boa | 🟡 Fraco para este PC |
| *Extra:* **Qwen Code** | Sim | **Não mais.** O plano grátis acabou em 15/04/2026 | ❌ |

**Recomendação:** começar com **duas** contas novas de terminal: **Antigravity** (Gemini grátis) e **OpenCode**
(DeepSeek e outros grátis, com OpenRouter de reserva). Para o "chat simples", que é o que ele mais descreveu,
vale um **quadro de site**, um tipo novo de quadro que abre o site oficial (ChatGPT, DeepSeek, Gemini) dentro da
lousa. Esse é o único jeito de usar o plano grátis do ChatGPT, do DeepSeek e do Nano Banana, porque eles só são
grátis no site.

## 2. Por que dá, no código de hoje

Hoje uma conta é um **provedor** (`'claude' | 'codex'`, em `src/shared/model.ts`) mais **uma** pasta de
configuração, passada por **uma** variável (`CLAUDE_CONFIG_DIR` ou `CODEX_HOME`, em
`src/main/perfis/ambiente.ts`). O comando sai de `src/main/terminais/comandos.ts`. Por isso, um provedor novo é,
no mínimo:

1. **Tipo e schema:** `Provedor` ganha `'antigravity' | 'opencode'`, e o zod de `estado/esquema.ts` e de
   `handlers/perfis.ts` aceita os valores novos.
2. **Comando:** `agy` ou `opencode` em `comandos.ts`.
3. **Isolamento:** a variável da pasta da conta em `VARIAVEL_DA_CONTA`. **É o ponto que mais precisa de
   confirmação:**
   - O OpenCode segue o padrão XDG do Linux (`XDG_CONFIG_HOME` e `XDG_DATA_HOME`). Seriam **duas** variáveis
     por conta, e a regra de hoje é "uma variável". Isso pede uma decisão nova no `DECISOES.md`.
   - Ainda não sei se o `agy` aceita trocar a pasta por variável. Se não aceitar, ele só pode ter **uma** conta
     (a padrão), sem a segunda lado a lado.
4. **Detectar e login:** detectar se o programa está instalado, como `detectar.ts` já faz com o `codex`. O login
   acontece **dentro do terminal**, como no Codex. O Mãozinha nunca lê a chave nem o token: o próprio CLI guarda
   o login na pasta dele (o OpenCode, por exemplo, guarda no `auth.json` dele, e não lemos esse arquivo, como já
   fazemos com o do Codex).
5. **Avisos "não funciona com este provedor":** 23 arquivos citam o provedor. Quase tudo que é especial do
   Mãozinha só existe no Claude:
   - anel de contexto;
   - estado (trabalhando, esperando);
   - compactar;
   - hibernar;
   - pedir colegas;
   - ler e desenhar na lousa (MCP).

   Uma conta nova entra como o Codex entrou: **terminal que funciona, sem esses extras**.

**Mantém a regra de ouro:** a tela só manda o id do quadro, e o main monta o ambiente do zero. Nenhuma chave
entra no ambiente do terminal.

### O que **não** funciona numa conta grátis (para não frustrar)

- **Sem anel e sem estado no começo.** Antigravity e OpenCode têm um jeito próprio de avisar o estado (ganchos,
  plugins), e cada um seria uma fatia à parte.
- **Ler e desenhar na lousa:** os dois aceitam MCP, então dá para ligar o servidor `maozinha`. Mas isso também é
  uma fatia à parte e precisa da prova "contrato" de cada um, como a `contrato-claude`.
- **Limites que somem do nada.** O plano grátis muda sem aviso (o Gemini CLI, o Qwen e a API de imagem do Nano
  Banana mudaram em 2026). O app precisa mostrar o erro do CLI com clareza ("a cota grátis acabou"), não travar.
- **Privacidade:** no plano grátis do Google e em vários modelos grátis do OpenRouter e do OpenCode, **o que você
  manda pode ser usado para treinar o modelo**. Para coisa de cliente ou da empresa, nunca use conta grátis. O
  selo precisa lembrar disso (seção 4).

## 3. O "quadro de site" (para chat e imagem grátis)

É um quadro que mostra o site oficial (`chatgpt.com`, `chat.deepseek.com`, `gemini.google.com`) dentro da lousa,
como uma aba de navegador.

- **Isolamento:** cada conta ganha a própria sessão do Electron (`partition: 'persist:site-<id>'`). Os cookies
  de uma conta nunca veem os de outra nem os do Mãozinha. É o equivalente, num site, à pasta separada de cada
  conta.
- **Segurança do Electron:** o `<webview>` fica desligado (`secureWebPreferences`). O certo é uma
  `WebContentsView`, criada pelo **main**, com sandbox, sem preload e sem Node. A tela só manda o id do quadro e
  o main abre a URL de uma lista fechada, nunca uma URL que venha da tela. Esse é o ponto que mais pede a revisão
  do `security-reviewer`.
- **Login do Google bloqueado:** o Google recusa login dentro de navegador embutido desde 2021 ("Este navegador
  ou app pode não ser seguro"). Por isso, o **Gemini e o Nano Banana pelo site quase certamente não logam no
  quadro.** ChatGPT e DeepSeek com e-mail e senha devem funcionar; o botão "Entrar com Google" deles, não.
  **Precisa de prova antes de prometer.**
- **Sem automação:** o Mãozinha **não** manda texto para o site nem lê o que ele responde. Isso quebraria os
  termos de uso e pararia de funcionar a cada mudança no site. O quadro de site é só para você usar com a mão. É
  por isso que ele não entra no "mandar ao agente" nem no time.
- **Desempenho:** cada quadro de site é um Chrome inteiro (~150 a 300 MB). Deveria dormir como os agentes dormem.

## 4. Selo "grátis" ou "pro"

| Conta | Como saber | Confiável? |
|---|---|---|
| Claude | `claude auth status --json` já traz o `subscriptionType`, e o app já o lê (`perfis/conta.ts`) | ✅ automático |
| Codex | O plano fica no `auth.json`, que **nunca** lemos. Talvez o `/status` dentro do terminal mostre | 🟡 informado por você ao criar a conta |
| Antigravity, OpenCode | Não há comando conhecido que diga o plano | 🟡 informado por você ao criar a conta |
| Quadro de site | Não dá para saber sem ler a página | 🟡 informado por você |

**Proposta:** na janela "nova conta", um campo **Plano: Grátis / Pago**, que já vem certo quando dá para detectar
(Claude). O selo aparece:

- no cabeçalho do quadro, com uma etiqueta "GRÁTIS" num tom neutro (cinza-esverdeado, não o laranja do Claude);
- na lista de contas da lateral;
- na janela "novo quadro", para você escolher a conta grátis antes de abrir.

A dica da etiqueta diz: "Conta grátis: limite curto, e o que você manda pode treinar o modelo. Não use com dado de
cliente."

## 5. Tamanho e ordem (proposta de fatias)

| Fatia | O quê | Tamanho | Risco |
|---|---|---|---|
| A | Selo grátis ou pago em todas as contas (campo + etiqueta) | Pequeno | Baixo |
| B | Provedor **OpenCode** (terminal, isolamento por XDG, detectar, avisos), com prova sem conta real e uma real | Médio | Médio: precisa de uma decisão sobre as duas variáveis |
| C | Provedor **Antigravity** (igual à B) | Médio | Médio: confirmar se dá para isolar a pasta; senão, só uma conta |
| D | **Quadro de site** (ChatGPT e DeepSeek; Gemini só se o login passar) | Grande | Alto: segurança do Electron e login do Google |
| E | Anel e estado no OpenCode ou no Antigravity | Médio cada | Médio |
| F | MCP da lousa no OpenCode ou no Antigravity | Médio cada | Médio |

**Antes de qualquer fatia, um teste de 30 minutos à mão:**

1. instalar o `agy` e o `opencode`;
2. logar com uma conta grátis;
3. ver onde cada um guarda o login e se aceita trocar a pasta por variável;
4. com uma conta ChatGPT Free, rodar o `codex` e ver se entra.

Isso decide B, C e o Codex Free de uma vez. Instalar programa novo no PC é uma dependência nova, e pede o ok
do Sidney (CLAUDE.md, "Quando parar e perguntar").

## Fontes (consultadas em 08/12/2026)

- Gemini CLI e Antigravity: [vibecodeapp](https://www.vibecodeapp.com/docs/guides/gemini-cli),
  [fastero](https://fastero.com/blog/gemini-cli), [toolfolio (agy)](https://toolfolio.com/articles/what-is-google-antigravity-cli-agy-how-to-install-and-use-it-free-limits-and-how-it-compares-to-claude-code-codex-and-gemini-cli),
  [quotum](https://quotum.app/guides/antigravity-usage-limits)
- Codex no Free: [eesel](https://www.eesel.ai/blog/openai-codex-free-access-explained),
  [morphllm](https://www.morphllm.com/codex-pricing), [usagebar](https://usagebar.com/blog/codex-free-tier-limits)
- DeepSeek: [powerfulai](https://www.powerfulai.tools/blog/is-deepseek-free),
  [costgoat](https://costgoat.com/pricing/deepseek)
- Nano Banana: [felloai](https://felloai.com/is-nano-banana-free/),
  [aifreeapi](https://www.aifreeapi.com/en/posts/nano-banana-2-free)
- Qwen Code: [gncrypto](https://www.gncrypto.news/news/alibaba-cuts-qwen-code-free-requests-100/)
- OpenCode: [awesome-free-ai-coding](https://mvalentsev.github.io/awesome-free-ai-coding/providers/opencode/)
- OpenRouter: [limites oficiais](https://openrouter.ai/docs/api-reference/limits)
- Login do Google em navegador embutido:
  [Google Developers Blog](https://developers.googleblog.com/2021/06/upcoming-security-changes-to-googles-oauth-2.0-authorization-endpoint.html)
