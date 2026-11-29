@echo off
chcp 65001 >nul
title Compilação Windows — Prazo Certo
color 0B
echo.
echo  ==========================================
echo    Compilação .exe — Prazo Certo
echo    (Uso do desenvolvedor)
echo  ==========================================
echo.

:: Verificar Python
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Python não está instalado ou não está no PATH.
    if not defined CI pause
    exit /b 1
)

:: Criar venv se não existir
if not exist "venv_win" (
    echo [1/4] Criando o ambiente virtual...
    python -m venv venv_win
)

:: Ativar e instalar
echo [2/4] Instalando as dependências...
call venv_win\Scripts\activate.bat
pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet
pip install pyinstaller --quiet

:: Converter o ícone se possível
if exist "icon.icns" (
    python -c "from PIL import Image; img = Image.open('icon.icns'); img.save('icon.ico', format='ICO', sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])" 2>nul
)

:: Limpeza
echo [3/4] Limpando builds antigos...
if exist "build" rmdir /s /q "build"
if exist "dist\Lending Pro Freeware" rmdir /s /q "dist\Lending Pro Freeware"
if exist "Lending Pro Freeware.spec" del /q "Lending Pro Freeware.spec"
if exist "dist\Prazo Certo" rmdir /s /q "dist\Prazo Certo"
if exist "Prazo Certo.spec" del /q "Prazo Certo.spec"

:: Compilar
echo [4/4] Compilação PyInstaller (1-2 minutos)...

set "ICON_PARAM="
if exist "icon.ico" set "ICON_PARAM=--icon icon.ico"

pyinstaller ^
    --name "Prazo Certo" ^
    --windowed ^
    --onedir ^
    --noconfirm ^
    %ICON_PARAM% ^
    --add-data "web;web" ^
    --hidden-import "webview" ^
    --hidden-import "webview.platforms.winforms" ^
    --hidden-import "webview.platforms.edgechromium" ^
    --hidden-import "openpyxl" ^
    --hidden-import "openpyxl.styles" ^
    --hidden-import "openpyxl.utils" ^
    --hidden-import "openpyxl.cell" ^
    --hidden-import "reportlab" ^
    --hidden-import "reportlab.pdfgen" ^
    --hidden-import "reportlab.pdfgen.canvas" ^
    --hidden-import "reportlab.lib" ^
    --hidden-import "reportlab.lib.pagesizes" ^
    --hidden-import "reportlab.lib.units" ^
    --hidden-import "reportlab.lib.colors" ^
    --hidden-import "PIL" ^
    --hidden-import "PIL.Image" ^
    --hidden-import "PIL.ImageDraw" ^
    --hidden-import "PIL.ImageFont" ^
    --hidden-import "google.auth" ^
    --hidden-import "google.auth.transport.requests" ^
    --hidden-import "googleapiclient" ^
    --hidden-import "googleapiclient.discovery" ^
    --hidden-import "google_auth_oauthlib" ^
    --hidden-import "google_auth_oauthlib.flow" ^
    --hidden-import "dateutil" ^
    --hidden-import "dateutil.relativedelta" ^
    --hidden-import "cv2" ^
    --hidden-import "sqlite3" ^
    --collect-all "webview" ^
    --collect-all "cv2" ^
    --collect-all "dateutil" ^
    main.py

echo.
echo  ==========================================
if exist "dist\Prazo Certo\Prazo Certo.exe" (
    echo    Compilação concluída.
    echo    EXE : dist\Prazo Certo\Prazo Certo.exe
    echo  ==========================================
    echo.
    if not defined CI pause
    exit /b 0
) else (
    echo    [ERRO] A compilação falhou.
    echo  ==========================================
    echo.
    if not defined CI pause
    exit /b 1
)
