Unicode true
Name "Ondza"
OutFile "../../release/Ondza-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\Ondza"
RequestExecutionLevel user
Icon "ondza.ico"
Page instfiles
Section
  SetOutPath "$INSTDIR"
  File /oname=Ondza.exe "target/win/x86_64-pc-windows-gnu/release/ondza.exe"
  File "${LOADER}"
  CreateShortcut "$SMPROGRAMS\Ondza.lnk" "$INSTDIR\Ondza.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Ondza" "DisplayName" "Ondza"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Ondza" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
  Delete "$SMPROGRAMS\Ondza.lnk"
  Delete "$INSTDIR\Ondza.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\Uninstall.exe"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Ondza"
  RMDir "$INSTDIR"
SectionEnd
