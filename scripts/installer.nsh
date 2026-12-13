!include nsExec.nsh

!macro customInstall
  DetailPrint "Creating elevated Blackstone task..."
  nsExec::ExecToLog 'schtasks /Create /TN "Blackstone_Elevated" /TR "$INSTDIR\\Blackstone.exe" /SC ONCE /ST 23:59 /RL HIGHEST /F'
  nsExec::ExecToLog 'schtasks /Change /TN "Blackstone_Elevated" /ENABLE'
  DetailPrint "Creating elevated shortcuts..."
  CreateShortCut "$DESKTOP\\Blackstone (elevado).lnk" "$WINDIR\\System32\\schtasks.exe" '/run /tn "Blackstone_Elevated"' "$INSTDIR\\Blackstone.exe" 0
  CreateShortCut "$SMPROGRAMS\\Blackstone (elevado).lnk" "$WINDIR\\System32\\schtasks.exe" '/run /tn "Blackstone_Elevated"' "$INSTDIR\\Blackstone.exe" 0
!macroend

!macro customUnInstall
  nsExec::ExecToLog 'schtasks /Delete /TN "Blackstone_Elevated" /F'
  Delete "$DESKTOP\\Blackstone (elevado).lnk"
  Delete "$SMPROGRAMS\\Blackstone (elevado).lnk"
!macroend
