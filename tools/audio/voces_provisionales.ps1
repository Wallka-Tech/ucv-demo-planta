# Genera voces PROVISIONALES (voz de Windows "Sabina", es-MX) para medir tiempos.
# Reemplazalas por la grabacion final con los mismos nombres de archivo.
# Uso: powershell -ExecutionPolicy Bypass -File tools/audio/voces_provisionales.ps1
Add-Type -AssemblyName System.Speech
$raiz = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$salida = Join-Path $raiz 'src\assets\ucv-planta\audio'
New-Item -ItemType Directory -Force $salida | Out-Null

$guion = [ordered]@{
  'voz-01' = 'Bienvenido a una planta de producción. Esto es realidad aumentada, directamente en tu navegador.'
  'voz-02' = 'Algo anda mal. Las cajas se están acumulando. ¿Puedes encontrar el cuello de botella? Toca la estación que está frenando la línea.'
  'voz-03' = '¡Exacto! La estación de ensamblaje era el cuello de botella. Con un segundo brazo, la línea vuelve a fluir.'
  'voz-04' = 'Así aprenderán los estudiantes de Ingeniería Industrial de UCV Virtual. XR Ventures, tecnología que se vive.'
}

$tts = New-Object System.Speech.Synthesis.SpeechSynthesizer
$tts.SelectVoice('Microsoft Sabina Desktop')
$tts.Rate = 0
foreach ($k in $guion.Keys) {
  $wav = Join-Path $env:TEMP "$k.wav"
  $tts.SetOutputToWaveFile($wav)
  $tts.Speak($guion[$k])
  $tts.SetOutputToNull()
  $mp3 = Join-Path $salida "$k.mp3"
  # 128 kbps mono, con un pequeno silencio recortado al inicio y al final
  & ffmpeg -y -loglevel error -i $wav -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,apad=pad_dur=0.15" -ac 1 -ar 44100 -codec:a libmp3lame -b:a 128k $mp3
  Remove-Item $wav
  $dur = & ffprobe -v error -show_entries format=duration -of csv=p=0 $mp3
  "{0}  {1:N2} s" -f $k, [double]$dur
}
$tts.Dispose()
