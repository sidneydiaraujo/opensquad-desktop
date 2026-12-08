# Roda a refatoração do front (Proposta C) em ondas, uma sessão `claude -p` por onda.
# Uso (num PowerShell fora do Mãozinha, na raiz do repositório):
#   powershell -ExecutionPolicy Bypass -File scripts\front-novo\rodar.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\front-novo\rodar.ps1 -MaxOndas 3 -MaxBudgetUsd 20
# Plano: docs/discovery/front-novo/execucao/PLANO-EXECUCAO.md. Estado: .../execucao/PROGRESSO.md.
param(
  [int]$MaxOndas = 20,
  [double]$MaxBudgetUsd = 0,
  [string]$PermissionMode = 'acceptEdits'
)
$ErrorActionPreference = 'Stop'

$raiz = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $raiz
$progresso = Join-Path $raiz 'docs\discovery\front-novo\execucao\PROGRESSO.md'
$logs = Join-Path $env:TEMP 'maozinha-front-novo'
New-Item -ItemType Directory -Force $logs | Out-Null

function Parar-Com([string]$msg) { Write-Host "PAROU: $msg" -ForegroundColor Yellow; exit 1 }

# Conta pessoal, compactação em 35%, Electron normal nas provas.
$env:CLAUDE_CONFIG_DIR = Join-Path $HOME '.claude-pessoal'
$env:CLAUDE_AUTOCOMPACT_PCT_OVERRIDE = '35'
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
$claude = (Get-Command claude -ErrorAction SilentlyContinue).Source
if (-not $claude) { $claude = Join-Path $HOME '.local\bin\claude.exe' }
if (-not (Test-Path $claude)) { Parar-Com "não achei o claude (nem no PATH nem em $claude)." }

# O plano precisa estar commitado e o src limpo, senão a branch nasce suja.
$naoCommitado = git status --porcelain -- docs/discovery/front-novo scripts/front-novo
if ($naoCommitado) { Parar-Com "commite antes docs/discovery/front-novo e scripts/front-novo:`n$naoCommitado" }
$srcSujo = git status --porcelain -- src provas
if ($srcSujo) { Parar-Com "há mudança sem commit em src/ ou provas/:`n$srcSujo" }

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne 'front/novo') {
  git rev-parse --verify --quiet front/novo | Out-Null
  if ($LASTEXITCODE -eq 0) { git checkout front/novo } else { git checkout -b front/novo }
  if ($LASTEXITCODE -ne 0) { Parar-Com 'não consegui trocar para a branch front/novo.' }
}

$ferramentas = 'Read,Edit,Write,Glob,Grep,Agent,Skill,' +
  'Bash(npm run *),Bash(npx vitest *),Bash(node provas/rodar.mjs *),' +
  'Bash(git status*),Bash(git diff*),Bash(git log*),Bash(git add *),Bash(git commit *)'
$pedido = 'Leia o arquivo docs/discovery/front-novo/execucao/onda.md e siga as instrucoes dele a risca.'

$semMudar = 0
for ($onda = 1; $onda -le $MaxOndas; $onda++) {
  $status = (Get-Content $progresso -TotalCount 1).Trim()
  if ($status -ne 'STATUS: CONTINUAR') { Write-Host "Terminou: $status" -ForegroundColor Green; break }

  $antes = (Get-FileHash $progresso).Hash
  $log = Join-Path $logs ("onda-{0:D2}-{1}.log" -f $onda, (Get-Date -Format 'yyyyMMdd-HHmm'))
  Write-Host "== Onda $onda (log: $log)" -ForegroundColor Cyan

  $opcoes = @('-p', $pedido, '--model', 'opus', '--effort', 'medium',
    '--permission-mode', $PermissionMode,
    '--allowedTools', $ferramentas, '--disallowedTools', 'mcp__maozinha',
    '-n', "front-novo onda $onda")
  if ($MaxBudgetUsd -gt 0) { $opcoes += @('--max-budget-usd', "$MaxBudgetUsd") }
  & $claude @opcoes | Tee-Object -FilePath $log
  Write-Host "Onda $onda saiu com código $LASTEXITCODE."

  if ((Get-FileHash $progresso).Hash -eq $antes) {
    $semMudar++
    if ($semMudar -ge 2) { Parar-Com 'duas ondas seguidas sem mudar o PROGRESSO.md.' }
  } else { $semMudar = 0 }
}

$final = (Get-Content $progresso -TotalCount 1).Trim()
Write-Host "Estado final: $final. Commits da branch:" -ForegroundColor Cyan
git log --oneline main..front/novo
