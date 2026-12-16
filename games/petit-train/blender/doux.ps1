# Commandes lourdes sans gêner le PC : priorité Idle, 2 cœurs, 25 % du processeur au plus, une seule à la fois.
#   . doux.ps1 ; Start-Doux <programme> <arguments> <journal>
# Le plafond est posé sur un « job » Windows : il vaut pour tous les processus enfants (pas d'affinité forcée : le rendu logiciel de Chromium se fige avec).
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class Plafond {
  [StructLayout(LayoutKind.Sequential)] struct Basic { public long a, b; public uint Flags; public UIntPtr min, max; public uint actifs; public UIntPtr Affinity; public uint Priority, Sched; }
  [StructLayout(LayoutKind.Sequential)] struct Rate { public uint Flags, CpuRate; }
  [DllImport("kernel32", SetLastError = true)] static extern IntPtr CreateJobObject(IntPtr a, string n);
  [DllImport("kernel32", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr j, int c, ref Basic i, int l);
  [DllImport("kernel32", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr j, int c, ref Rate i, int l);
  [DllImport("kernel32", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr j, IntPtr p);
  [DllImport("kernel32")] static extern IntPtr GetCurrentProcess();
  static void Ok(bool r) { if (!r) throw new System.ComponentModel.Win32Exception(); }
  public static void Poser(int pourcent) {
    IntPtr j = CreateJobObject(IntPtr.Zero, null);
    Basic b = new Basic(); b.Flags = 0x20; b.Priority = 0x40; // priorité Idle
    Ok(SetInformationJobObject(j, 2, ref b, Marshal.SizeOf(b)));
    Rate r = new Rate(); r.Flags = 1 | 4; r.CpuRate = (uint)(pourcent * 100); // plafond dur
    Ok(SetInformationJobObject(j, 15, ref r, Marshal.SizeOf(r)));
    Ok(AssignProcessToJobObject(j, GetCurrentProcess()));
  }
}
'@
function Get-Charge { # moyenne sur ~4 s, en %
  $t = 0
  1..4 | ForEach-Object { $t += (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime; Start-Sleep -Milliseconds 900 }
  [int]($t / 4)
}
function Start-Doux([string]$Prog, [string]$Arguments, [string]$Journal) {
  $mutex = New-Object System.Threading.Mutex($false, 'AtelierJeuxLourd')
  try { [void]$mutex.WaitOne() } catch [System.Threading.AbandonedMutexException] { }
  try {
    while (($c = Get-Charge) -gt 80) { Write-Host "charge $c %, attente"; Start-Sleep -Seconds 15 }
    Write-Host "charge avant : $c %"
    if (-not $script:plafonne) { [Plafond]::Poser(25); $script:plafonne = $true }
    $p = Start-Process -PassThru -NoNewWindow -FilePath $Prog -ArgumentList $Arguments -RedirectStandardOutput $Journal -RedirectStandardError "$Journal.err"
    $null = $p.Handle
    $max = 0; $som = 0; $n = 0
    while (-not $p.HasExited) { $c = Get-Charge; $som += $c; $n++; if ($c -gt $max) { $max = $c } }
    if ($n) { Write-Host ("charge pendant : moyenne {0} %, max {1} %" -f [int]($som / $n), $max) }
    $p.ExitCode
  } finally { $mutex.ReleaseMutex() }
}
