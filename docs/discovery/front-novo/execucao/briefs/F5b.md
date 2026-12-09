# F5b · O quadro no desenho da B: rodapé (respostas + escrever), segurar para fechar, dormindo, acabamento

Leia antes `_comum.md` e `F5a.md` (feita: moldura `quadro-cartao`/`quadro-obj`, aba da conta, cabeçalho,
`FaixaEstado.tsx` + `estadoDaFaixa.ts`). Cartão: `PLANO-EXECUCAO.md` §4 F5. Mapa: `CORRESPONDENCIA.md` 24 e 29.

## Referência (modo FIDELIDADE)
`proposta-c/referencias/inicio.png` (rodapé dos três quadros de cima; Revisor dormindo), `dormindo.png`,
`tema-escuro_dormindo.png`, `fechar.png` (dica "Segure para fechar · solte para cancelar"). Protótipo:
`proposta-c/index.html`, `estilo.css`, `app.js` (procure `.escrever`, `.prontas`, `segur`, `dorm`, `acordar`).

## O que se vê
- **Rodapé do agente:** à esquerda as respostas rápidas como pílulas (`MensagensProntas.tsx`, mesmas mensagens
  e mesma função de hoje; na pergunta "Esperando você", as opções "1. Sim", "3. Não" quando o app já as conhece);
  à direita o campo "Escrever para <título>" com o botão redondo de enviar (`--marca`, ícone seta). O campo
  manda o texto ao terminal pelo mesmo caminho que o app já usa para mandar mensagem ao quadro (procure como
  `MensagensProntas` ou o envio para vários quadros mandam; não crie IPC novo). Enter envia; Esc sai.
  Terminal comum (não agente): sem rodapé, salvo se hoje ele já tem respostas rápidas.
- **Fechar:** o × do cabeçalho vira ícone `fechar`; fechar é **segurar ~0,7 s** (anel de progresso no botão),
  soltar antes cancela; dica como em `fechar.png`. Hoje `BotaoFechar.tsx` pergunta por clique: mantenha a
  confirmação para quem usa teclado (Enter no botão focado pede confirmação como hoje). Movimento do anel
  respeita `prefers-reduced-motion` (sem animação: segurar ainda conta o tempo).
- **Dormindo (hibernado):** faixa "Dormindo · acorda quando você escrever" (ícone lua, tom neutro) no lugar da
  faixa de estado; terminal coberto por um véu listrado/borrado com a mãozinha e o botão "Acordar"
  (`Dormindo.tsx`, mesma função de acordar). **A pergunta pendente some enquanto dorme e volta ao acordar.**
- **Acabamento que ficou da F5a** (compare com `inicio.png`): título do quadro maior (~16 px, peso 600–700);
  ícones do cabeçalho ~16 px com mais respiro; a bolinha da aba cheia (fundo `--tinta`, letra `--papel`) na
  conta que paga do bolso dela, vazada nas outras: hoje a regra `ehPadrao` em `abaDaConta.ts` deixa "Pessoal"
  vazada na demo, enquanto a foto mostra P cheio para Pessoal e E vazado para Empresa. Proponha a regra que
  bate com a foto usando o que o perfil tem (ex.: conta padrão do provedor) e escreva o critério no teste.

## Pode tocar
`lousa/MensagensProntas.tsx`, `lousa/BotaoFechar.tsx`, `lousa/Dormindo.tsx`, `lousa/QuadroNode.tsx`,
`lousa/CabecalhoQuadro.tsx`, `lousa/FaixaEstado.tsx`, `lousa/estadoDaFaixa.ts`(+teste), `lousa/abaDaConta.ts`
(+teste), um componente novo `lousa/RodapeQuadro.tsx` (+ função pura e teste se houver regra),
`estilos/quadro-*.css`, e os cenários de prova cujos seletores mudarem (`prontas.js`, `hibernar.js`) só
trocando seletor.

## Não pode
- IPC novo, mudar o que o main decide, isolamento de contas. Cor fixa nova (só tokens).
- Mexer em `temas/*`, topo, lateral.

## Pronto quando
- Testes tocados passam; `npx tsc --noEmit -p tsconfig.web.json` e eslint limpos; ≤ 350 linhas.
- Rode `front-fotos`, `prontas`, `hibernar` (já falhava antes: `terminou`/`dormiu` false; não piore os outros
  campos) e `cabecalho`; abra as fotos ao lado de `inicio.png` e `dormindo.png` e liste o que sobrou diferente.
