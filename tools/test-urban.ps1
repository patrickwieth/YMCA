# Fresh native Urban map, then direct interactive launch. Never builds or stops games.
[CmdletBinding()]
param(
    [ValidateRange(2,16)][int]$Players = 4,
    [int]$Seed = (Get-Random -Minimum 1 -Maximum 2147483647),
    [string]$Content,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$engine = Join-Path $root 'engine'
$utility = Join-Path $engine 'bin/OpenRA.Utility.exe'
$game = Join-Path $engine 'bin/OpenRA.exe'
foreach ($file in @($utility, $game)) {
    if (!(Test-Path -LiteralPath $file)) { throw "Missing $file. Build the game first." }
}
if (!$CheckOnly -and (Get-Process OpenRA* -ErrorAction SilentlyContinue)) {
    throw 'OpenRA is already running. Close it yourself before starting another test. No process was stopped.'
}
if (!$Content) {
    $candidates = @(
        (Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'OpenRA/Content'),
        (Join-Path $env:APPDATA 'OpenRA/Content')
    )
    $Content = $candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Container } | Select-Object -First 1
}
if (!$Content -or !(Test-Path -LiteralPath $Content -PathType Container)) {
    throw 'Game content not found. Supply -Content "path/to/OpenRA/Content".'
}
$Content = (Resolve-Path -LiteralPath $Content).Path
# Unique persistent support directory: no overwritten maps, saves, settings or replays.
$run = Join-Path $env:LOCALAPPDATA ('YMCA/UrbanTests/' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
$maps = Join-Path $run 'maps/ca/generated'
New-Item -ItemType Directory -Path $maps -Force | Out-Null
New-Item -ItemType Junction -Path (Join-Path $run 'Content') -Target $Content | Out-Null
$oldEngine = $env:ENGINE_DIR
$oldSearch = $env:MOD_SEARCH_PATHS
try {
    $env:ENGINE_DIR = $engine
    $env:MOD_SEARCH_PATHS = "$root/mods,$engine/mods"
    Push-Location $root
    try {
        Write-Host "Generating fresh Urban map: players=$Players seed=$Seed"
        & $utility ca --debug-map-generator $maps preset=urban "players=$Players" "seed=$Seed" size=auto validate-only=true export-map=true 2>&1 |
            Tee-Object -FilePath (Join-Path $run 'generation.log')
        if ($LASTEXITCODE -ne 0) { throw "Generation failed. See $run/generation.log" }
    } finally { Pop-Location }
} finally {
    $env:ENGINE_DIR = $oldEngine
    $env:MOD_SEARCH_PATHS = $oldSearch
}
$mapName = "urban-$Players-$Seed.oramap"
$map = Join-Path $maps $mapName
if (!(Test-Path -LiteralPath $map)) { throw "Generator did not create $map" }
$sourceMap = $map
$mapName = "urban-$Players-$Seed-debug.oramap"
$map = Join-Path $maps $mapName
& (Join-Path $PSScriptRoot 'prepare-urban-debug-map.ps1') -SourceMap $sourceMap -DestinationMap $map
Write-Host 'Debug menu enabled; visibility checks disabled; full map visible.'
$launch = @(
    'Game.Mod=ca', "Engine.EngineDir=$engine", "Engine.ModSearchPaths=$root/mods,$engine/mods",
    "Engine.SupportDir=$run", "Launch.Map=$mapName", 'PlayerType.Multi0=Human',
    'PlayerFaction.Multi0=russia', 'SpawnPoint.Multi0=1',
    'Game.FetchNews=false', 'Game.AllowDownloading=false',
    'Graphics.Mode=Windowed', 'Graphics.WindowedSize=1600,1000'
)
@{ Players=$Players; Seed=$Seed; Map=$map; SourceMap=$sourceMap; DebugMode=$true; DisableVisibility=$true;
   Support=$run; Executable=$game; Arguments=$launch;
   ModDllSha256=(Get-FileHash (Join-Path $engine 'bin/OpenRA.Mods.CA.dll')).Hash } |
    ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 (Join-Path $run 'launch.json')
Write-Host "Map, logs, saves and replays: $run"
Write-Host "Repeat: tools\test-urban.cmd -Players $Players -Seed $Seed"
if ($CheckOnly) { Write-Host 'CHECK ONLY: map generated; game not started.'; return }
# Interactive session: no screenshot timer, probes, automatic shutdown or kill.
Push-Location $root
try {
    & $game @launch
    if ($LASTEXITCODE -ne 0) { throw "OpenRA exited with code $LASTEXITCODE. Logs: $run/Logs" }
} finally { Pop-Location }
