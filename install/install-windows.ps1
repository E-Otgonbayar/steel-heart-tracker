# Steel Heart Tracker - Windows installer
#
# Paste this into PowerShell:
#   irm https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/install/install-windows.ps1 | iex
#
# Installs to %LOCALAPPDATA%\Programs\Steel Heart Tracker (no admin needed) and adds
# Start menu and desktop shortcuts. The tracker opens in its own Edge (or Chrome) app
# window, which keeps re-reading your save while you play.
# Run the same line again to update. To remove it, run "Uninstall.cmd" in the install folder.

& {
    $ErrorActionPreference = 'Stop'
    $base = if ($env:SHT_BASE) { $env:SHT_BASE } else { 'https://raw.githubusercontent.com/E-Otgonbayar/steel-heart-tracker/main/docs' }
    $dir = if ($env:SHT_DIR) { $env:SHT_DIR } else { Join-Path $env:LOCALAPPDATA 'Programs\Steel Heart Tracker' }
    $startMenu = if ($env:SHT_STARTMENU) { $env:SHT_STARTMENU } else { Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs' }
    $desktop = if ($env:SHT_DESKTOP) { $env:SHT_DESKTOP } else { [Environment]::GetFolderPath('Desktop') }

    # Use the files next to this script when run from a downloaded copy of the project, else download them.
    $local = $null
    if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot '..\docs\index.html'))) { $local = Join-Path $PSScriptRoot '..\docs' }
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    function Get-Asset([string]$Rel, [string]$Dest) {
        if ($local) { Copy-Item -LiteralPath (Join-Path $local $Rel) -Destination $Dest -Force }
        else { Invoke-WebRequest -UseBasicParsing -Uri "$base/$Rel" -OutFile $Dest }
    }

    Write-Host 'Installing Steel Heart Tracker...'
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    $page = Join-Path $dir 'index.html'
    $icon = Join-Path $dir 'app.ico'
    try {
        Get-Asset 'index.html' $page
        Get-Asset 'icons/app.ico' $icon
    } catch {
        Write-Host "Could not download the tracker: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host 'Check your internet connection and try again.'
        return
    }
    if (-not (Select-String -LiteralPath $page -Pattern 'Steel Heart Tracker' -Quiet)) {
        Write-Host 'The download did not look right. Try again in a minute.' -ForegroundColor Red
        return
    }

    $candidates = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    )
    $browser = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
    $url = ([Uri]$page).AbsoluteUri

    $shell = New-Object -ComObject WScript.Shell
    $links = @((Join-Path $startMenu 'Steel Heart Tracker.lnk'), (Join-Path $desktop 'Steel Heart Tracker.lnk'))
    foreach ($lnk in $links) {
        $s = $shell.CreateShortcut($lnk)
        if ($browser) {
            $s.TargetPath = $browser
            $s.Arguments = "--app=`"$url`" --window-size=1280,900"
        } else {
            $s.TargetPath = $page
        }
        $s.IconLocation = "$icon,0"
        $s.WorkingDirectory = $dir
        $s.Description = 'Steel Heart Tracker for Hollow Knight: Silksong'
        $s.Save()
    }

    $uninstall = @(
        '@echo off',
        "del `"$($links[0])`" 2>nul",
        "del `"$($links[1])`" 2>nul",
        'echo Steel Heart Tracker removed.',
        'cd /d "%TEMP%"',
        "(goto) 2>nul & rmdir /s /q `"$dir`""
    )
    Set-Content -LiteralPath (Join-Path $dir 'Uninstall.cmd') -Value $uninstall -Encoding ASCII

    Write-Host ''
    Write-Host "Installed to $dir" -ForegroundColor Green
    if ($browser) {
        $name = if ($browser -like '*msedge.exe') { 'Microsoft Edge' } else { 'Google Chrome' }
        Write-Host "It opens in its own $name app window."
    }
    Write-Host 'Start it from the Start menu or the desktop shortcut "Steel Heart Tracker".'
    Write-Host 'In the app: Open save file, paste this into the address bar of the file dialog:'
    Write-Host '    %USERPROFILE%\AppData\LocalLow\Team Cherry\Hollow Knight Silksong'
    Write-Host 'then open the numbered folder and pick your save (user1.dat to user4.dat).'
}
