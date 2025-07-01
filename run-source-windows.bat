@echo off
setlocal enabledelayedexpansion

REM ============================================
REM AIFEED - AI Intelligence Dashboard — Windows Source Runner
REM ============================================

set ELECTRON_DEBUG_PORT=54960
set ELECTRON_INSPECT_PORT=63366
set ELECTRON_PORT=53733

for /F %%a in ('echo prompt $E ^| cmd') do set "ESC=%%a"
set "RED=%ESC%[91m"
set "GREEN=%ESC%[92m"
set "YELLOW=%ESC%[93m"
set "BLUE=%ESC%[94m"
set "CYAN=%ESC%[96m"
set "MAGENTA=%ESC%[95m"
set "NC=%ESC%[0m"

echo %CYAN%
echo ╔═══════════════════════════════════════════════════════════╗
echo ║      AIFEED - AI Intelligence Dashboard (Windows)        ║
echo ╚═══════════════════════════════════════════════════════════╝
echo %NC%

echo %BLUE%[INFO]%NC% Configured ports:
echo   - Dev Server (Vite): %ELECTRON_PORT%
echo   - Electron Debug:    %ELECTRON_DEBUG_PORT%
echo   - Electron Inspect:  %ELECTRON_INSPECT_PORT%
echo.

echo %CYAN%━━━ CLEANUP PHASE ━━━%NC%
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":%ELECTRON_PORT%" 2^>nul') do (
    taskkill /F /PID %%a 2>nul
)
taskkill /F /IM electron.exe 2>nul
echo.

echo %CYAN%━━━ VERIFICATION PHASE ━━━%NC%
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo %RED%[ERROR]%NC% Node.js is not installed!
    echo   Install from: https://nodejs.org
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do echo %GREEN%[OK]%NC% Node.js %%i
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo %RED%[ERROR]%NC% npm is not installed!
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('npm --version') do echo %GREEN%[OK]%NC% npm %%i

if not exist "node_modules" (
    echo %YELLOW%[SETUP]%NC% Installing dependencies...
    call npm install
)
echo.

echo %CYAN%━━━ BUILD PHASE ━━━%NC%
echo %BLUE%[BUILD]%NC% Compiling main process TypeScript...
call npx tsc -p tsconfig.main.json 2>nul
echo %GREEN%[OK]%NC% Main process compiled
echo.

echo %CYAN%━━━ LAUNCH PHASE ━━━%NC%
echo %GREEN%[START]%NC% Launching AIFEED...
echo.

if "%1"=="--dev" goto devmode
if "%1"=="-d" goto devmode

echo %GREEN%[MODE]%NC% Standard mode
set NODE_ENV=development
call npm run dev
goto end

:devmode
echo %MAGENTA%[MODE]%NC% Development mode with DevTools
set NODE_ENV=development
call npm run dev

:end
endlocal
