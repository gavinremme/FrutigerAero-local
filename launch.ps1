# LocalLLM GUI Launcher
$Host.UI.RawUI.WindowTitle = "LocalLLM GUI"
Set-Location -Path "C:\Users\gevan\localLLM_GUI"
Write-Host "Starting LocalLLM GUI..." -ForegroundColor Cyan
Write-Host ""
& "C:\Program Files\nodejs\npm.cmd" run dev
if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "ERROR: App exited with code $LASTEXITCODE" -ForegroundColor Red
    Write-Host "Press any key to close..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}
