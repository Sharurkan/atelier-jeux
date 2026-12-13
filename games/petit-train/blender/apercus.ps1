# Plusieurs vues de contrôle : apercus.ps1 nom=vue nom=vue ...
param([string[]]$Vues)
foreach ($v in $Vues) { $n, $a = $v -split '=', 2; $env:SORTIE = $n; $env:APERCU = $a; & "$PSScriptRoot\lancer.ps1" apercu | Select-Object -First 1 }
$env:SORTIE = ''
