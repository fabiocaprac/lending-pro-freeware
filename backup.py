"""
Prazo Certo — módulo de backup.

Backup local (banco + Excel + JSON), backup agendado com cópia para fora
da instância, verificação de restauração e sincronização com Google Drive.
"""

import os
import json
import shutil
import socket
import sqlite3
import tempfile
from datetime import datetime

from database import (
    get_connection, rows_to_list, get_db_path,
    APP_SUPPORT_DIR, BACKUP_DIR, MEDIA_DIR
)
from excel_export import export_all_to_excel


def check_internet(host="8.8.8.8", port=53, timeout=3):
    """Check if internet is available."""
    try:
        socket.setdefaulttimeout(timeout)
        socket.socket(socket.AF_INET, socket.SOCK_STREAM).connect((host, port))
        return True
    except (socket.error, OSError):
        return False


def _export_json(output_path):
    """Export all database data to a JSON file."""
    conn = get_connection()
    cursor = conn.cursor()

    data = {}

    # Export each table
    tables = [
        'clients', 'loans', 'amortization_schedule', 'payments',
        'payment_allocations', 'documents', 'referral_commissions',
        'penalties', 'collectors', 'guarantors', 'collateral',
        'settings', 'schema_migrations', 'audit_events',
        'message_templates', 'collection_messages',
    ]

    for table in tables:
        cursor.execute(f"SELECT * FROM {table}")
        data[table] = rows_to_list(cursor.fetchall())

    conn.close()

    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    return output_path


def _backup_sqlite_database(output_path):
    """Create a consistent SQLite copy, including data still held in WAL."""
    source = get_connection()
    target = sqlite3.connect(output_path)
    try:
        source.backup(target)
    finally:
        target.close()
        source.close()
    return output_path


def backup_local():
    """
    Create a full local backup in 3 formats:
    - .db (SQLite copy)
    - .xlsx (Excel export)
    - .json (Raw data)

    Returns dict with paths and status.
    """
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    backup_subdir = os.path.join(BACKUP_DIR, f"backup_{timestamp}")
    os.makedirs(backup_subdir, exist_ok=True)

    results = {"timestamp": timestamp, "files": [], "success": True, "errors": []}

    # 1. Copy SQLite database
    try:
        db_backup = os.path.join(backup_subdir, f"phlending_{timestamp}.db")
        _backup_sqlite_database(db_backup)
        results["files"].append({"type": "db", "path": db_backup})
    except Exception as e:
        results["errors"].append(f"Falha no backup do banco: {str(e)}")
        results["success"] = False

    # 2. Excel export
    try:
        xlsx_path = os.path.join(backup_subdir, f"phlending_{timestamp}.xlsx")
        export_all_to_excel(xlsx_path)
        results["files"].append({"type": "xlsx", "path": xlsx_path})
    except Exception as e:
        results["errors"].append(f"Falha no backup em Excel: {str(e)}")
        results["success"] = False

    # 3. JSON export
    try:
        json_path = os.path.join(backup_subdir, f"phlending_{timestamp}.json")
        _export_json(json_path)
        results["files"].append({"type": "json", "path": json_path})
    except Exception as e:
        results["errors"].append(f"Falha no backup em JSON: {str(e)}")
        results["success"] = False

    return results


def get_backup_status():
    """
    Check backup and connectivity status.
    Returns dict with online status and last backup info.
    """
    online = check_internet()

    # Find last backup
    last_backup = None
    if os.path.exists(BACKUP_DIR):
        backups = sorted([
            d for d in os.listdir(BACKUP_DIR)
            if os.path.isdir(os.path.join(BACKUP_DIR, d)) and d.startswith("backup_")
        ], reverse=True)
        if backups:
            last_backup = backups[0].replace("backup_", "")

    return {
        "online": online,
        "last_backup": last_backup,
        "db_path": get_db_path(),
        "backup_dir": BACKUP_DIR,
        "media_dir": MEDIA_DIR
    }


def list_backups():
    """List all available backups."""
    if not os.path.exists(BACKUP_DIR):
        return []

    backups = []
    for d in sorted(os.listdir(BACKUP_DIR), reverse=True):
        full_path = os.path.join(BACKUP_DIR, d)
        if os.path.isdir(full_path) and d.startswith("backup_"):
            files = os.listdir(full_path)
            size = sum(os.path.getsize(os.path.join(full_path, f)) for f in files)
            backups.append({
                "name": d,
                "path": full_path,
                "files": files,
                "size_mb": round(size / (1024 * 1024), 2),
                "timestamp": d.replace("backup_", "")
            })

    return backups


def _resolve_backup_dir(backup_name):
    """Return a backup directory only if it lives inside BACKUP_DIR."""
    name = os.path.basename(str(backup_name or "").strip())
    if not name.startswith("backup_"):
        raise ValueError("Nome de backup inválido.")

    base = os.path.realpath(BACKUP_DIR)
    candidate = os.path.realpath(os.path.join(BACKUP_DIR, name))
    if os.path.commonpath([base, candidate]) != base or not os.path.isdir(candidate):
        raise ValueError("Pasta de backup não encontrada.")
    return candidate


def _find_backup_db(backup_dir):
    """Find the SQLite DB file inside a backup folder."""
    db_files = [
        f for f in os.listdir(backup_dir)
        if f.lower().endswith(".db") and os.path.isfile(os.path.join(backup_dir, f))
    ]
    if not db_files:
        raise ValueError("Nenhum banco SQLite encontrado neste backup.")
    db_files.sort()
    return os.path.join(backup_dir, db_files[0])


def _validate_backup_db(db_path):
    """Run a minimal integrity and schema check before restoring."""
    conn = sqlite3.connect(db_path)
    try:
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        if integrity != "ok":
            raise ValueError(f"Falha na verificação de integridade do backup: {integrity}")

        required_tables = {"clients", "loans", "payments", "settings"}
        rows = conn.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        ).fetchall()
        table_names = {row[0] for row in rows}
        missing = sorted(required_tables - table_names)
        if missing:
            raise ValueError(f"Backup sem tabelas obrigatórias: {', '.join(missing)}")
    finally:
        conn.close()


def restore_local_backup(backup_name):
    """
    Restore the active profile database from a local backup.
    A fresh safety backup is created before the active database is replaced.
    """
    backup_dir = _resolve_backup_dir(backup_name)
    source_db = _find_backup_db(backup_dir)
    _validate_backup_db(source_db)

    safety_backup = backup_local()
    if not safety_backup.get("success"):
        errors = ", ".join(safety_backup.get("errors", [])) or "erro desconhecido"
        raise RuntimeError(f"Backup de segurança falhou antes da restauração: {errors}")

    target_db = get_db_path()
    for suffix in ("-wal", "-shm"):
        sidecar = target_db + suffix
        if os.path.exists(sidecar):
            os.remove(sidecar)

    shutil.copy2(source_db, target_db)

    for suffix in ("-wal", "-shm"):
        sidecar = target_db + suffix
        if os.path.exists(sidecar):
            os.remove(sidecar)

    return {
        "success": True,
        "restored_from": backup_name,
        "source_db": source_db,
        "safety_backup": safety_backup
    }


# ── Backup agendado fora da instância + verificação de restauração ──

BACKUP_DEST_ENV = "PRAZO_CERTO_BACKUP_DEST"


def _prune_backups(base_dir, keep):
    """Mantém só os `keep` backups mais recentes em base_dir."""
    if keep is None or int(keep) <= 0 or not os.path.isdir(base_dir):
        return []
    entries = sorted(
        d for d in os.listdir(base_dir)
        if d.startswith("backup_") and os.path.isdir(os.path.join(base_dir, d))
    )
    removed = []
    for name in entries[: max(0, len(entries) - int(keep))]:
        shutil.rmtree(os.path.join(base_dir, name), ignore_errors=True)
        removed.append(name)
    return removed


def run_scheduled_backup(destination_dir=None, keep=30):
    """Backup automático agendável (cron/systemd/compose).

    Cria o backup local completo e copia a pasta para `destination_dir`
    (ou para a variável de ambiente PRAZO_CERTO_BACKUP_DEST), que deve
    apontar para fora da instância — por exemplo uma pasta do servidor
    sincronizada para outro lugar. Sem destino configurado, o backup
    fica só local e o retorno avisa isso com clareza.
    """
    result = backup_local()
    outcome = {
        "success": bool(result.get("success")),
        "timestamp": result.get("timestamp"),
        "local_files": [f["path"] for f in result.get("files", [])],
        "destination": None,
        "copied_to": None,
        "pruned": [],
        "errors": list(result.get("errors", [])),
    }
    if not outcome["success"]:
        return outcome

    dest = destination_dir or os.environ.get(BACKUP_DEST_ENV, "").strip()
    if not dest:
        outcome["warning"] = (
            "Destino externo não configurado (defina PRAZO_CERTO_BACKUP_DEST "
            "ou passe --destino): o backup ficou apenas dentro da instância."
        )
        outcome["pruned"] = _prune_backups(BACKUP_DIR, keep)
        return outcome

    dest = os.path.abspath(os.path.expanduser(dest))
    source_dir = os.path.join(BACKUP_DIR, f"backup_{result['timestamp']}")
    target_dir = os.path.join(dest, f"backup_{result['timestamp']}")
    try:
        os.makedirs(dest, exist_ok=True)
        if os.path.realpath(dest) == os.path.realpath(BACKUP_DIR):
            raise ValueError("O destino precisa ficar fora da pasta de backups da instância.")
        shutil.copytree(source_dir, target_dir)
        _validate_backup_db(_find_backup_db(target_dir))
    except Exception as e:
        outcome["success"] = False
        outcome["errors"].append(f"Falha ao copiar backup para fora da instância: {e}")
        return outcome

    outcome["destination"] = dest
    outcome["copied_to"] = target_dir
    outcome["pruned"] = _prune_backups(dest, keep) + _prune_backups(BACKUP_DIR, keep)
    return outcome


def verify_backup_restore(backup_name):
    """Testa a restauração sem tocar no banco ativo.

    Copia o banco do backup para uma pasta temporária, roda a verificação
    de integridade e conta registros das tabelas principais.
    """
    backup_dir = _resolve_backup_dir(backup_name)
    source_db = _find_backup_db(backup_dir)
    _validate_backup_db(source_db)

    with tempfile.TemporaryDirectory(prefix="prazo-certo-restore-") as tmp:
        restored_db = os.path.join(tmp, "restaurado.db")
        shutil.copy2(source_db, restored_db)
        conn = sqlite3.connect(restored_db)
        try:
            integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
            counts = {}
            for table in ("clients", "loans", "payments", "amortization_schedule",
                          "collection_messages", "message_templates"):
                exists = conn.execute(
                    "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
                    (table,),
                ).fetchone()
                counts[table] = (
                    conn.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
                    if exists else None
                )
        finally:
            conn.close()

    return {
        "success": integrity == "ok",
        "backup": backup_name,
        "integrity": integrity,
        "counts": counts,
    }


def _main(argv=None):
    import argparse

    parser = argparse.ArgumentParser(
        description="Backup agendado do Prazo Certo (uso em cron/systemd/compose)."
    )
    parser.add_argument("--agendado", action="store_true",
                        help="Cria o backup e copia para o destino externo.")
    parser.add_argument("--destino", default="",
                        help="Pasta fora da instância (ou variável PRAZO_CERTO_BACKUP_DEST).")
    parser.add_argument("--manter", type=int, default=30,
                        help="Quantos backups manter (padrão: 30).")
    parser.add_argument("--verificar", metavar="BACKUP",
                        help="Testa a restauração de um backup (ex.: backup_20261216_120000_000000).")
    args = parser.parse_args(argv)

    if args.verificar:
        print(json.dumps(verify_backup_restore(args.verificar), ensure_ascii=False, indent=2))
        return 0
    if args.agendado:
        outcome = run_scheduled_backup(args.destino or None, keep=args.manter)
        print(json.dumps(outcome, ensure_ascii=False, indent=2))
        return 0 if outcome["success"] else 1
    parser.print_help()
    return 2


if __name__ == "__main__":
    raise SystemExit(_main())


# ── Google Drive (sincronização opcional) ────────────────────────

DRIVE_CREDENTIALS_PATH = os.path.join(APP_SUPPORT_DIR, "google_credentials.json")
DRIVE_TOKEN_PATH = os.path.join(APP_SUPPORT_DIR, "google_token.json")
DRIVE_FOLDER_NAME = "PrazoCerto Backups"


def is_drive_configured():
    """Check if Google Drive credentials are set up."""
    return os.path.exists(DRIVE_CREDENTIALS_PATH)


def sync_to_drive():
    """
    Upload latest backup to Google Drive.
    Requires google_credentials.json in app support dir.
    Returns status dict.
    """
    if not is_drive_configured():
        return {
            "success": False,
            "error": "Google Drive não configurado. Coloque o arquivo de credenciais na pasta de dados do aplicativo."
        }

    if not check_internet():
        return {
            "success": False,
            "error": "Sem conexão com a internet. Backup salvo localmente."
        }

    try:
        from google.oauth2.credentials import Credentials
        from google_auth_oauthlib.flow import InstalledAppFlow
        from google.auth.transport.requests import Request
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload
        import pickle

        SCOPES = ['https://www.googleapis.com/auth/drive.file']

        creds = None
        if os.path.exists(DRIVE_TOKEN_PATH):
            with open(DRIVE_TOKEN_PATH, 'rb') as token:
                creds = pickle.load(token)

        if not creds or not creds.valid:
            if creds and creds.expired and creds.refresh_token:
                creds.refresh(Request())
            else:
                flow = InstalledAppFlow.from_client_secrets_file(
                    DRIVE_CREDENTIALS_PATH, SCOPES)
                creds = flow.run_local_server(port=0)
            with open(DRIVE_TOKEN_PATH, 'wb') as token:
                pickle.dump(creds, token)

        service = build('drive', 'v3', credentials=creds)

        # Find or create backup folder
        query = f"name='{DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        results = service.files().list(q=query, spaces='drive').execute()
        folders = results.get('files', [])

        if folders:
            folder_id = folders[0]['id']
        else:
            folder_metadata = {
                'name': DRIVE_FOLDER_NAME,
                'mimeType': 'application/vnd.google-apps.folder'
            }
            folder = service.files().create(body=folder_metadata, fields='id').execute()
            folder_id = folder.get('id')

        # Create fresh local backup first
        backup_result = backup_local()
        if not backup_result['success']:
            return {"success": False, "error": "Backup local falhou antes do envio"}

        # Upload each backup file
        uploaded = []
        for file_info in backup_result['files']:
            file_metadata = {
                'name': os.path.basename(file_info['path']),
                'parents': [folder_id]
            }
            media = MediaFileUpload(file_info['path'])
            uploaded_file = service.files().create(
                body=file_metadata, media_body=media, fields='id,name'
            ).execute()
            uploaded.append(uploaded_file['name'])

        return {
            "success": True,
            "folder_id": folder_id,
            "uploaded_files": uploaded,
            "drive_url": f"https://drive.google.com/drive/folders/{folder_id}"
        }

    except Exception as e:
        # Fallback: ensure local backup exists
        backup_local()
        return {
            "success": False,
            "error": f"Falha na sincronização com o Drive: {str(e)}. Backup local criado como reserva."
        }


def open_drive_folder():
    """Get the Google Drive folder URL for browser opening."""
    if not is_drive_configured():
        return None

    try:
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        import pickle

        if not os.path.exists(DRIVE_TOKEN_PATH):
            return None

        with open(DRIVE_TOKEN_PATH, 'rb') as token:
            creds = pickle.load(token)

        service = build('drive', 'v3', credentials=creds)
        query = f"name='{DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
        results = service.files().list(q=query, spaces='drive').execute()
        folders = results.get('files', [])

        if folders:
            return f"https://drive.google.com/drive/folders/{folders[0]['id']}"

    except Exception:
        pass

    return None
