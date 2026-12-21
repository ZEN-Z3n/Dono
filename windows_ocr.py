"""Local recognition of a single, user-selected PNG region using Windows OCR."""
import os
from pathlib import Path
import subprocess
import json
import base64
import threading

POWERSHELL=Path(os.environ.get("SystemRoot",r"C:\Windows"))/"System32"/"WindowsPowerShell"/"v1.0"/"powershell.exe"
AVAILABLE=os.name=="nt" and POWERSHELL.is_file()
lock=threading.Lock()
# The script is constant. Image bytes are passed through stdin, never command text.
RECOGNIZE=r"""
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrResult,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Storage.Streams.DataWriter,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.SoftwareBitmap,Windows.Graphics.Imaging,ContentType=WindowsRuntime]
$method=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-DonoOperation($operation, [Type] $resultType) {
  $task=$method.MakeGenericMethod($resultType).Invoke($null,@($operation))
  return $task.GetAwaiter().GetResult()
}
$inputBytes=[Convert]::FromBase64String([Console]::In.ReadToEnd())
$mem=[Windows.Storage.Streams.InMemoryRandomAccessStream]::new()
$writer=[Windows.Storage.Streams.DataWriter]::new($mem)
$writer.WriteBytes($inputBytes)
$null=Wait-DonoOperation ($writer.StoreAsync()) ([uint32])
$null=$writer.DetachStream()
$mem.Seek(0)
$decoder=Wait-DonoOperation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($mem)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap=Wait-DonoOperation ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
if ($null -eq $engine) { throw 'Missing Windows OCR language' }
$result=Wait-DonoOperation ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
$rows=@(foreach($line in $result.Lines){
  $words=@($line.Words)
  if ($words.Count -gt 0) {
    $first=$words[0].BoundingRect
    $last=$words[-1].BoundingRect
    [pscustomobject]@{text=$line.Text;left=[Math]::Round($first.X/$bitmap.PixelWidth,4);right=[Math]::Round(($last.X+$last.Width)/$bitmap.PixelWidth,4);top=$first.Y}
  }
})
[Console]::Write((ConvertTo-Json -Compress -Depth 4 -InputObject @{lines=$rows;lang=$engine.RecognizerLanguage.LanguageTag}))
$bitmap.Dispose()
$writer.Dispose()
$mem.Dispose()
"""


def recognize(png):
    if not AVAILABLE:
        raise ValueError("Windows OCR unavailable")
    if not lock.acquire(timeout=3):
        raise ValueError("Recognition in progress")
    try:
        result=subprocess.run([str(POWERSHELL),"-NoLogo","-NonInteractive","-NoProfile","-Command",RECOGNIZE],
            input=base64.b64encode(png),stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
            timeout=14,creationflags=subprocess.CREATE_NO_WINDOW,
            env={k:v for k,v in os.environ.items() if k.upper()!="OPENAI_API_KEY"})
        if result.returncode:
            raise ValueError("OCR failed")
        data=json.loads(result.stdout.decode("utf-8-sig"))
        return {"lines":data["lines"][:200],"lang":data["lang"]}
    finally:
        lock.release()
