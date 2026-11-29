#!/bin/bash
# ============================================================
#  create_windows_zip.sh
#  Cria o ZIP Windows do Prazo Certo
#  Uso: bash create_windows_zip.sh
# ============================================================

set -e
cd "$(dirname "$0")"

APP_NAME="Prazo-Certo-Windows"
ZIP_FILE="${APP_NAME}.zip"

echo ""
echo "  ======================================================"
echo "   Prazo Certo — Pacote Windows"
echo "  ======================================================"
echo ""

# Remover um ZIP antigo, se existir
if [ -f "$ZIP_FILE" ]; then
    echo "  ZIP antigo removido: $ZIP_FILE"
    rm -f "$ZIP_FILE"
fi

echo "  Criando o ZIP..."
echo ""

# ZIP só com os arquivos necessários
zip -r "$ZIP_FILE" \
    "main.py" \
    "app_config.py" \
    "currency_utils.py" \
    "api.py" \
    "database.py" \
    "loan_engine.py" \
    "backup.py" \
    "logger.py" \
    "pdf_generator.py" \
    "excel_export.py" \
    "demo_generator.py" \
    "generate_icon.py" \
    "requirements.txt" \
    "INSTALL.bat" \
    "README_WINDOWS.txt" \
    "LICENSE" \
    "web/" \
    -x "web/.DS_Store" \
    -x "**/.DS_Store" \
    -x "**/__pycache__/*" \
    -x "*.pyc" \
    2>/dev/null

# Incluir o ícone Windows, se existir
if [ -f "icon.ico" ]; then
    zip -u "$ZIP_FILE" "icon.ico" 2>/dev/null
    echo "  Ícone Windows incluído."
fi

echo ""
echo "  ======================================================"
echo "   Pacote criado."
echo "  ======================================================"
echo ""
echo "   Arquivo : $(pwd)/$ZIP_FILE"
SIZE=$(du -sh "$ZIP_FILE" | cut -f1)
echo "   Tamanho : $SIZE"
echo ""
echo "   Envie este ZIP ao cliente Windows."
echo "   Ele deve:"
echo "     1. Extrair o ZIP em uma pasta permanente"
echo "     2. Dar dois cliques em INSTALL.bat"
echo "     3. Esperar 5 a 10 min (instalação automática)"
echo ""
