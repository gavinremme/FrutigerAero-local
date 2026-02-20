@echo off
title LocalLLM GUI
cd /d "C:\Users\gevan\localLLM_GUI"
echo Starting LocalLLM GUI...
echo.
"C:\Program Files\nodejs\npm.cmd" run dev
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: App exited with code %ERRORLEVEL%
    pause
)
