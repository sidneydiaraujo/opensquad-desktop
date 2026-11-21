# Fatia 35 — Repositório compartilhado da conta (D68)

Pedido do Sidney (21/11/2026): "conexão com o repositório permitindo junto a minha conta com vpn
ligada que envie atualizações para lá e o uso das pastas do repositório da empresa de forma online
para o claude da empresa. Um exemplo disso é pastas compartilhadas com skills e informações da empresa
para compartilhar com todos, quero como usuário uma lista dessas pastas aqui na lateral".
Escolhas dele: envio **só por botão**; o Claude usa a pasta **só para leitura**; atualizar **ao abrir e
a cada 15 min**. Fora: criar PR e o agente dar push.

## Como funciona

1. **Ligar:** no cartão da conta, "Repositório compartilhado": endereço `https://` (Azure DevOps,
   GitHub ou outro) e a pasta onde a cópia fica (padrão `%USERPROFILE%\Maozinha\compartilhado\<conta>`).
   O main roda `git clone` com o ambiente **daquela conta** (`montarAmbiente`): o login vai para a
   gaveta da conta (`GCM_NAMESPACE`, D42). A VPN é do Windows; nada a configurar.
2. **Lateral:** seção "Compartilhado · <conta>", abaixo das pastas locais, com a árvore da cópia (o
   mesmo explorador, D15) e uma linha de estado: "atualizado há 3 min", "sem conexão (VPN ligada?),
   última atualização há 2 h" ou "3 alterações para enviar". Botões **Atualizar** e **Enviar (N)**.
3. **Atualizar (sozinho):** ao abrir o app e a cada 15 min. Só `git pull --ff-only`, e só com a cópia
   limpa; com alteração pendente, não baixa e avisa "envie antes". Automático roda com
   `GIT_TERMINAL_PROMPT=0` e `GCM_INTERACTIVE=never`: sem VPN ou sem login, falha rápido e calado.
4. **Enviar (só o clique do Sidney):** mostra a lista dos arquivos alterados e pede uma frase; o main
   faz `git add -A`, `git commit -m <frase>` e `git push` para a branch atual. Recusado (branch
   protegida, alguém enviou antes): mostra a resposta do git; nunca `--force`. Aqui o login pode
   abrir a janela da Microsoft.
5. **Claude da conta, só leitura:** todo agente Claude **dessa conta** abre com `--add-dir <pasta>` e,
   no settings do agente (o mesmo do D24), `permissions.deny` de `Edit`/`Write` dentro da pasta. Ele
   lê skills e informações quando precisar; não edita. Para editar, o Sidney abre um quadro **na
   própria pasta compartilhada** (ali não há trava) ou edita à mão, e envia pelo botão.

## Segurança e isolamento

- Só a conta dona recebe `--add-dir`; nenhuma outra conta enxerga a pasta (D6, D11).
- Endereço só `https://`, sem usuário/senha/token dentro (`https://x:y@...` é recusado); o login fica
  no Gerenciador de Credenciais, nunca no estado do Mãozinha.
- A pasta não pode ficar dentro de `~/.claude*`, `~/.codex*` nem da pasta de dados do Mãozinha.
- A tela manda só o id da conta e a frase do commit; endereço e pasta são conferidos no main.
- Variáveis novas na lista permitida: `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY` e
  `NODE_EXTRA_CA_CERTS` (redes de empresa com proxy ou certificado próprio). Nenhuma identifica conta.
- Recomendado ligar "login separado" (D42) na conta antes; sem ele, o push usa o login do PC e a
  tela avisa.

## Tarefas

| Id | O quê | Pronto quando |
|---|---|---|
| T35.1 | Modelo `Perfil.compartilhado = { url, pasta }`, validação pura (`compartilhado/validar.ts`) | testes: https ok, credencial na URL recusada, pasta proibida recusada |
| T35.2 | `compartilhado/git.ts`: clonar, estado (`status --porcelain`, à frente/atrás), atualizar, enviar | testes com um repositório "servidor" `--bare` em pasta temporária: clona, baixa, envia, recusa pull com alteração, "sem conexão" com endereço inalcançável |
| T35.3 | Serviço + agenda (ao abrir, 15 min) + canais IPC `compartilhado:*` (zod) | testes do serviço com git falso |
| T35.4 | `--add-dir` e `permissions.deny` nos agentes da conta | teste de `comandoAgente`/settings; prova `contrato-claude` segue verde |
| T35.5 | Tela: campo no cartão da conta, seção na lateral, Enviar com lista e frase | prova `compartilhado` (repositório `--bare` local, sem rede): liga, mostra a árvore, edita, envia, atualiza |
| T35.6 | Lista permitida com proxy e certificado | teste de `montarAmbiente` |
| T35.7 | Aceite do Sidney com o repositório real, VPN ligada | itens novos no `docs/aceite/roteiro.md` |

Nada desta fatia lê ou toca repositório da empresa: as provas usam só repositório local de teste. O
primeiro uso real é o aceite (T35.7), feito pelo Sidney na conta Empresa.
