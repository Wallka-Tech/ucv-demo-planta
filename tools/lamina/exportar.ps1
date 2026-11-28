# Exporta la lámina con Edge headless.
# Uso: powershell -ExecutionPolicy Bypass -File tools/lamina/exportar.ps1
# Salida (src/assets/ucv-planta/):
#   lamina-planta-ucv.png       2400 x 3200, alta resolución
#   lamina-planta-ucv-1536.png  1536 x 2048, para subir a 8th Wall Studio como target "ucv-planta"
#   lamina-planta-ucv.pdf       A4 listo para imprimir (lámina + franja con el QR)
$ErrorActionPreference = 'Continue'  # Edge escribe avisos en stderr
$aqui = $PSScriptRoot
$raiz = Resolve-Path (Join-Path $aqui '..\..')
$out = Join-Path $raiz 'src\assets\ucv-planta'
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$perfil = Join-Path $env:TEMP 'edge-lamina-ucv'
$comun = @('--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', "--user-data-dir=$perfil", '--force-device-scale-factor=1', '--virtual-time-budget=8000', '--run-all-compositor-stages-before-draw')

function Url($archivo) { 'file:///' + ((Join-Path $aqui $archivo) -replace '\\', '/' -replace ' ', '%20') }

$png = Join-Path $out 'lamina-planta-ucv.png'
& $edge @comun '--window-size=2400,3200' "--screenshot=$png" (Url 'lamina.html') 2>$null | Out-Null
Start-Sleep -Milliseconds 500
& ffmpeg -y -loglevel error -i $png -vf 'scale=1536:2048:flags=lanczos' (Join-Path $out 'lamina-planta-ucv-1536.png')

$pdf = Join-Path $out 'lamina-planta-ucv.pdf'
& $edge @comun '--no-pdf-header-footer' "--print-to-pdf=$pdf" (Url 'lamina-a4.html') 2>$null | Out-Null
Start-Sleep -Milliseconds 500
Get-Item $png, (Join-Path $out 'lamina-planta-ucv-1536.png'), $pdf | Select-Object Name, Length
