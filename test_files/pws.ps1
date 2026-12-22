#!/usr/bin/env pwsh
#Requires -Version 7.0 -Modules Pester
using namespace System.Collections.Generic
using module ./Other.psm1
<#
.SYNOPSIS
    Tracks a small inventory.
.PARAMETER Name
    The item name.
.EXAMPLE
    Add-Item -Name box
#>
[CmdletBinding(SupportsShouldProcess = $true, DefaultParameterSetName = 'Name')]
param(
    [Parameter(Mandatory, ValueFromPipeline)][ValidateNotNullOrEmpty()][Alias('n')][string]$Name = "box",
    [ValidateSet('Low', 'High')][string[]]$Level,
    [switch]$Force
)

# Literals: every number, string and variable form.
$numbers = 42, 3.14, 6.02e+23, 0xFF, 0b1010, 10L, 1.5d, 10KB, 2MB, 1gb
$strings = 'single ''quoted''', "double `"$Name`" `t $($numbers.Count) ${env:PATH} $($Name.Length) `u{1F600} $true $null $HOME $args $PSItem $VerbosePreference"
$here = @"
Expands $Name and $(Get-Date) `n
"@
$raw = @'
Keeps $Name
'@
$scopes = $global:a, $script:b, $local:c, $private:d, $env:HOME, ${braced name}, $_, $PSItem, $args, $PSScriptRoot, $?, $^, $LASTEXITCODE
$constants = $true, $false, $null
$array, $table, $list = @(1, 2), @{ Key = 'value'; 'quoted key' = 1 }, [List[int]]::new()
$type = [System.IO.Path]; $ordered = [ordered]@{ A = 1 }; $cast = [int]'5'

enum Level { Low = 1; High }
[Flags()] enum Access { None = 0 }

class Item : System.IComparable {
    [string]$Name
    hidden [int]$Count = 0
    static [int]$Total
    Item([string]$name) { $this.Name = $name; [Item]::Total++ }
    [int] CompareTo([object]$other) { return $this.Name.CompareTo($other.Name) }
    static [Item] Create() { return [Item]::new('box') }
}

function Get-Stock {
    [OutputType([int])]
    param([Parameter(Position = 0)][int]$Amount = 1)
    begin { $sum = 0 }
    process { $sum += $_; $sum -= 1; $sum *= 2; $sum /= 2; $sum %= 7; $sum++; $sum-- }
    end { return $sum }
}
filter Select-Even { if ($_ % 2 -eq 0) { $_ } }

$bits = 6 -band 3 -bor 8 -bxor -bnot 1 -shl 2 -shr 1
$range = 1..10; $text = 'a,b' -split ',' -join ';' -replace '^a(\d+)', 'b$1'; $formatted = '{0:N2} {1}' -f 1.5, 'x'
$compared = 1 -ne 2 -and 3 -gt 2 -or -not (1 -le 0) -xor !(2 -ge 3) -and 1 -lt 2
$matched = 'box' -like 'b*' -and 'box' -match '^b' -and 'box' -cmatch 'B' -and 1 -in $range -and $range -contains 2 -and $cast -is [int]
$ternary = $Force ? 'yes' : 'no'; $fallback = $null ?? 'default'; $fallback ??= 'x'; $safe = ${Name}?.Length

:outer foreach ($item in $numbers) {
    if ($item -gt 5) { continue outer } elseif ($item -eq 3) { break } else { Write-Host $item -ForegroundColor Green }
}
for ($i = 0; $i -lt 3; $i++) { }
while ($false) { }
do { $i-- } until ($i -le 0)
do { $i++ } while ($i -lt 2)
switch -Regex -CaseSensitive ($Name) { '^b' { 'match' } default { 'none' } }

try { throw [System.ArgumentException]::new('failed') }
catch [System.ArgumentException], [System.IO.IOException] { Write-Error $_.Exception.Message -ErrorAction Stop }
finally { Write-Verbose 'done' }
trap { continue }

Get-ChildItem -Path . -Filter *.txt -Recurse | Where-Object { $_.Length -gt 1KB } | Sort-Object Name -Descending |
    ForEach-Object -Parallel { $using:Name } | Out-Null
Get-Process 2>&1 > out.txt; Get-Date >> out.txt; Get-Item $PROFILE *> $null; git status && npm test || Write-Warning 'failed'
& 'C:\tools\run.exe' --flag @table `
    -Verbose:$true; . ./other.ps1; Invoke-Command -ScriptBlock { param($x) $x } -ArgumentList 1
cmd --% /c echo %PATH%
#region Data
data Messages { ConvertFrom-StringData 'a = b' }
#endregion
exit 0
