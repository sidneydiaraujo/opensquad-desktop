# Kanban ao vivo — brief das duas propostas (12/12/2026)

## O pedido do Sidney
Hoje o kanban é só um `KANBAN.md` que os agentes editam. Ele quer um **quadro visual ao vivo**: conforme o agente
trabalha, o card passa de etapa em etapa sozinho, animado.
- Botão no cabeçalho do terminal (o mesmo do kanban de hoje, `KanbanDoQuadro.tsx`) abre uma **etiqueta (label)
  presa ao lado do terminal**, ligada a ele, mostrando as etapas acontecendo.
- Padrão: a gestão visual **de um terminal só**. Se o usuário ligar vários terminais ao mesmo kanban, vê todos.
- **Colunas:** as sete etapas que já existem (`ETAPAS` em `src/main/kanban/kanban.ts`): Pendente, Em definição,
  Executando, Testando, Bloqueado / aguardando decisão, Aguardando commit, Concluído.
- **Card:** skill ou agente que trabalha nele · o que está fazendo, curto · tempo de trabalho (do início ao fim
  do trajeto) · bloqueio ou pedido de permissão aparece para o usuário (e chama atenção).
- **Animação:** do design system do Mãozinha, com **uma cor por etapa**.
- **Etiqueta:** dentro do design system, pequena, pode ser **minimizada** e **maximizada** sem perder a cara.
- Quer **duas propostas** para avaliar a animação funcionando com o design completo antes de aprovar.

## De onde vem o dado (para a proposta ser possível de construir)
- Cards e etapas: o `KANBAN.md` (`- **nome** · tarefa · HH:MM` em cada seção `##`). O main já vigia arquivos.
  Campo novo opcional no card: `· skill: <nome>`.
- Estado do agente ao vivo, por gancho (`AvisoAgente` em `src/shared/model.ts`): `trabalhando`, `esperando`
  (motivo `permissao`, `pergunta`, `login`), `terminou`, `parado`, `erro`. Pedido de permissão = card com alerta.
- Tempo: do momento em que o card aparece até chegar em Concluído.

## Design system (obrigatório)
- Tokens: `src/renderer/src/estilos/tokens.css` (fontes, raios `--r-objeto 20px`, `--r-interno 12px`,
  `--r-pilula`, transição `--t`, vidro) e as cores dos temas em `src/renderer/src/temas/claro.ts` e `escuro.ts`
  (`--chao`, `--papel`, `--papel-2`, `--tinta`, `--tinta-2`, `--tinta-3`, `--linha`, `--marca` turquesa,
  `--trab` trabalhando, `--esp` esperando, `--perigo`…). Leia `contrato.ts` para os nomes.
- Referência viva do visual: `docs/discovery/front-novo/proposta-c/` (index.html, estilo.css) e as fotos em
  `provas/saida/front-fotos-*`. Cabeçalho de quadro: `src/renderer/src/estilos/quadro-cabecalho.css`.
- Cores por etapa: derivar dos tokens (nada de cor solta fora da paleta); contraste ≥ 4,5:1 no texto (D86).
- `prefers-reduced-motion`: sem movimento, só troca de estado.

## Entrega de cada proposta
Pasta `docs/discovery/kanban-vivo/proposta-<a|b>/` com:
- `index.html` estático, sem dependências, que abre direto no navegador (pode copiar os tokens para um CSS local).
- Mostra um **terminal do Mãozinha** (cabeçalho + área de terminal falsa) com o botão do kanban e a etiqueta ligada
  a ele, e uma **simulação automática**: os cards nascem, andam entre as colunas com a animação, um pede
  permissão (alerta), outro trava em Bloqueado, outro chega em Concluído com o tempo total.
- Estados pela URL: `?tema=escuro`, `?modo=min`, `?modo=max`, `?varios=1` (três terminais ligados a um kanban,
  com a cor/identidade de cada agente), `?parado=1` (congela a simulação num momento rico, para foto).
- `LEIAME.md` curto: a ideia, decisões, como a animação funciona, o que seria preciso no app para construir.
- Teto de 350 linhas por arquivo (divida em `index.html`, `estilo.css`, `app.js`…).
