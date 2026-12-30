# Requires an installed VS Code with the "code" CLI and PowerShell 7 or later.
# All VS Code state, extension files, and generated projects live under $tmp.
[CmdletBinding()]
param([switch]$Desktop, [switch]$Keep, [switch]$Marketplace, [switch]$Android)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$pkg = Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json
$source = if ($Marketplace) {
    "$($pkg.publisher).$($pkg.name)@$($pkg.version)"
} else {
    (Resolve-Path -LiteralPath (Join-Path $root "$($pkg.name)-$($pkg.version).vsix")).Path
}
$code = (Get-Command code -CommandType Application | Select-Object -First 1).Source
$tmp = [System.IO.Directory]::CreateDirectory((Join-Path ([System.IO.Path]::GetTempPath()) ('goforms-editor-' + [guid]::NewGuid().ToString('N')))).FullName
$previous = $env:GOFORMS_EDITOR_TEST_ROOT
$previousDesktop = $env:GOFORMS_EDITOR_DESKTOP
$previousAndroid = $env:GOFORMS_EDITOR_ANDROID
$previousCache = $env:GOCACHE
try {
    $env:GOFORMS_EDITOR_TEST_ROOT = $tmp
    $env:GOFORMS_EDITOR_DESKTOP = if ($Desktop) { 'yes' } else { 'no' }
    $env:GOFORMS_EDITOR_ANDROID = if ($Android) { 'yes' } else { 'no' }
    if ($Android) {
        # Keep the NDK's generated objects under the test root, even on a host
        # with a small system disk. No APK is installed on a connected device.
        $env:GOCACHE = Join-Path $tmp 'go-cache'
    }
    $extensions = Join-Path $tmp 'extensions'
    $profile = Join-Path $tmp 'profile'
    $workspace = Join-Path $tmp 'GoFormsSmoke'
    $log = Join-Path $tmp 'result.log'
    Write-Output "Editor test in $tmp"
    $options = @('--user-data-dir', $profile, '--extensions-dir', $extensions)
    Write-Output "Installing $source"
    & $code @options --install-extension $source
    if ($LASTEXITCODE) { throw "Could not install $source" }
    $id = "$($pkg.publisher).$($pkg.name)-$($pkg.version)"
    $installed = Join-Path $extensions $id
    if (!(Test-Path -LiteralPath (Join-Path $installed 'package.json'))) { throw "Missing $id" }
    node (Join-Path $PSScriptRoot 'editor-project.cjs')
    if ($LASTEXITCODE) { throw 'Could not create the sample project' }
    $tests = Join-Path $PSScriptRoot 'editor-suite.cjs'
    & $code @options --wait --new-window --skip-welcome --skip-release-notes --disable-updates "--extensionDevelopmentPath=$installed" "--extensionTestsPath=$tests" $workspace
    $result = $LASTEXITCODE
    if (Test-Path -LiteralPath $log) { Get-Content -LiteralPath $log }
    if ($result -ne 0 -or !(Test-Path -LiteralPath $log) -or (Get-Content -Tail 1 -LiteralPath $log) -ne 'PASS') {
        throw 'Editor integration check failed'
    }
} finally {
    $env:GOFORMS_EDITOR_TEST_ROOT = $previous
    $env:GOFORMS_EDITOR_DESKTOP = $previousDesktop
    $env:GOFORMS_EDITOR_ANDROID = $previousAndroid
    $env:GOCACHE = $previousCache
    # Delete only the newly created child of the system temp directory.
    $actual = (Resolve-Path -LiteralPath $tmp).Path
    if (!$Keep -and [System.IO.Path]::GetDirectoryName($actual) -eq [System.IO.Path]::TrimEndingDirectorySeparator([System.IO.Path]::GetTempPath()) -and
        [System.IO.Path]::GetFileName($actual) -match '^goforms-editor-[a-zA-Z0-9._-]+$') {
        for ($i = 1; $i -le 10; $i++) {
            try {
                Remove-Item -Recurse -Force -LiteralPath $actual
                break
            } catch {
                if ($i -eq 10) { Write-Warning "VS Code still has files open under $actual" }
                else { Start-Sleep -Milliseconds 350 }
            }
        }
    }
}
