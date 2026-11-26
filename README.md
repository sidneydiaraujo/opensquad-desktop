<p align="center"><img src="build/icon.png" alt="Ícone do Mãozinha" width="96"></p>

# Mãozinha

**Quem usa mais de uma conta do Claude Code (pessoal e trabalho, por exemplo) e vários agentes ao mesmo tempo perde o controle de qual terminal está em qual conta e do que cada agente está fazendo. O Mãozinha resolve isso numa lousa só.**

App de desktop para Windows: uma lousa infinita onde cada quadro é um terminal de IA. Cada quadro pertence a uma conta do Claude Code e já abre nela. As contas ficam lado a lado, sem configuração manual e sem vazamento de uma para a outra. Os agentes podem trabalhar em time, ligados por linhas, com um líder que distribui, confere e junta o trabalho.

Projeto autoral de **Sidney de Araujo Silva**. Antes se chamou Lousa.ia e Salazar; no código e na pasta de dados o nome interno continua `lousa-ia`.

## O que ele faz

- **Lousa infinita** com zoom e arraste: quadros de terminal, notas e vistas salvas. Posição, tamanho, zoom e a conversa de cada agente ficam guardados entre uma abertura e outra.
- **Contas isoladas lado a lado.** Cada conta tem a sua pasta de configuração do Claude, do GitHub e o seu autor do git. O terminal recebe só as variáveis de ambiente permitidas, nunca o ambiente inteiro do PC. Um teste automático confere a cada versão que um terminal da conta A não enxerga nada da conta B.
- **Trocar quem paga** clicando no selo do quadro: o Claude reinicia na mesma pasta e continua a mesma conversa.
- **Agentes em time.** Um servidor MCP próprio dá ao agente líder as ferramentas para criar colegas, mandar o trabalho, esperar e juntar o resultado. Cada colega pode trabalhar numa cópia separada do repositório, na sua própria branch.
- **Atenção no que importa.** Quando um agente para (pedindo permissão, com pergunta ou ao terminar), o quadro brilha e o topo mostra quantos estão esperando você.
- **Quadro livre:** abra um agente sem escolher pasta; o Mãozinha descobre em que projeto ele está mexendo e marca a pasta na lateral.
- **Lateral de pastas** em cascata, com leitura de Markdown e código ao lado, busca rápida (Ctrl+K), kanban opcional por projeto e colar print direto no agente.

## Stack

TypeScript · Electron 41 · React 19 · xterm.js · node-pty · React Flow (`@xyflow/react`) · Zod · Vite / electron-vite · Vitest · ESLint · electron-builder

## Como rodar

Requisitos: Windows 10/11, Node 22 ou mais novo e o Claude Code instalado (`%USERPROFILE%\.local\bin\claude.exe`). Não precisa de compilador C++.

```powershell
npm install
npm run dev      # abre o app
npm run check    # tipos + lint + testes
npm run smoke    # prova de ponta a ponta sem abrir janela
npm run dist     # gera release/Maozinha Setup <versão>.exe
```

O instalador não tem assinatura digital; confira o hash em `release/SHA256.txt`. Instalar não pede administrador.

## Como usar

1. Abra pelo Menu Iniciar. A barra de cima mostra um ícone por conta (clique para ver o cartão, "Entrar" ou "Trocar login"); a engrenagem abre todas as contas, a pasta livre de cada uma e "+ Nova conta".
2. Para abrir um quadro: "+ Novo quadro", duplo clique no vazio ou arraste o ícone de uma conta para a lousa. Escolha a conta (quem paga) e a pasta (onde o trabalho fica), ou "✦ Livre, sem projeto".
3. O cabeçalho do quadro mostra a pasta e o selo da conta. O botão do meio do mouse arrasta a lousa até por cima dos quadros.
4. A lateral "Pastas" mostra as pastas em uso. Markdown e código abrem ao lado; pdf, Word, Excel e imagens abrem no programa do Windows.
5. Se algo falhar: engrenagem → "Abrir pasta de registros".

## Status

Versão **0.4.15**, em uso diário pelo autor. Por enquanto só contas do Claude Code; Codex/ChatGPT está planejado. O que está em andamento e o que espera aceite fica em [docs/ESTADO.md](docs/ESTADO.md).

## Como o projeto é construído

O Mãozinha é construído com agentes de IA seguindo um processo documentado, e os documentos ficam no repositório:

- [CLAUDE.md](CLAUDE.md): regras para quem constrói (pessoa ou IA)
- [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md): o produto completo, com mapa do mercado e prioridades
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md): como as partes se encaixam
- [docs/DECISOES.md](docs/DECISOES.md): por que cada escolha, com data e quem aprovou
- [docs/plano/](docs/plano/): o trabalho fatiado em entregas pequenas
- [docs/aceite/roteiro.md](docs/aceite/roteiro.md): o roteiro de aceite de cada versão
- [docs/diario/](docs/diario/): o diário da construção, um arquivo por mês
- [provas/](provas/): cenários que dirigem a janela real para provar cada entrega

Regras de lint em `eslint-rules/`: cópia do [vibe-coding-toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit) (MIT), licença em `eslint-rules/LICENSE-vibe-coding-toolkit`.

## O que este projeto mostra

- **Produto:** parte de uma dor real (navegar entre duas contas), com mapa do mercado, funcionalidades priorizadas (MVP e V1) e roteiro de aceite por versão.
- **Arquitetura:** app Electron com separação entre processo principal e tela, canais IPC validados com Zod, isolamento de credenciais por conta e servidor MCP próprio.
- **IA aplicada:** orquestração de vários agentes do Claude Code, com líder, colegas, cópias separadas do repositório e repasse do trabalho entre eles.
- **Automação e qualidade:** 112 arquivos de teste com Vitest, lint com regras próprias, smoke test e provas de ponta a ponta na janela real.
- **Gestão:** entregas em fatias pequenas, decisões registradas com data e aprovação, diário e estado do projeto sempre atualizados.

## Licença

© 2026 Sidney de Araujo Silva. Todos os direitos reservados. O código está público para leitura; copiar, usar, modificar ou distribuir pede autorização por escrito do autor. Veja [LICENSE](LICENSE).
