param([string]$Script = (Join-Path $PSScriptRoot 'build_ar15.py'), [string]$Marker = (Join-Path $PSScriptRoot 'done.txt'), [int]$Timeout = 580)
if (Test-Path $Marker) { Remove-Item $Marker -Force }
$Blender = if ($env:BLENDER) { $env:BLENDER } else { "$env:LOCALAPPDATA\Microsoft\WindowsApps\blender-launcher.exe" }
Start-Process $Blender -ArgumentList '--background','--factory-startup','--python',$Script -Wait -WindowStyle Hidden
$t = 0
while (-not (Test-Path $Marker) -and $t -lt $Timeout) { Start-Sleep 3; $t += 3 }
if (Test-Path $Marker) { Start-Sleep 1; Get-Content $Marker } else { "TIMEOUT after $t s" }
