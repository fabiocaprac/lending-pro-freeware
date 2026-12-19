"""Fase 0: cobrança WhatsApp copiar-e-colar, Pix, fila e backup agendado."""

import importlib
import os
import sys
from datetime import date, timedelta


PROJECT_MODULES = [
    "app_config", "currency_utils", "collection_whatsapp", "api", "backup",
    "database", "demo_generator", "excel_export", "loan_engine", "logger",
    "pdf_generator",
]


def fresh_api(tmp_path, monkeypatch):
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.delenv("APPDATA", raising=False)
    monkeypatch.delenv("PH_LENDING_DATA_DIR", raising=False)
    for name in PROJECT_MODULES:
        sys.modules.pop(name, None)
    api = importlib.import_module("api")
    backup = importlib.import_module("backup")
    return api.Api(), api, backup


def make_loan_due(api_obj, due_in_days=0, principal=1200):
    client_id = api_obj.create_client({
        "first_name": "Maria",
        "last_name": "Silva",
        "contact": "(85) 99999-1234",
        "rating": 4,
    })
    start = date.today() + timedelta(days=due_in_days - 30)
    created = api_obj.create_loan(
        client_id, principal, 12, "fixed", 3, start.isoformat()
    )
    assert created["success"] is True
    loan = api_obj.get_loan(created["loan_id"])
    return client_id, created["loan_id"], loan


def configure_pix(api_obj):
    assert api_obj.save_settings({
        "company_name": "Loja Exemplo",
        "pix_key": "juan@example.com",
        "pix_receiver_name": "Loja Exemplo LTDA",
        "pix_city": "Fortaleza",
        "whatsapp_weekly_limit": "3",
    }) is True


# ── Pix copia-e-cola ─────────────────────────────────────────────

def test_pix_payload_crc_value_and_txid():
    from collection_whatsapp import build_pix_payload, crc16_ccitt

    payload = build_pix_payload(
        pix_key="juan@example.com",
        receiver_name="Loja Exemplo LTDA",
        city="Fortaleza",
        amount=448.0,
        txid="PC7P21",
    )
    assert payload.startswith("000201")
    assert "br.gov.bcb.pix" in payload
    assert "juan@example.com" in payload
    assert "5303986" in payload          # moeda BRL
    assert "5406448.00" in payload       # valor exato
    assert "5802BR" in payload
    assert "PC7P21" in payload           # txid contrato/parcela
    body, crc = payload[:-4], payload[-4:]
    assert body.endswith("6304")
    assert crc16_ccitt(body) == crc


def test_pix_payload_requires_key_and_receiver():
    from collection_whatsapp import build_pix_payload
    import pytest

    with pytest.raises(ValueError, match="Chave Pix não configurada"):
        build_pix_payload(pix_key="", receiver_name="Loja", city="Fortaleza",
                          amount=10, txid="PC1P1")
    with pytest.raises(ValueError, match="recebedor"):
        build_pix_payload(pix_key="juan@example.com", receiver_name="", city="Fortaleza",
                          amount=10, txid="PC1P1")


def test_phone_normalization_and_wa_link():
    from collection_whatsapp import normalize_phone_br, whatsapp_link

    assert normalize_phone_br("(85) 99999-1234") == "5585999991234"
    assert normalize_phone_br("+55 85 99999-1234") == "5585999991234"
    assert normalize_phone_br("123") == ""
    link = whatsapp_link("(85) 99999-1234", "Olá, Maria!")
    assert link.startswith("https://wa.me/5585999991234?text=")


def test_classify_and_render():
    from collection_whatsapp import classify_situation, render_template

    today = date(2026, 12, 16)
    assert classify_situation("2026-12-19", today) == "vence_3_dias"
    assert classify_situation("2026-12-17", today) == "vence_amanha"
    assert classify_situation("2026-12-16", today) == "vence_hoje"
    assert classify_situation("2026-12-14", today) == "atrasado_1_3"
    assert classify_situation("2026-12-09", today) == "atrasado_7"
    assert classify_situation("2026-11-20", today) == "atrasado_15_mais"
    assert classify_situation("2026-12-25", today) is None
    rendered = render_template(
        "Olá {nome}, {valor} vence {vencimento}. {desconhecida}",
        {"nome": "Maria", "valor": "R$ 448,00", "vencimento": "16/12/2026"},
    )
    assert rendered == "Olá Maria, R$ 448,00 vence 16/12/2026. {desconhecida}"


# ── Fluxo completo na API ────────────────────────────────────────

def test_preview_message_matches_installment_and_pix(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    client_id, loan_id, loan = make_loan_due(api_obj, due_in_days=0)
    schedule = loan["schedule"][0]

    preview = api_obj.preview_collection_message(schedule_id=schedule["id"])
    assert preview["success"] is True
    assert preview["situation"] == "vence_hoje"
    assert preview["amount"] == schedule["total_due"]
    assert "Maria Silva" in preview["message"]
    assert "Loja Exemplo" in preview["message"]
    assert preview["pix_payload"] in preview["message"]
    assert f"PC{loan_id}P{schedule['id']}" in preview["pix_payload"]
    assert preview["whatsapp_link"].startswith("https://wa.me/5585999991234?text=")
    assert preview["blocked_reason"] == ""

    # Pelo cliente: resolve a próxima parcela em aberto.
    by_client = api_obj.preview_collection_message(client_id=client_id)
    assert by_client["schedule_id"] == schedule["id"]


def test_preview_without_pix_config_warns_in_pt_br(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    _, _, loan = make_loan_due(api_obj, due_in_days=1)
    preview = api_obj.preview_collection_message(
        schedule_id=loan["schedule"][0]["id"]
    )
    assert preview["success"] is True
    assert preview["pix_payload"] == ""
    assert "Chave Pix não configurada" in preview["pix_error"]


def test_templates_editable_and_persisted(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    templates = api_obj.get_collection_templates()
    assert {t["situation"] for t in templates} == {
        "vence_3_dias", "vence_amanha", "vence_hoje", "atrasado_1_3",
        "atrasado_7", "atrasado_15_mais", "pagamento_parcial", "recibo",
    }
    for template in templates:
        if template["situation"] == "vence_hoje":
            template["text"] = "Oi {nome}, hoje vence {valor} na {loja}."
    assert api_obj.save_collection_templates(templates)["success"] is True

    _, _, loan = make_loan_due(api_obj, due_in_days=0)
    preview = api_obj.preview_collection_message(
        schedule_id=loan["schedule"][0]["id"]
    )
    assert preview["message"].startswith("Oi Maria Silva, hoje vence R$")


def test_queue_dedup_weekly_limit_and_opt_out(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    client_id, loan_id, loan = make_loan_due(api_obj, due_in_days=-2)
    schedule_id = loan["schedule"][0]["id"]

    queue = api_obj.get_collection_queue()
    assert len(queue) == 1
    assert queue[0]["situation"] == "atrasado_1_3"
    assert queue[0]["days_overdue"] == 2
    assert queue[0]["blocked_reason"] == ""

    preview = api_obj.preview_collection_message(schedule_id=schedule_id)
    sent = api_obj.mark_collection_sent(
        schedule_id, preview["situation"], preview["message"], channel="wa_me"
    )
    assert sent["success"] is True

    # Mesma etapa, mesma parcela, mesmo dia: bloqueia.
    again = api_obj.mark_collection_sent(
        schedule_id, preview["situation"], preview["message"]
    )
    assert again["success"] is False
    assert "já foi marcada como enviada hoje" in again["error"]

    queue = api_obj.get_collection_queue()
    assert queue[0]["sent_today_same_stage"] is True
    assert "já enviada hoje" in queue[0]["blocked_reason"]

    history = api_obj.get_collection_history(client_id)
    assert len(history) == 1
    assert history[0]["channel"] == "wa_me"
    assert history[0]["situation_label"] == "Atrasado (1 a 3 dias)"

    # Limite semanal: baixa o limite para 1 e tenta outra etapa.
    assert api_obj.save_settings({"whatsapp_weekly_limit": "1"}) is True
    limited = api_obj.mark_collection_sent(
        schedule_id, "atrasado_7", "Outra mensagem"
    )
    assert limited["success"] is False
    assert "Limite semanal atingido" in limited["error"]

    # Opt-out bloqueia na hora, mesmo sem limite.
    assert api_obj.save_settings({"whatsapp_weekly_limit": "0"}) is True
    assert api_obj.set_client_whatsapp_opt(client_id, False)["success"] is True
    blocked = api_obj.mark_collection_sent(
        schedule_id, "atrasado_7", "Outra mensagem"
    )
    assert blocked["success"] is False
    assert "opt-out" in blocked["error"]
    queue = api_obj.get_collection_queue()
    assert queue[0]["opted_out"] is True


def test_partial_payment_and_receipt_messages(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    _, loan_id, loan = make_loan_due(api_obj, due_in_days=0)
    schedule = loan["schedule"][0]
    payment_id = api_obj.record_payment(
        loan_id, 100, "pix", date.today().isoformat(), "parcial"
    )
    assert isinstance(payment_id, int)

    partial = api_obj.preview_collection_message(payment_id=payment_id)
    assert partial["situation"] == "pagamento_parcial"
    assert partial["amount"] == round(schedule["total_due"] - 100, 2)
    assert "saldo" in partial["message"].lower()

    receipt = api_obj.preview_collection_message(
        payment_id=payment_id, situation="recibo"
    )
    assert receipt["amount"] == 100
    assert receipt["pix_payload"] == ""
    assert "Confirmamos o recebimento" in receipt["message"]


# ── Backup agendado + restauração ────────────────────────────────

def test_scheduled_backup_copies_outside_and_restore_verifies(tmp_path, monkeypatch):
    api_obj, _, backup = fresh_api(tmp_path, monkeypatch)
    make_loan_due(api_obj, due_in_days=0)

    destination = tmp_path / "fora-da-instancia"
    outcome = backup.run_scheduled_backup(str(destination), keep=5)
    assert outcome["success"] is True
    assert outcome["copied_to"].startswith(str(destination))
    assert os.path.isdir(outcome["copied_to"])

    backup_name = os.path.basename(outcome["copied_to"])
    # A verificação lê da pasta local de backups da instância.
    verified = backup.verify_backup_restore(backup_name)
    assert verified["success"] is True
    assert verified["integrity"] == "ok"
    assert verified["counts"]["clients"] == 1
    assert verified["counts"]["loans"] == 1
    assert verified["counts"]["collection_messages"] == 0


def test_scheduled_backup_without_destination_warns(tmp_path, monkeypatch):
    api_obj, _, backup = fresh_api(tmp_path, monkeypatch)
    monkeypatch.delenv("PRAZO_CERTO_BACKUP_DEST", raising=False)
    outcome = backup.run_scheduled_backup(None, keep=5)
    assert outcome["success"] is True
    assert outcome["copied_to"] is None
    assert "Destino externo não configurado" in outcome["warning"]


# ── Correções da análise visual (16/12/2026) ─────────────────────

def test_message_without_pix_never_breaks_sentence():
    from collection_whatsapp import DEFAULT_TEMPLATES, build_variables, render_template

    variables = build_variables(
        client_name="Maria Silva", shop_name="Loja Exemplo", amount=448,
        due_date="2026-12-16", installment_number=2, total_installments=12,
        overdue_days=7, remaining_balance=100,
    )  # sem chave/payload Pix
    for situation, template in DEFAULT_TEMPLATES.items():
        message = render_template(template, variables)
        assert "copia-e-cola:" not in message, situation
        assert "pelo Pix." not in message, situation
        assert "{pix" not in message and "{chave" not in message, situation
        assert "  " not in message, situation
        assert "Maria Silva" in message, situation
    # Rodapé preservado mesmo sem a frase do Pix.
    assert "Se já pagou, desconsidere" in render_template(
        DEFAULT_TEMPLATES["vence_hoje"], variables
    )
    assert "negociarmos um novo prazo" in render_template(
        DEFAULT_TEMPLATES["atrasado_15_mais"], variables
    )
    # Modelo editado pela loja citando {chave_pix} também não quebra.
    custom = "Oi {nome}, pague na chave {chave_pix}. Obrigado! — {loja}"
    assert render_template(custom, variables) == "Oi Maria Silva. Obrigado! — Loja Exemplo"
    # Nome/loja vazios não deixam "Olá, !" nem "Aqui é da ."
    empty = build_variables(
        client_name="", shop_name="", amount=10, due_date="2026-12-16",
        installment_number=1, total_installments=3,
    )
    message = render_template(DEFAULT_TEMPLATES["vence_hoje"], empty)
    assert message.startswith("Olá! Sua parcela 1/3")
    assert "Aqui é da" not in message and not message.endswith("—")


def test_phone_validation_brazilian_format():
    from collection_whatsapp import normalize_phone_br, validate_phone_br

    assert validate_phone_br("(85) 99999-0000") == ("5585999990000", "")
    assert validate_phone_br("85999990000")[0] == "5585999990000"
    assert validate_phone_br("+55 85 99999-0000")[0] == "5585999990000"
    assert validate_phone_br("0 85 99999-0000")[0] == "5585999990000"
    assert validate_phone_br("(85) 3232-1010")[0] == "558532321010"  # fixo
    # Inválidos: sem DDD, DDD inexistente, celular sem 9, número estrangeiro.
    for raw in ("99999-0000", "(20) 99999-0000", "(85) 89999-0000",
                "09271234511", "123", ""):
        normalized, error = validate_phone_br(raw)
        assert normalized == "" and error, raw
        assert normalize_phone_br(raw) == ""


def test_preview_reports_invalid_phone_without_blocking(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    client_id = api_obj.create_client({
        "first_name": "João", "last_name": "Sem DDD",
        "contact": "99999-0000", "rating": 3,
    })  # salvar cliente não é bloqueado pelo telefone inválido
    start = date.today() - timedelta(days=30)
    created = api_obj.create_loan(client_id, 1200, 12, "fixed", 3, start.isoformat())
    loan = api_obj.get_loan(created["loan_id"])
    preview = api_obj.preview_collection_message(
        schedule_id=loan["schedule"][0]["id"]
    )
    assert preview["success"] is True
    assert preview["phone_normalized"] == ""
    assert "DDD" in preview["phone_error"]
    assert preview["whatsapp_link"].startswith("https://wa.me/?text=")


def test_queue_items_carry_client_for_grouping(tmp_path, monkeypatch):
    api_obj, _, _ = fresh_api(tmp_path, monkeypatch)
    configure_pix(api_obj)
    # Contrato com 3 parcelas vencidas do mesmo cliente.
    client_id, loan_id, loan = make_loan_due(api_obj, due_in_days=-90)
    queue = api_obj.get_collection_queue()
    mine = [item for item in queue if item["client_id"] == client_id]
    assert len(mine) >= 3
    assert all(item["client_name"] == "Maria Silva" for item in mine)
    assert len({item["schedule_id"] for item in mine}) == len(mine)
