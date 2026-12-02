; How the installer puts the new version in place, replacing electron-builder's
; `extractUsing7za` (templates/nsis/include/extractAppPackage.nsh, 26.18.1).
; Included once, by customCheckAppRunning in installer.nsh: that macro is
; inserted after electron-builder defined its own, and before the installer
; inserts it. `packaging.test.ts` holds the original to the copy it replaces.
;
; electron-builder unpacks the payload into its temporary folder, then copies
; every file into the installation: ~11 000 files written twice, each scanned
; by the antivirus twice. 47 s to unpack and 36 s to copy on the VM
; (29/11/2026), most of an update spent before Timon could start again. The
; payload is unpacked beside the installation instead, in a folder of its own
; under it, so on the same volume and under the same permissions as the files
; it replaces, and every top-level entry the installation lacks is moved into
; it: one rename each, nothing written twice. An update's uninstaller has
; emptied the folder, so that is every entry.
;
; Whatever could not be moved (an entry the folder still has, a rename
; refused) goes through electron-builder's own copy, its tries and its last
; resort unchanged, from the folder it was unpacked to.
;
; The extraction says how far it is: to the app's watcher during an update
; from the app (its percentage in the progress file, timonExtractProgress in
; installer.nsh), to the person in a visible installer (the percentage
; above the bar, then each extracted file and each entry moved in the details). Any other silent run extracts as
; electron-builder does.
!macroundef extractUsing7za
!macro extractUsing7za FILE
  StrCpy $R0 $OUTDIR
  Push $R2
  Push $R3
  Push $R4
  StrCpy $R2 "$R0\.timon-unpack"
  RMDir /r "$R2"
  CreateDirectory "$R2"
  ClearErrors
  SetOutPath "$R2"
  !insertmacro timonDetail "Unpacking the files..."
  ${If} $timonProgressFile != ""
    StrCpy $timonProgressPercent 0
    !insertmacro timonProgress "extract 0"
    GetFunctionAddress $R3 timonExtractProgress
    Nsis7z::ExtractWithCallback "${FILE}" $R3
  ${ElseIfNot} ${Silent}
    Nsis7z::ExtractWithDetails "${FILE}" "Unpacking the files: %s"
  ${Else}
    Nsis7z::Extract "${FILE}"
  ${EndIf}
  SetOutPath $R0
  ${IfNot} ${Silent}
    StrLen $timonUnpackPrefix "$R2\"
    ${Locate} "$R2" "/L=F" "timonListUnpacked"
  ${EndIf}

  !insertmacro timonProgress "place"
  !insertmacro timonDetail "Moving the files into place..."
  ClearErrors
  FindFirst $R3 $R4 "$R2\*.*"
  ${DoUntil} ${Errors}
    ${If} $R4 != "."
    ${AndIf} $R4 != ".."
    ${AndIfNot} ${FileExists} "$R0\$R4"
      Rename "$R2\$R4" "$R0\$R4"
      ${IfNot} ${Errors}
        !insertmacro timonDetail "Moved into place: $R4"
      ${EndIf}
    ${EndIf}
    ClearErrors
    FindNext $R3 $R4
  ${Loop}
  FindClose $R3
  ClearErrors
  ; Gone only when empty: every entry has moved.
  RMDir "$R2"

  ; Retry counter
  StrCpy $R1 0

  ${IfNot} ${FileExists} "$R2\*.*"
    Goto DoneExtract7za
  ${EndIf}
  !insertmacro timonDetail "Copying what could not be moved..."

  LoopExtract7za:
    IntOp $R1 $R1 + 1

    # Attempt to copy files in atomic way
    CopyFiles /SILENT "$R2\*" $OUTDIR
    IfErrors 0 DoneExtract7za

    DetailPrint `Can't modify "${PRODUCT_NAME}"'s files.`
    ${if} $R1 < 5
      # Try copying a few times before asking for a user action.
      Goto RetryExtract7za
    ${else}
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDRETRY IDCANCEL AbortExtract7za
    ${endIf}

    # As an absolutely last resort after a few automatic attempts and user
    # intervention - we will just overwrite everything with `Nsis7z::Extract`
    # even though it is not atomic and will ignore errors.

    # Clear the temporary folder first to make sure we don't use twice as
    # much disk space.
    RMDir /r "$R2"

    Nsis7z::Extract "${FILE}"
    Goto DoneExtract7za

  AbortExtract7za:
    Quit

  RetryExtract7za:
    Sleep 1000
    Goto LoopExtract7za

  DoneExtract7za:
  RMDir /r "$R2"
  Pop $R4
  Pop $R3
  Pop $R2
!macroend
