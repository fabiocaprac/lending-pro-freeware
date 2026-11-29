@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
title Prazo Certo — Instalação
color 0A

echo.
echo  ==========================================================
echo    Prazo Certo  ^|  Instalação automática no Windows
echo  ==========================================================
echo.
echo  Este programa instala o Prazo Certo neste computador.
echo  A operação pode levar de 5 a 10 minutos.
echo  Não feche esta janela.
echo.
echo  Pressione uma tecla para começar...
pause >nul

:: ──────────────────────────────────────────────────────
:: ETAPA 1 — Verificar / instalar Python
:: ──────────────────────────────────────────────────────
echo.
echo  [1/5] Verificando o Python...
echo  ──────────────────────────────────────────────────────

python --version >nul 2>&1
if not errorlevel 1 (
    for /f "tokens=*" %%v in ('python --version 2^>^&1') do echo        OK : %%v encontrado.
    goto :python_ok
)

:: Python não encontrado → download automático
echo        Python não encontrado. Baixando...
echo        ^(É preciso estar conectado à internet.^)
echo.

powershell -NoProfile -Command ^
    "Invoke-WebRequest -Uri 'https://www.python.org/ftp/python/3.11.9/python-3.11.9-amd64.exe' -OutFile '%TEMP%\python_setup.exe' -UseBasicParsing" 2>nul

if not exist "%TEMP%\python_setup.exe" (
    echo.
    echo  [ERRO] Não foi possível baixar o Python.
    echo         Verifique a internet e tente de novo.
    echo.
    pause
    exit /b 1
)

echo        Instalando Python 3.11 ^(aguarde...^)
"%TEMP%\python_setup.exe" /quiet InstallAllUsers=0 PrependPath=1 Include_launcher=0 Include_test=0
del /q "%TEMP%\python_setup.exe" 2>nul

:: Adicionar Python ao PATH desta sessão
set "PY_HOME=%LOCALAPPDATA%\Programs\Python\Python311"
set "PATH=%PY_HOME%;%PY_HOME%\Scripts;%PATH%"

:: Verificar se o Python funciona agora
python --version >nul 2>&1
if errorlevel 1 (
    echo.
    echo  [ERRO] A instalação do Python falhou.
    echo         Reinicie o PC e execute este arquivo de novo.
    echo.
    pause
    exit /b 1
)
echo        Python instalado.

:python_ok

:: ──────────────────────────────────────────────────────
:: ETAPA 2 — Ambiente virtual
:: ──────────────────────────────────────────────────────
echo.
echo  [2/5] Preparando o ambiente de compilação...
echo  ──────────────────────────────────────────────────────

:: Remover um venv anterior, se existir
if exist "venv_win" (
    echo        Limpando o ambiente antigo...
    rmdir /s /q "venv_win"
)

python -m venv venv_win >nul 2>&1
if errorlevel 1 (
    echo  [ERRO] Não foi possível criar o ambiente virtual.
    pause
    exit /b 1
)

call venv_win\Scripts\activate.bat
echo        Ambiente pronto.

:: ──────────────────────────────────────────────────────
:: ETAPA 3 — Bibliotecas
:: ──────────────────────────────────────────────────────
echo.
echo  [3/5] Instalando as bibliotecas Python...
echo        ^(2 a 4 minutos — aguarde...^)
echo  ──────────────────────────────────────────────────────

pip install --upgrade pip --quiet
pip install -r requirements.txt --quiet
pip install pyinstaller --quiet

if errorlevel 1 (
    echo.
    echo  [ERRO] Falha ao instalar as bibliotecas.
    echo         Verifique a internet e tente de novo.
    echo.
    pause
    exit /b 1
)
echo        Bibliotecas instaladas.

:: ──────────────────────────────────────────────────────
:: ETAPA 4 — Compilação
:: ──────────────────────────────────────────────────────
echo.
echo  [4/5] Compilando o aplicativo...
echo        ^(1 a 2 minutos — aguarde...^)
echo  ──────────────────────────────────────────────────────

:: Tentar converter o ícone Mac (.icns) para Windows (.ico)
if exist "icon.icns" (
    python -c "from PIL import Image; img = Image.open('icon.icns'); img.save('icon.ico', format='ICO', sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])" 2>nul
)

:: Limpar builds antigos (incluindo o nome freeware antigo)
if exist "build" rmdir /s /q "build"
if exist "dist\Lending Pro Freeware" rmdir /s /q "dist\Lending Pro Freeware"
if exist "Lending Pro Freeware.spec" del /q "Lending Pro Freeware.spec"
if exist "dist\Prazo Certo" rmdir /s /q "dist\Prazo Certo"
if exist "Prazo Certo.spec" del /q "Prazo Certo.spec"

:: Comando PyInstaller (com ou sem ícone)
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
    --hidden-import "json" ^
    --collect-all "webview" ^
    --collect-all "cv2" ^
    --collect-all "dateutil" ^
    main.py

if errorlevel 1 (
    echo.
    echo  [ERRO] A compilação falhou.
    echo         Leia as mensagens de erro acima.
    echo.
    pause
    exit /b 1
)

if not exist "dist\Prazo Certo\Prazo Certo.exe" (
    echo.
    echo  [ERRO] O arquivo .exe não foi encontrado depois da compilação.
    pause
    exit /b 1
)

echo        Aplicativo compilado.

:: ──────────────────────────────────────────────────────
:: ETAPA 5 — Atalho na Área de trabalho
:: ──────────────────────────────────────────────────────
echo.
echo  [5/5] Criando o atalho na Área de trabalho...
echo  ──────────────────────────────────────────────────────

set "EXE_PATH=%~dp0dist\Prazo Certo\Prazo Certo.exe"
set "WORK_DIR=%~dp0dist\Prazo Certo"
set "SHORTCUT=%USERPROFILE%\Desktop\Prazo Certo.lnk"
set "OLD_SHORTCUT=%USERPROFILE%\Desktop\Lending Pro Freeware.lnk"
set "ICO=%~dp0icon.ico"

if exist "%OLD_SHORTCUT%" del /q "%OLD_SHORTCUT%" 2>nul

powershell -NoProfile -Command ^
    "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT%'); $s.TargetPath = '%EXE_PATH%'; $s.WorkingDirectory = '%WORK_DIR%'; if (Test-Path '%ICO%') { $s.IconLocation = '%ICO%' }; $s.Save()"

if exist "%SHORTCUT%" (
    echo        Atalho criado na Área de trabalho.
) else (
    echo        ^(Atalho não criado — abra o app em dist\Prazo Certo\^)
)

:: ──────────────────────────────────────────────────────
:: LIMPEZA
:: ──────────────────────────────────────────────────────
echo.
echo  Limpando arquivos temporários...
if exist "venv_win" rmdir /s /q "venv_win"
if exist "build" rmdir /s /q "build"
if exist "Lending Pro Freeware.spec" del /q "Lending Pro Freeware.spec"
if exist "Prazo Certo.spec" del /q "Prazo Certo.spec"

:: ──────────────────────────────────────────────────────
:: SUCESSO
:: ──────────────────────────────────────────────────────
echo.
echo  ==========================================================
echo    Instalação concluída.
echo  ==========================================================
echo.
echo    Um atalho "Prazo Certo" foi criado na Área de
echo    trabalho. Dê dois cliques nele para abrir o
echo    aplicativo.
echo.
echo    IMPORTANTE: não mova nem apague a pasta em que
echo    você extraiu este ZIP, senão o atalho deixa de
echo    funcionar.
echo.
pause
