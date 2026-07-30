[Setup]
AppName=$tocks
AppVersion=1.0.0
DefaultDirName={autopf}\$tocks
DefaultGroupName=$tocks
OutputDir=installer
OutputBaseFilename=StocksGameFinalSetup_v2
Compression=lzma
SolidCompression=yes
SetupIconFile=C:\Users\admin\Documents\$tocks\icon.ico

[Files]
Source: "C:\Users\admin\Documents\$tocks\stocks-game-final-win32-x64\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\$tocks"; Filename: "{app}\$tocks.exe"
Name: "{autodesktop}\$tocks"; Filename: "{app}\$tocks.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Run]
Filename: "{app}\$tocks.exe"; Description: "{cm:LaunchProgram,$tocks}"; Flags: nowait postinstall

