# Add local inspection defaults to a separate map; never modify the generated original.
param(
    [Parameter(Mandatory=$true)][string]$SourceMap,
    [Parameter(Mandatory=$true)][string]$DestinationMap
)
$ErrorActionPreference = 'Stop'
if ([IO.Path]::GetFullPath($SourceMap) -eq [IO.Path]::GetFullPath($DestinationMap)) {
    throw 'Source and debug destination must differ.'
}
if (Test-Path -LiteralPath $DestinationMap) { throw 'Refusing to overwrite an existing debug map.' }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
Copy-Item -LiteralPath $SourceMap -Destination $DestinationMap
$zip = [IO.Compression.ZipFile]::Open($DestinationMap, [IO.Compression.ZipArchiveMode]::Update)
try {
    $entry = $zip.GetEntry('map.yaml')
    if (!$entry) { throw 'Missing map.yaml.' }
    $reader = [IO.StreamReader]::new($entry.Open())
    try { $yaml = $reader.ReadToEnd() } finally { $reader.Dispose() }
    if ([regex]::Matches($yaml, '(?m)^Rules: urban-rules\.yaml\r?$').Count -ne 1) {
        throw 'Expected the native Urban rules binding; refusing ambiguous override.'
    }
    $name = 'urban-interactive-debug.yaml'
    if ($zip.GetEntry($name)) { throw 'Debug override already present.' }
    $yaml = [regex]::Replace($yaml, '(?m)^Rules: urban-rules\.yaml(\r?)$', "Rules: urban-rules.yaml, $name`$1")
    $yaml = [regex]::Replace($yaml, '(?m)^Title: ', 'Title: [DEBUG] ')
    $entry.Delete()
    $writer = [IO.StreamWriter]::new($zip.CreateEntry('map.yaml').Open(), [Text.UTF8Encoding]::new($false))
    try { $writer.Write($yaml) } finally { $writer.Dispose() }
    # DisableShroud is the actual DeveloperMode visibility-checkbox default.
    # Also disable fog/exploration restrictions at startup (not merely the UI flag).
    # No fast-build, unlimited-power or other gameplay cheats are enabled.
    $rules = @(
        'Player:'
        "`tDeveloperMode:"
        "`t`tCheckboxEnabled: true"
        "`t`tCheckboxLocked: true"
        "`t`tDisableShroud: true"
        "`tShroud:"
        "`t`tFogCheckboxEnabled: false"
        "`t`tFogCheckboxLocked: true"
        "`t`tExploredMapCheckboxEnabled: true"
        "`t`tExploredMapCheckboxLocked: true"
    ) -join "`n"
    $writer = [IO.StreamWriter]::new($zip.CreateEntry($name).Open(), [Text.UTF8Encoding]::new($false))
    try { $writer.Write($rules + "`n") } finally { $writer.Dispose() }
} finally { $zip.Dispose() }
