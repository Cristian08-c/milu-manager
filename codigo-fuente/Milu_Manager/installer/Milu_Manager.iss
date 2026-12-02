; Compilar desde build.ps1 después de probar el ejecutable.
#ifndef AppVersion
  #define AppVersion "0.9.0"
#endif
[Setup]
AppId={{FD49A932-DC7A-48D6-9A31-BD4E1A3D49C4}
AppName=Milú Manager
AppVersion={#AppVersion}
AppPublisher=La Magia de Milú
DefaultDirName={localappdata}\Programs\MiluManager
DefaultGroupName=Milú Manager
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\dist\entrega
OutputBaseFilename=Milu_Manager_Setup_{#AppVersion}_x64
Compression=lzma2/max
SolidCompression=yes
SetupIconFile=milu.ico
UninstallDisplayIcon={app}\Milu_Manager.exe
CloseApplications=yes
RestartApplications=no
WizardStyle=modern

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear acceso directo en el escritorio"; GroupDescription: "Accesos directos:"

[Files]
Source: "..\dist\Milu_Manager\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
#ifdef IncludeRuntime
Source: "MicrosoftEdgeWebView2RuntimeInstallerX64.exe"; Flags: dontcopy
#endif

[Icons]
Name: "{group}\Milú Manager"; Filename: "{app}\Milu_Manager.exe"; WorkingDir: "{app}"
Name: "{autodesktop}\Milú Manager"; Filename: "{app}\Milu_Manager.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\Milu_Manager.exe"; Description: "Abrir Milú Manager"; Flags: nowait postinstall skipifsilent

[Code]
const
  RuntimeKey = 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
function PresentAt(Root: Integer): Boolean;
var V: String;
begin
  Result := RegQueryStringValue(Root, RuntimeKey, 'pv', V) and (V <> '') and (V <> '0.0.0.0');
end;
function RuntimePresent(): Boolean;
begin
  Result := PresentAt(HKLM32) or PresentAt(HKLM64) or PresentAt(HKCU32) or PresentAt(HKCU64);
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
var Code: Integer;
begin
  Result := '';
  if RuntimePresent() then exit;
#ifdef IncludeRuntime
  ExtractTemporaryFile('MicrosoftEdgeWebView2RuntimeInstallerX64.exe');
  if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebView2RuntimeInstallerX64.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, Code) then
    Result := 'No se pudo ejecutar el instalador de Microsoft WebView2.'
  else if not RuntimePresent() then
    Result := 'WebView2 no quedó instalado. Código: ' + IntToStr(Code) + '. Comprueba el runtime y vuelve a intentar.';
#else
  Result := 'Falta Microsoft Edge WebView2 Runtime. Instala el runtime oficial x64 sin conexión o utiliza la edición que lo incluye.';
#endif
end;
// No existe sección UninstallDelete de datos de usuario: se conservan por separado.
