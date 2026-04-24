#Requires -Version 5.1
<#
.SYNOPSIS
  Compresses every .mp4 in assets/videos/ in-place using ffmpeg.

.DESCRIPTION
  Re-encodes each video as H.264 (CRF 26, preset medium) with AAC audio
  at 96 kbps and the +faststart flag so the file can start playing
  before fully loaded.

  Each file is compressed to a temporary `.tmp.mp4` and only replaces the
  original if the new file is smaller. Originals are NOT backed up — make
  a copy of the videos folder first if you want to keep them.
#>

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$videoDir  = Resolve-Path (Join-Path $scriptDir "..\assets\videos")

if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
    Write-Host "ffmpeg not found on PATH. Install from https://www.gyan.dev/ffmpeg/builds/" -ForegroundColor Red
    exit 1
}

$videos = Get-ChildItem -Path $videoDir -Filter *.mp4 -File | Sort-Object Length -Descending
$totalBefore = 0
$totalAfter  = 0
$count = $videos.Count
$i = 0

Write-Host ""
Write-Host "Compressing $count videos in $videoDir" -ForegroundColor Cyan
Write-Host ("=" * 70)

foreach ($v in $videos) {
    $i++
    $original = $v.FullName
    $temp     = $original + ".tmp.mp4"
    $before   = $v.Length
    $totalBefore += $before
    $beforeMB = [math]::Round($before / 1MB, 1)

    Write-Host ""
    Write-Host "[$i/$count] $($v.Name) ($beforeMB MB)" -ForegroundColor Yellow

    # Build ffmpeg command and run via cmd /c so PowerShell doesn't choke on
    # ffmpeg's stderr progress output. All ffmpeg output is silenced.
    $ffArgs = @(
        '-y',
        '-loglevel', 'error',
        '-i', "`"$original`"",
        '-c:v', 'libx264',
        '-crf', '26',
        '-preset', 'medium',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '96k',
        '-movflags', '+faststart',
        "`"$temp`""
    ) -join ' '

    cmd /c "ffmpeg $ffArgs >nul 2>&1"
    $exit = $LASTEXITCODE

    if ($exit -ne 0 -or -not (Test-Path $temp)) {
        Write-Host "  -> FAILED (exit $exit), keeping original" -ForegroundColor Red
        if (Test-Path $temp) { Remove-Item $temp -Force }
        $totalAfter += $before
        continue
    }

    $after   = (Get-Item $temp).Length
    $afterMB = [math]::Round($after / 1MB, 1)

    if ($after -lt $before) {
        Move-Item -Path $temp -Destination $original -Force
        $totalAfter += $after
        $saved = [math]::Round(($before - $after) / 1MB, 1)
        $pct   = [math]::Round(100 * (1 - $after / $before), 0)
        Write-Host "  -> $afterMB MB  (saved $saved MB, -$pct%)" -ForegroundColor Green
    } else {
        Remove-Item $temp -Force
        $totalAfter += $before
        Write-Host "  -> kept original (re-encode was larger)" -ForegroundColor DarkYellow
    }
}

$totalBeforeMB = [math]::Round($totalBefore / 1MB, 1)
$totalAfterMB  = [math]::Round($totalAfter  / 1MB, 1)
$savedMB       = [math]::Round(($totalBefore - $totalAfter) / 1MB, 1)
$savedPct      = if ($totalBefore -gt 0) { [math]::Round(100 * (1 - $totalAfter / $totalBefore), 1) } else { 0 }

Write-Host ""
Write-Host ("=" * 70)
Write-Host "Done. Total: $totalBeforeMB MB  ->  $totalAfterMB MB  (saved $savedMB MB / -$savedPct%)" -ForegroundColor Cyan
