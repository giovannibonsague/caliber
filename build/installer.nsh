; Lists Caliber as a web browser in Windows' Default apps settings.
!define CAL_CLIENT "Software\Clients\StartMenuInternet\Caliber"
!macro customInstall
  WriteRegStr HKCU "Software\Classes\CaliberURL" "" "Caliber URL"
  WriteRegStr HKCU "Software\Classes\CaliberURL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\CaliberURL\DefaultIcon" "" "$INSTDIR\Caliber.exe,0"
  WriteRegStr HKCU "Software\Classes\CaliberURL\shell\open\command" "" '"$INSTDIR\Caliber.exe" "%1"'
  WriteRegStr HKCU "${CAL_CLIENT}" "" "Caliber"
  WriteRegStr HKCU "${CAL_CLIENT}\DefaultIcon" "" "$INSTDIR\Caliber.exe,0"
  WriteRegStr HKCU "${CAL_CLIENT}\shell\open\command" "" '"$INSTDIR\Caliber.exe"'
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities" "ApplicationName" "Caliber"
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities" "ApplicationDescription" "Caliber browser"
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities" "ApplicationIcon" "$INSTDIR\Caliber.exe,0"
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities\URLAssociations" "http" "CaliberURL"
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities\URLAssociations" "https" "CaliberURL"
  WriteRegStr HKCU "${CAL_CLIENT}\Capabilities\StartMenu" "StartMenuInternet" "Caliber"
  WriteRegStr HKCU "Software\RegisteredApplications" "Caliber" "${CAL_CLIENT}\Capabilities"
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegKey HKCU "Software\Classes\CaliberURL"
    DeleteRegKey HKCU "${CAL_CLIENT}"
    DeleteRegValue HKCU "Software\RegisteredApplications" "Caliber"
  ${endIf}
!macroend
