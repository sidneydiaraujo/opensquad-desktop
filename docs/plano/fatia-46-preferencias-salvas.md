# Fatia 46 — Ajustes que ficam salvos de verdade (12/12/2026)

## O defeito (com evidência)
O Sidney deixa o anel de contexto "sempre" visível e, depois de fechar e abrir, ele volta ao padrão.
- As escolhas da tela (anel, compactar sozinho, letra, gaveta, leitor fixo, largura do leitor, minimapa,
  árvore do explorador, temas/preferências…) moram no `localStorage` do Chromium
  (`%APPDATA%\lousa-ia\Local Storage\leveldb`). O tema escapa porque também vai para `aparencia.json` no main.
- O `leveldb` do app instalado foi **recriado do zero** em 11/12/2026 12:37 (MANIFEST-000001): é a hora da
  instalação da 0.5.1. Banco recriado = todas as escolhas da tela voltam ao padrão.
- O registro mostra o mesmo padrão em **toda** atualização desde a 0.4.17: `instalando a X` → `Mãozinha fechou`
  → ~1 s depois **a versão antiga abre de novo** (sem fechar depois). O instalador (`/S --force-run`, 3 s depois)
  derruba esse processo no meio, com o `leveldb` aberto: banco corrompido → o Chromium o recria vazio.
- Nada no código chama o exe de novo (sem `relaunch`, sem `execPath`; ganchos são `findstr`); quem reabre ainda
  não foi identificado.

## T46.1 — Preferências da tela num arquivo do main
- Novo `preferencias.json` em `userData`, escrito pelo main com gravação atômica (arquivo temporário + rename),
  como o `estado.json`. Canais novos em `src/shared/ipc.ts` (ler tudo / gravar uma chave), `handle()` com zod no
  main, preload. Chaves permitidas: lista fechada (as chaves de `localStorage` que existem hoje).
- Na tela: um módulo único (ex.: `src/renderer/src/preferencias/loja.ts`) que carrega tudo **uma vez** na
  abertura (antes do primeiro desenho) e responde `ler(chave)` de forma síncrona, como o `localStorage` faz hoje;
  `gravar(chave, valor)` atualiza a memória na hora e manda ao main. Todos os pontos que hoje usam
  `localStorage` (≈27: `contexto.ts`, `fonte.ts`, `tema.ts`, `gaveta.ts`, `leitorFixo.ts`, `useLargura.ts`,
  `useArvore.ts`, `preferencia.ts`, `temas/preferencias.ts`, `useContarCompactar.ts`…) passam por ele.
- **Migração:** na primeira abertura, se o arquivo não existe, copia o que houver no `localStorage` para ele.
- Regra pura com teste: validação das chaves e mescla. Valor ruim cai no padrão só no próprio campo.

## T46.2 — Fechar sem perder
- Antes de `app.quit()` no instalador (`src/main/atualizar/montar.ts`) e no fechar normal: `await
  session.defaultSession.flushStorageData()` e gravação pendente das preferências concluída.
- Diagnóstico de quem reabre: na linha `Mãozinha X abriu`, registrar também o processo pai (nome e pid, via
  `wmic`/`Get-CimInstance` com prazo curto, sem travar a abertura) e se veio com `--force-run`. Só registro.

## T46.3 — Botão "Salvar" nos Ajustes
- Rodapé fixo da janela de Ajustes: botão **Salvar** + texto de estado ("Tudo salvo · 09:41" / "Salvando…").
- As mudanças continuam valendo na hora (prévia ao vivo) e são gravadas sozinhas; o Salvar força a gravação no
  disco (`preferencias.json` + flush) e confirma. Nunca descarta nada se o usuário fechar sem clicar.
- No visual do design system (tokens.css), claro e escuro.

## Pronto quando
`npm run check` verde, `npm run smoke` verde, prova nova `preferencias` (muda o anel para "sempre", fecha o app à
força com `kill`, abre de novo e o anel segue "sempre"; o botão Salvar mostra "Tudo salvo"), `front-fotos` verde
com foto dos Ajustes; um commit `fix: settings saved to a file in main and Save button (Fatia 46)`.
