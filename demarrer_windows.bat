@echo off
chcp 65001 >nul
title Prazo Certo
echo ==========================================
echo       Iniciando o Prazo Certo...
echo ==========================================
echo.

:: Verificar se o Python está instalado
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Python não está instalado ou não está no PATH.
    echo.
    echo Instale o Python pela Microsoft Store:
    echo https://apps.microsoft.com/detail/9pjpw5ldxlz5
    echo.
    echo Ou pelo site oficial: https://www.python.org/downloads/
    echo (IMPORTANTE: marque "Add python.exe to PATH" na instalação)
    echo.
    pause
    exit /b
)

:: Criar o ambiente virtual se não existir
if not exist "venv_win" (
    echo [1/3] Criando o ambiente temporário (venv_win)...
    python -m venv venv_win
)

:: Ativar o ambiente e instalar as dependências
echo [2/3] Verificando as dependências (aguarde)...
call venv_win\Scripts\activate.bat
pip install -r requirements.txt --quiet

:: Iniciar o aplicativo
echo [3/3] Abrindo o aplicativo...
python main.py

pause
