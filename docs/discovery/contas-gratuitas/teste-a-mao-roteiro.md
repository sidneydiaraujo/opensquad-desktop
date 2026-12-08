# Teste à mão das contas grátis (30 minutos, com o Sidney)

As fatias CG-B (OpenCode) e CG-C (Antigravity) do front novo só rodam depois deste teste. Ao terminar, salve as
respostas em `docs/discovery/contas-gratuitas/teste-a-mao.md` (é a existência desse arquivo que libera as duas
fatias). Precisa de você porque cada CLI pede login no navegador.

1. **Instalar** (num PowerShell comum): `npm install -g opencode-ai` e o Antigravity CLI pelo instalador oficial
   do Google (`agy`). Anote a versão de cada um (`opencode --version`, `agy --version`).
2. **OpenCode:** rode `opencode`, faça login num provedor grátis (OpenCode Zen ou OpenRouter) e mande "oi".
   Anote em que pasta ele gravou o login (procure em `%USERPROFILE%\.local\share\opencode` e
   `%USERPROFILE%\.config\opencode`).
3. **OpenCode com outra pasta:** num PowerShell novo, `$env:XDG_CONFIG_HOME="$env:TEMP\oc2\config";
   $env:XDG_DATA_HOME="$env:TEMP\oc2\data"; opencode`. Ele pediu login de novo (isolou) ou já entrou (não
   isolou)?
4. **Antigravity:** rode `agy`, entre com a conta Google pessoal e mande "oi". Anote a pasta do login
   (provavelmente `%USERPROFILE%\.gemini` ou `%USERPROFILE%\.antigravity`). Rode `agy --help` e procure uma
   opção ou variável de pasta de configuração; tente a variável que aparecer num PowerShell novo e veja se pede
   login de novo.
5. **Codex com conta Free:** numa pasta vazia, `$env:CODEX_HOME="$env:TEMP\codex-free"; codex`, entre com uma
   conta ChatGPT grátis e mande "oi". Entrou ou disse que precisa do Plus?

Formato do `teste-a-mao.md`: uma linha por item, com "isolou: sim/não", a pasta e a variável que funcionou.
