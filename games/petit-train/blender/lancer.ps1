# Lance un script Blender sans interface : priorité Idle, 2 cœurs, et seulement quand le PC est assez libre.
#   powershell -File lancer.ps1 maisons
param([string]$Nom)
. "$PSScriptRoot\doux.ps1"
$b = Get-ChildItem 'C:\Program Files\Blender Foundation\*\blender.exe' | Sort-Object FullName | Select-Object -Last 1
$log = Join-Path $env:TEMP "blender-$Nom.txt"
$code = Start-Doux $b.FullName "-b --factory-startup -noaudio -t 2 --python-exit-code 1 --python `"$PSScriptRoot\$Nom.py`"" $log
Get-Content $log | Where-Object { $_ -match 'ecrit|atlas|triangles|Error|error' } | Select-Object -Last 40
Get-Content "$log.err" -Tail 25
"code $code"
