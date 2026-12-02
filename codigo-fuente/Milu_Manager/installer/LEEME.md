# Compilación Windows x64 · plantilla sin validar

No hay un EXE precompilado. Usar Windows 11 x64 con Python x64 compatible, Node/npm y Inno Setup 6. El runtime de build requiere Internet o caché de paquetes. El producto instalado no debe requerir Python, Node, Excel ni red. Ejecutar PowerShell en la raíz, una vez pasada la regresión:

```powershell
powershell -NoProfile -File installer/build.ps1
```

Comprueba el `dist/Milu_Manager/Milu_Manager.exe` antes de empaquetar. Desde PowerShell, con todas las instancias de prueba cerradas:

```powershell
$env:LOCALAPPDATA = Join-Path ([System.IO.Path]::GetTempPath()) ('milu-prueba-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $env:LOCALAPPDATA | Out-Null
Start-Process -FilePath (Resolve-Path 'dist/Milu_Manager/Milu_Manager.exe') -Wait
```

Esa sesión PowerShell utiliza una carpeta aislada. Cierra la terminal para recuperar el entorno habitual. Prueba asistente, receta, pedido, abonos, entrega, copia/restauración, XLSX, reapertura y cierre; verifica base, logs y procesos. No introduzcas datos reales. Si el build informa módulos faltantes, revisa las advertencias PyInstaller; no añadas indiscriminadamente `collect_all` de paquetes pesados. `-SkipFrontend` es solo diagnóstico, no sustituye la compilación estricta.

Tras aprobar el EXE, abre una nueva terminal normal:

```powershell
powershell -NoProfile -File installer/build.ps1 -Package
```

El instalador ligero comprueba si existe WebView2. Para la edición offline universal, descarga el **Evergreen Standalone Installer x64** de Microsoft en https://developer.microsoft.com/microsoft-edge/webview2/ y guárdalo como `installer/MicrosoftEdgeWebView2RuntimeInstallerX64.exe`. Verifica licencia, firma y arquitectura. Ejecuta `build.ps1 -Package -IncludeRuntime`. No se incluye el runtime en este ZIP y no se ha validado esa instalación. El script calcula SHA256 y peso real. El EXE se instala en `%LOCALAPPDATA%/Programs/MiluManager`; las bases están separadas en `%LOCALAPPDATA%/MiluManager`. Desinstalar no debe borrarlas. Comprueba instalación/reinstalación/actualización con datos sintéticos en Windows limpio, sin red y sin Python/Node/Excel; no distribuir hasta aprobar.
