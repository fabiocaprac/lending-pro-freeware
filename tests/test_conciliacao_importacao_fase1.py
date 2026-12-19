"""Fase 1: conciliação bancária por importação OFX/CSV.

Decisão do Fabio em 16/12/2026: importação primeiro, revendedor depois.
O motor sugere, a loja confirma — nenhuma baixa automática.
"""

import base64
import importlib
import sys
from datetime import date, timedelta

PROJECT_MODULES = [
    "app_config", "currency_utils", "collection_whatsapp", "reconciliation",
    "api", "backup", "database", "demo_generator", "excel_export",
    "loan_engine", "logger", "pdf_generator",
]


def fresh_api(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.delenv("APPDATA", raising=False)
    monkeypatch.delenv("PH_LENDING_DATA_DIR", raising=False)
    for name in PROJECT_MODULES:
        sys.modules.pop(name, None)
    api = importlib.import_module("api")
    return api.Api()


def make_loan(api_obj, first="Maria", last="Silva", principal=1200,
              due_in_days=0, term=3):
    client_id = api_obj.create_client({
        "first_name": first, "last_name": last,
        "contact": "(85) 99999-1234", "rating": 4,
    })
    start = date.today() + timedelta(days=due_in_days - 30)
    created = api_obj.create_loan(
        client_id, principal, 12, "fixed", term, start.isoformat()
    )
    assert created["success"] is True
    loan = api_obj.get_loan(created["loan_id"])
    return client_id, created["loan_id"], loan


def b64(text):
    return base64.b64encode(text.encode("utf-8")).decode()


def csv_statement(rows):
    lines = ["Data;Descrição;Valor;Pagador;Identificador"]
    for posted, description, amount, payer, external_id in rows:
        value = f"{amount:.2f}".replace(".", ",")
        lines.append(
            f"{posted.strftime('%d/%m/%Y')};{description};{value};{payer};{external_id}"
        )
    return "\n".join(lines) + "\n"


# ── Parsers puros ────────────────────────────────────────────────────────

def test_parse_amount_ptbr_en_e_sinais():
    from reconciliation import parse_amount

    assert parse_amount("1.234,56") == 1234.56
    assert parse_amount("1,234.56") == 1234.56
    assert parse_amount("R$ 265,00") == 265.00
    assert parse_amount("-89,90") == -89.90
    assert parse_amount("(89,90)") == -89.90
    assert parse_amount("265.00") == 265.00
    assert parse_amount("100,00 D") == -100.00
    assert parse_amount("100,00 C") == 100.00
    assert parse_amount("") is None
    assert parse_amount("abc") is None


def test_parse_date_ptbr_iso_ofx():
    from reconciliation import parse_date

    assert parse_date("16/12/2026") == date(2026, 12, 16)
    assert parse_date("2026-12-16") == date(2026, 12, 16)
    assert parse_date("20261216120000[-3:BRT]") == date(2026, 12, 16)
    assert parse_date("16-12-2026") == date(2026, 12, 16)
    assert parse_date("lixo") is None


def test_parse_ofx_sgml_com_txid_e_pagador():
    from reconciliation import parse_ofx

    ofx = (
        "OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\n\n<OFX>\n<BANKTRANLIST>\n"
        "<STMTTRN>\n<TRNTYPE>CREDIT\n<DTPOSTED>20261216120000[-3:BRT]\n"
        "<TRNAMT>448.00\n<FITID>ABC123\n<NAME>MARIA SILVA\n"
        "<MEMO>PIX RECEBIDO PC1P1\n</STMTTRN>\n"
        "<STMTTRN>\n<TRNTYPE>DEBIT\n<DTPOSTED>20261216\n"
        "<TRNAMT>-89.90\n<FITID>ABC124\n<MEMO>TARIFA\n</STMTTRN>\n"
        "</BANKTRANLIST>\n</OFX>\n"
    )
    transactions = parse_ofx(ofx)
    assert len(transactions) == 2
    credit = transactions[0]
    assert credit["amount"] == 448.00
    assert credit["posted_date"] == "2026-12-16"
    assert credit["payer_name"] == "MARIA SILVA"
    assert credit["external_id"] == "ABC123"
    assert credit["txid"] == "PC1P1"
    assert transactions[1]["amount"] == -89.90


def test_parse_csv_credito_debito_separados_e_mapeamento_manual():
    from reconciliation import parse_csv

    text = (
        "Quando;O que;Entrou;Saiu\n"
        "16/12/2026;PIX MARIA;448,00;\n"
        "16/12/2026;TARIFA;;89,90\n"
    )
    transactions, info = parse_csv(text)
    assert info["needs_mapping"] is True
    assert transactions == []
    transactions, info = parse_csv(
        text, mapping={"date": 0, "description": 1, "credit": 2, "debit": 3}
    )
    assert [t["amount"] for t in transactions] == [448.00, -89.90]


def test_dedup_keys_estaveis_e_identicos_no_mesmo_arquivo():
    from reconciliation import dedup_keys

    base = {
        "posted_date": "2026-12-16", "amount": 100.0,
        "description": "PIX RECEBIDO MARIA", "payer_name": "Maria",
        "external_id": "",
    }
    keys = dedup_keys([dict(base), dict(base)])
    assert keys[0] != keys[1]           # dois Pix idênticos = dois créditos
    assert dedup_keys([dict(base)])[0] == keys[0]  # reimportar = mesma chave
    with_id = dict(base, external_id="FIT1")
    assert dedup_keys([with_id, dict(with_id)])[0] == dedup_keys([with_id])[0]


# ── Fluxo completo na API ────────────────────────────────────────────────

def test_import_csv_sugere_exato_e_confirma_baixa(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    _, loan_id, loan = make_loan(api_obj)
    first = loan["schedule"][0]
    statement = csv_statement([
        (date.today(), "PIX RECEBIDO MARIA SILVA", first["total_due"],
         "Maria Silva", "EXT1"),
        (date.today(), "PIX RECEBIDO PESSOA SEM CADASTRO", 150.00,
         "Pessoa Sem Cadastro", "EXT2"),
        (date.today(), "TARIFA PACOTE", -89.90, "", "EXT3"),
    ])
    preview = api_obj.preview_bank_statement("extrato.csv", b64(statement))
    assert preview["success"] is True
    assert preview["format"] == "csv"
    assert preview["credit_rows"] == 2 and preview["debit_rows"] == 1

    result = api_obj.import_bank_statement("extrato.csv", b64(statement))
    assert result["success"] is True
    assert result["new_rows"] == 3 and result["duplicate_rows"] == 0

    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["suggested"] == 1
    assert queue["stats"]["unmatched"] == 1
    suggestion = queue["suggestions"][0]["suggestion"]
    assert suggestion["client_name"] == "Maria Silva"
    assert suggestion["confidence"] == "exato"
    assert suggestion["schedule_id"] == first["id"]

    # Nada baixado antes da confirmação humana.
    assert api_obj.get_loan(loan_id)["payments"] == []

    confirmed = api_obj.confirm_reconciliation(suggestion["match_id"])
    assert confirmed["success"] is True
    assert confirmed["amount"] == first["total_due"]
    assert confirmed["schedule_outstanding_after"] == 0
    payments = api_obj.get_loan(loan_id)["payments"]
    assert len(payments) == 1
    assert payments[0]["payment_method"] == "pix"
    assert "Conciliação por importação" in payments[0]["notes"]

    # Confirmar de novo não duplica a baixa.
    again = api_obj.confirm_reconciliation(suggestion["match_id"])
    assert again["success"] is False
    assert len(api_obj.get_loan(loan_id)["payments"]) == 1
    assert api_obj.get_reconciliation_queue()["stats"]["reconciled"] == 1


def test_reimportar_mesmo_extrato_nao_duplica(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    _, _, loan = make_loan(api_obj)
    first = loan["schedule"][0]
    statement = csv_statement([
        (date.today(), "PIX RECEBIDO MARIA SILVA", first["total_due"],
         "Maria Silva", "EXT1"),
    ])
    first_import = api_obj.import_bank_statement("extrato.csv", b64(statement))
    second_import = api_obj.import_bank_statement("extrato.csv", b64(statement))
    assert first_import["new_rows"] == 1
    assert second_import["new_rows"] == 0
    assert second_import["duplicate_rows"] == 1
    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["credits_total"] == 1
    assert len(queue["imports"]) == 2


def test_rejeitar_sugestao_nao_volta_e_credito_fica_manual(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    _, loan_id, loan = make_loan(api_obj)
    first = loan["schedule"][0]
    statement = csv_statement([
        (date.today(), "PIX RECEBIDO MARIA SILVA", first["total_due"],
         "Maria Silva", "EXT1"),
    ])
    api_obj.import_bank_statement("extrato.csv", b64(statement))
    queue = api_obj.get_reconciliation_queue()
    match_id = queue["suggestions"][0]["suggestion"]["match_id"]
    assert api_obj.reject_reconciliation(match_id)["success"] is True
    # Reimportar não recria a sugestão rejeitada.
    api_obj.import_bank_statement("extrato.csv", b64(statement))
    queue = api_obj.get_reconciliation_queue()
    # A parcela rejeitada não volta (outra parecida pode ser sugerida).
    suggested_ids = {
        entry["suggestion"]["schedule_id"] for entry in queue["suggestions"]
    } | {
        alt["schedule_id"]
        for entry in queue["suggestions"] for alt in entry["alternatives"]
    }
    assert first["id"] not in suggested_ids
    assert api_obj.get_loan(loan_id)["payments"] == []
    # Casamento manual continua possível.
    tx_id = queue["suggestions"][0]["bank_transaction_id"]
    manual = api_obj.confirm_reconciliation_manual(tx_id, first["id"])
    assert manual["success"] is True
    assert len(api_obj.get_loan(loan_id)["payments"]) == 1


def test_valor_igual_sem_nome_vira_revisao_manual(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    make_loan(api_obj, first="Maria", last="Silva")
    make_loan(api_obj, first="João", last="Souza")
    queue_before = api_obj.get_reconciliation_queue()
    amount = queue_before["open_installments"][0]["outstanding"]
    statement = csv_statement([
        (date.today(), "PIX RECEBIDO", amount, "", "EXT9"),
    ])
    api_obj.import_bank_statement("extrato.csv", b64(statement))
    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["suggested"] == 1
    entry = queue["suggestions"][0]
    # Duas parcelas iguais sem pagador: ambíguo, nunca "exato".
    assert entry["suggestion"]["confidence"] == "manual"
    assert len(entry["alternatives"]) >= 1


def test_import_ofx_com_txid_casa_parcela_certa(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    _, loan_id, loan = make_loan(api_obj)
    second = loan["schedule"][1]
    ofx = (
        "OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\n\n<OFX>\n<BANKTRANLIST>\n"
        "<STMTTRN>\n<TRNTYPE>CREDIT\n"
        f"<DTPOSTED>{date.today().strftime('%Y%m%d')}120000[-3:BRT]\n"
        f"<TRNAMT>{second['total_due']:.2f}\n<FITID>OFX1\n"
        "<NAME>MARIA SILVA\n"
        f"<MEMO>PIX RECEBIDO PC{loan_id}P{second['id']}\n</STMTTRN>\n"
        "</BANKTRANLIST>\n</OFX>\n"
    )
    result = api_obj.import_bank_statement("extrato.ofx", b64(ofx))
    assert result["success"] is True and result["format"] == "ofx"
    queue = api_obj.get_reconciliation_queue()
    suggestion = queue["suggestions"][0]["suggestion"]
    assert suggestion["schedule_id"] == second["id"]
    assert suggestion["confidence"] == "exato"
    confirmed = api_obj.confirm_reconciliation(suggestion["match_id"])
    assert confirmed["success"] is True
    # A alocação cai na parcela do txid, não na mais antiga.
    refreshed = api_obj.get_loan(loan_id)
    paid = {row["id"]: row.get("allocated", 0) for row in refreshed["schedule"]}
    assert paid[second["id"]] == second["total_due"]


def test_csv_sem_colunas_reconhecidas_pede_mapeamento(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    make_loan(api_obj)
    statement = "Quando;O que;Quanto\n16/12/2026;PIX MARIA;448,00\n"
    result = api_obj.import_bank_statement("extrato.csv", b64(statement))
    assert result["success"] is False
    assert result["needs_mapping"] is True
    mapped = api_obj.import_bank_statement(
        "extrato.csv", b64(statement),
        mapping={"date": 0, "description": 1, "amount": 2},
    )
    assert mapped["success"] is True
    assert mapped["new_rows"] == 1


def test_ignorar_credito_sem_parcela(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    make_loan(api_obj)
    statement = csv_statement([
        (date.today(), "PIX RECEBIDO FORNECEDOR", 999.99, "Fornecedor", "EXT7"),
    ])
    api_obj.import_bank_statement("extrato.csv", b64(statement))
    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["unmatched"] == 1
    tx_id = queue["unmatched"][0]["id"]
    assert api_obj.ignore_bank_transaction(tx_id)["success"] is True
    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["unmatched"] == 0
    assert queue["stats"]["ignored"] == 1


def test_extrato_exemplo_so_no_modo_demonstracao(tmp_path, monkeypatch):
    api_obj = fresh_api(tmp_path, monkeypatch)
    make_loan(api_obj)
    blocked = api_obj.get_sample_bank_statement("ofx")
    assert blocked["success"] is False
    api_obj._is_demo = True
    sample = api_obj.get_sample_bank_statement("ofx")
    assert sample["success"] is True
    assert sample["filename"].endswith(".ofx")
    result = api_obj.import_bank_statement(
        sample["filename"], b64(sample["content"])
    )
    assert result["success"] is True
    queue = api_obj.get_reconciliation_queue()
    assert queue["stats"]["suggested"] >= 1
    assert queue["stats"]["unmatched"] >= 1  # crédito sem cadastro do exemplo
