Unicode true
!include "MUI2.nsh"

!ifndef APP_VERSION
  !define APP_VERSION "3.2.2"
!endif

Name "אור לדעת — אליאב, הודיה ותהילה"
OutFile "../release/OrLaDaat-Setup-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\OrLaDaat"
RequestExecutionLevel user
SetCompressor /SOLID lzma

!define MUI_ICON "../build-resources/icon.ico"
!define MUI_UNICON "../build-resources/icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\OrLaDaat.exe"
!define MUI_FINISHPAGE_RUN_TEXT "הפעל את אור לדעת עכשיו"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "Hebrew"

Section "Install"
  SetOutPath "$INSTDIR"
  File /r "../release/win-unpacked/*.*"
  File "../build-resources/icon.ico"

  ; Desktop shortcut with custom icon
  CreateShortCut "$DESKTOP\אור לדעת.lnk" "$INSTDIR\OrLaDaat.exe" "" "$INSTDIR\icon.ico" 0

  ; Start Menu folder & shortcuts
  CreateDirectory "$SMPROGRAMS\אור לדעת"
  CreateShortCut "$SMPROGRAMS\אור לדעת\אור לדעת.lnk" "$INSTDIR\OrLaDaat.exe" "" "$INSTDIR\icon.ico" 0
  CreateShortCut "$SMPROGRAMS\אור לדעת\הסרת אור לדעת.lnk" "$INSTDIR\Uninstall.exe"

  ; Register uninstaller in Windows Installed Apps
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrLaDaat" "DisplayName" "אור לדעת — מסע הלמידה של אליאב, הודיה ותהילה"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrLaDaat" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrLaDaat" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrLaDaat" "DisplayVersion" "${APP_VERSION}"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\אור לדעת.lnk"
  Delete "$SMPROGRAMS\אור לדעת\אור לדעת.lnk"
  Delete "$SMPROGRAMS\אור לדעת\הסרת אור לדעת.lnk"
  RMDir "$SMPROGRAMS\אור לדעת"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\OrLaDaat"
  RMDir /r "$INSTDIR"
SectionEnd
