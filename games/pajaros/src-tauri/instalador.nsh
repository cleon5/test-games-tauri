; La casilla «Abrir con Windows» apunta el juego con su identificador, no con su nombre:
; el desinstalador de Tauri no la conoce y dejaría a Windows buscando un archivo que ya no está.
!macro NSIS_HOOK_POSTUNINSTALL
  ${If} $UpdateMode <> 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "${BUNDLEID}"
  ${EndIf}
  ; Lo que se apagó desde el Administrador de tareas se respeta al actualizar; se olvida con la partida.
  ${If} $DeleteAppDataCheckboxState = 1
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "${BUNDLEID}"
  ${EndIf}
!macroend
