; D98: o instalador espera o Mãozinha fechar de verdade antes de copiar os arquivos.
; Ate a 0.5.3, ao fechar, cada terminal fazia um fork do Maozinha.exe (node-pty) que abria a versao antiga de
; novo, as vezes mais de uma vez; o padrao do electron-builder tenta fechar duas vezes e, em silencio, desiste.
; Aqui: fecha todo processo de dentro da pasta do app e so segue depois de 3 conferencias seguidas sem nenhum
; (prazo de 30 s). Sem PowerShell, fecha a forca pelo nome (taskkill) e espera 2 s.
!macro customCheckAppRunning
  !insertmacro IS_POWERSHELL_AVAILABLE
  ${if} $IsPowerShellAvailable == 0
    nsExec::Exec `"$PowerShellPath" -NoProfile -NonInteractive -C "if (@(Get-CimInstance -ClassName Win32_Process | ? {$$_.Path -and $$_.Path.StartsWith('$INSTDIR', 'CurrentCultureIgnoreCase')}).Count -gt 0) { exit 0 } else { exit 1 }"`
    Pop $R0
    ${if} $R0 == 0
      MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" /SD IDOK IDOK maozinhaFechar
      Quit
      maozinhaFechar:
      DetailPrint "$(appClosing)"
      nsExec::Exec `"$PowerShellPath" -NoProfile -NonInteractive -C "$$fim = (Get-Date).AddSeconds(30); $$vazias = 0; while ($$vazias -lt 3 -and (Get-Date) -lt $$fim) { $$achados = @(Get-CimInstance -ClassName Win32_Process | ? {$$_.Path -and $$_.Path.StartsWith('$INSTDIR', 'CurrentCultureIgnoreCase')}); if ($$achados.Count -gt 0) { $$vazias = 0; $$achados | % { Stop-Process -Id $$_.ProcessId -Force -ErrorAction SilentlyContinue } } else { $$vazias++ }; Start-Sleep -Milliseconds 700 }; if ($$vazias -lt 3) { exit 1 } else { exit 0 }"`
      Pop $R0
      ${if} $R0 != 0
        MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDRETRY maozinhaFechar
        Quit
      ${endIf}
    ${endIf}
  ${else}
    nsExec::Exec `"$CmdPath" /C taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /FI "USERNAME eq %USERNAME%"`
    Pop $R0
    Sleep 2000
  ${endIf}
!macroend
