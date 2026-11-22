# Fatia 36 — Atualizar sozinho quando parado (D69)

Pedido do Sidney (22/11/2026): "antes de gerar uma nova versão vc pode gerar uma forma de atualizar
automaticamente quando o aplicativo estiver inativo?". Escolha dele: a versão nova vem de uma **pasta
deste PC**, sem publicar nada e sem dependência nova.

## Como funciona

1. **Entrega:** o `npm run dist`, depois de gerar o instalador, roda `scripts/preparar-atualizacao.mjs`:
   copia `release/Maozinha Setup X.exe` para `%APPDATA%\lousa-ia\atualizacao\` e grava ao lado o
   `pronta.json` (`versao`, `arquivo`, `sha256`).
2. **O Mãozinha instalado** olha essa pasta ao abrir e a cada 2 min. Versão maior que a dele e hash
   conferido: avisa na barra de cima ("0.4.17 pronta · instala quando o PC ficar parado" + "Instalar
   agora").
3. **Parado** = ninguém mexe no PC há 10 min (`powerMonitor.getSystemIdleTime`), nenhum agente
   trabalhando nem esperando você, e nenhum terminal comum com programa rodando (o PowerShell sem
   processo filho). Aí o main chama o instalador em silêncio (`/S --force-run`) e fecha; o instalador
   troca os arquivos e abre o Mãozinha de novo, que volta com a lousa e retoma os agentes.
4. **Sem laço:** a tentativa fica anotada (`tentativa.json`); a mesma versão só é tentada de novo
   depois de 6 h. Já na versão nova (ou mais nova), a pasta é limpa.
5. Só no app instalado (`app.isPackaged`). No `npm run dev`, smoke e provas, nada roda sozinho; a prova
   `atualizar` usa um instalador de mentira e não fecha o app.

## Segurança

- Só um arquivo com o nome `Maozinha Setup X.Y.Z.exe`, dentro da pasta, com o SHA-256 do
  `pronta.json`. A pasta é do próprio usuário (a mesma confiança da pasta onde o app está instalado).
- O comando do instalador é fixo; o caminho vem da pasta conferida, nunca da tela.
- A tela só recebe a versão e só pode pedir "instalar agora".

## Tarefas

| Id | O quê | Pronto quando |
|---|---|---|
| T36.1 | Regras puras (`atualizar/regras.ts`): versão, `pronta.json`, parado, o que fazer | testes |
| T36.2 | `Atualizador` (varredura, hash, tentativa, instalar) e a montagem com o Electron | testes com disco falso |
| T36.3 | `scripts/preparar-atualizacao.mjs` no `dist` | teste do script |
| T36.4 | Aviso na barra de cima e "Instalar agora" (canal `app:atualizacao*`) | prova `atualizar` |
| T36.5 | Aceite: instalar a 0.4.16 à mão uma vez; a 0.4.17 em diante chega sozinha | item no roteiro |
