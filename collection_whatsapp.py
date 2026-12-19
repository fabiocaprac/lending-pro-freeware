"""Cobrança por WhatsApp (copiar e colar) e Pix copia-e-cola — Prazo Certo.

Módulo puro, sem banco de dados: modelos de mensagem por situação,
renderização de variáveis, payload Pix (BR Code/EMV com CRC16) e
normalização de telefone para links wa.me.

Tom das mensagens: respeitoso e firme, com identificação da loja e
canal para contestar ou negociar. Sem ameaça e sem exposição a terceiros.
"""

from __future__ import annotations

import re
import unicodedata
from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from urllib.parse import quote

from currency_utils import format_date_br, format_money

# Situações de cobrança (etapas da régua manual).
SITUATIONS = (
    "vence_3_dias",
    "vence_amanha",
    "vence_hoje",
    "atrasado_1_3",
    "atrasado_7",
    "atrasado_15_mais",
    "pagamento_parcial",
    "recibo",
)

SITUATION_LABELS = {
    "vence_3_dias": "Vence em 3 dias",
    "vence_amanha": "Vence amanhã",
    "vence_hoje": "Vence hoje",
    "atrasado_1_3": "Atrasado (1 a 3 dias)",
    "atrasado_7": "Atrasado (cerca de 7 dias)",
    "atrasado_15_mais": "Atrasado (15 dias ou mais)",
    "pagamento_parcial": "Pagamento parcial (saldo restante)",
    "recibo": "Recibo de pagamento",
}

_FOOTER = (
    "Se já pagou, desconsidere esta mensagem. "
    "Qualquer dúvida ou se precisar negociar, é só responder por aqui. — {loja}"
)

DEFAULT_TEMPLATES = {
    "vence_3_dias": (
        "Olá, {nome}! Aqui é da {loja}. Passando para lembrar que a parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, vence em "
        "{vencimento}. Para pagar pelo Pix, use o código copia-e-cola: "
        "{pix_copia_e_cola} " + _FOOTER
    ),
    "vence_amanha": (
        "Olá, {nome}! Aqui é da {loja}. Sua parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, vence amanhã, "
        "{vencimento}. Para pagar pelo Pix, use o código copia-e-cola: "
        "{pix_copia_e_cola} " + _FOOTER
    ),
    "vence_hoje": (
        "Olá, {nome}! Aqui é da {loja}. Sua parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, vence hoje, "
        "{vencimento}. Para pagar pelo Pix, use o código copia-e-cola: "
        "{pix_copia_e_cola} " + _FOOTER
    ),
    "atrasado_1_3": (
        "Olá, {nome}! Aqui é da {loja}. Sua parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, venceu em "
        "{vencimento} e ainda consta em aberto. Para regularizar pelo Pix, "
        "use o código copia-e-cola: {pix_copia_e_cola} " + _FOOTER
    ),
    "atrasado_7": (
        "Olá, {nome}! Aqui é da {loja}. Sua parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, venceu em "
        "{vencimento} (há {dias_atraso} dias) e continua em aberto. "
        "Para regularizar pelo Pix, use o código copia-e-cola: "
        "{pix_copia_e_cola} Se estiver com dificuldade, responda por aqui "
        "para combinarmos a melhor forma. — {loja}"
    ),
    "atrasado_15_mais": (
        "Olá, {nome}! Aqui é da {loja}. Precisamos regularizar a parcela "
        "{parcela_atual}/{total_parcelas}, no valor de {valor}, vencida em "
        "{vencimento} (há {dias_atraso} dias). Para pagar pelo Pix, use o "
        "código copia-e-cola: {pix_copia_e_cola} Se não conseguir pagar "
        "agora, responda por aqui para negociarmos um novo prazo. — {loja}"
    ),
    "pagamento_parcial": (
        "Olá, {nome}! Aqui é da {loja}. Recebemos seu pagamento parcial. "
        "Ainda resta o saldo de {saldo_restante} da parcela "
        "{parcela_atual}/{total_parcelas}, com vencimento em {vencimento}. "
        "Para quitar o restante pelo Pix, use o código copia-e-cola: "
        "{pix_copia_e_cola} " + _FOOTER
    ),
    "recibo": (
        "Olá, {nome}! Aqui é da {loja}. Confirmamos o recebimento de "
        "{valor} referente à parcela {parcela_atual}/{total_parcelas}. "
        "Saldo restante do contrato: {saldo_restante}. Obrigado pela "
        "confiança! Qualquer dúvida, é só responder por aqui. — {loja}"
    ),
}

TEMPLATE_VARIABLES = (
    "nome", "loja", "valor", "vencimento", "parcela_atual",
    "total_parcelas", "dias_atraso", "saldo_restante", "chave_pix",
    "pix_copia_e_cola",
)


def classify_situation(due_date, today=None):
    """Classifica a etapa de cobrança pela distância até o vencimento.

    Retorna None quando a parcela vence em mais de 3 dias (fora da fila).
    """
    due = _as_date(due_date)
    ref = _as_date(today) if today else date.today()
    delta = (due - ref).days  # positivo = ainda vai vencer
    if delta > 3:
        return None
    if delta >= 2:
        return "vence_3_dias"
    if delta == 1:
        return "vence_amanha"
    if delta == 0:
        return "vence_hoje"
    overdue = -delta
    if overdue <= 3:
        return "atrasado_1_3"
    if overdue <= 14:
        return "atrasado_7"
    return "atrasado_15_mais"


def days_overdue(due_date, today=None):
    due = _as_date(due_date)
    ref = _as_date(today) if today else date.today()
    return max(0, (ref - due).days)


def render_template(template, variables):
    """Substitui {variavel} sem deixar frase quebrada.

    - Variável conhecida vazia de Pix ({pix_copia_e_cola}/{chave_pix}):
      a frase inteira que a contém é omitida (nunca sai "use o código
      copia-e-cola:" seguido de vazio).
    - Outras variáveis vazias: limpezas pontuais ("Olá, !" -> "Olá!",
      "parcela /" some, "(há  dias)" some, assinatura "— " some).
    - Variável desconhecida é mantida visível (erro de digitação no modelo).
    """
    text = str(template or "")
    variables = variables or {}

    def _empty(key):
        return not str(variables.get(key, "") or "").strip()

    # 1) Sem Pix: remove as frases que citam o Pix. Nos modelos, a frase
    # seguinte ao {pix_copia_e_cola} nem sempre tem ponto antes ("...cola:
    # {pix} Se já pagou..."), então marcamos a fronteira para não apagar
    # junto a frase seguinte.
    if _empty("pix_copia_e_cola") or _empty("chave_pix"):
        text = re.sub(
            r"(\{(?:pix_copia_e_cola|chave_pix)\})\s+(?=[A-ZÀ-Ú])",
            r"\1.\n", text,
        )
        sentences = re.findall(r"[^.!?\n]+[.!?]\s*|[^.!?\n]+$", text)
        kept = []
        for sentence in sentences:
            placeholders = [
                key for key in ("pix_copia_e_cola", "chave_pix")
                if _empty(key) and ("{" + key + "}") in sentence
            ]
            if not placeholders:
                kept.append(sentence)
                continue
            # Remove só a oração do Pix; o resto da frase fica
            # ("Oi {nome}, pague na chave {chave_pix}." -> "Oi {nome}.").
            clauses = re.split(r",\s+", sentence.strip())
            rest = [
                clause for clause in clauses
                if not any(("{" + key + "}") in clause for key in placeholders)
            ]
            # Fragmento de introdução sem o Pix ("Para pagar pelo Pix")
            # não se sustenta sozinho: a frase inteira sai.
            if rest and re.search(
                r"(pelo Pix|na chave|use o código|para pagar|para regularizar|"
                r"para quitar)\.?$",
                ", ".join(rest).strip(),
                re.IGNORECASE,
            ):
                rest = []
            if rest:
                joined = ", ".join(rest).strip()
                if not re.search(r"[.!?]$", joined):
                    joined += "."
                kept.append(joined[:1].upper() + joined[1:] + " ")
        text = "".join(kept).replace("\n", " ").strip()

    if _empty("loja"):
        text = re.sub(r"Aqui é da \{loja\}\s*[.!?]\s*", "", text)
        text = re.sub(r"\s*—\s*\{loja\}\s*$", "", text)

    def replace(match):
        key = match.group(1)
        if key in TEMPLATE_VARIABLES:
            return str(variables.get(key, "") or "")
        return match.group(0)

    rendered = re.sub(r"\{([a-z_]+)\}", replace, text)

    # 2) Limpezas de variáveis vazias restantes.
    rendered = re.sub(r"Olá,\s*!", "Olá!", rendered)
    rendered = re.sub(r"\bda\s*([.!?])", r"\1", rendered)          # "Aqui é da ."
    rendered = re.sub(r"\bda\s+—", "—", rendered)
    rendered = re.sub(r"parcela\s*/\s*,?\s*", "", rendered)        # "parcela /, "
    rendered = re.sub(r"parcela\s+(\d+)\s*/\s*,", r"parcela \1,", rendered)
    rendered = re.sub(r"\(há\s+dias\)\s*", "", rendered)           # "(há  dias)"
    rendered = re.sub(r"\s+—\s*$", "", rendered)                     # assinatura vazia
    rendered = re.sub(r"[ \t]{2,}", " ", rendered)
    rendered = re.sub(r"\s+([,.!?])", r"\1", rendered)
    return rendered.strip()


def build_variables(*, client_name, shop_name, amount, due_date,
                    installment_number, total_installments, overdue_days=0,
                    remaining_balance=0, pix_key="", pix_payload=""):
    return {
        "nome": str(client_name or "").strip(),
        "loja": str(shop_name or "").strip(),
        "valor": format_money(amount, "BRL"),
        "vencimento": format_date_br(due_date),
        "parcela_atual": str(installment_number or ""),
        "total_parcelas": str(total_installments or ""),
        "dias_atraso": str(int(overdue_days or 0)),
        "saldo_restante": format_money(remaining_balance, "BRL"),
        "chave_pix": str(pix_key or "").strip(),
        "pix_copia_e_cola": str(pix_payload or "").strip(),
    }


# ── Pix copia-e-cola (BR Code / EMV) ─────────────────────────────────

def _emv(field_id, value):
    value = str(value)
    return f"{field_id}{len(value):02d}{value}"


def _normalize_pix_text(value, max_length):
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = re.sub(r"[^A-Za-z0-9 ]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip().upper()
    return text[:max_length]


def sanitize_txid(value):
    """txid do Pix: até 25 caracteres alfanuméricos."""
    txid = re.sub(r"[^A-Za-z0-9]+", "", str(value or ""))
    return txid[:25] or "***"


def crc16_ccitt(payload):
    """CRC16-CCITT (0xFFFF) usado no BR Code."""
    crc = 0xFFFF
    for byte in payload.encode("utf-8"):
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) & 0xFFFF if crc & 0x8000 else (crc << 1) & 0xFFFF
    return f"{crc:04X}"


def build_pix_payload(*, pix_key, receiver_name, city, amount, txid,
                      description=""):
    """Gera o payload Pix copia-e-cola com valor exato.

    Levanta ValueError com mensagem em pt-BR quando falta configuração.
    """
    key = str(pix_key or "").strip()
    if not key:
        raise ValueError(
            "Chave Pix não configurada. Cadastre a chave Pix da loja em "
            "Configurações > WhatsApp e Pix."
        )
    name = _normalize_pix_text(receiver_name, 25)
    if not name:
        raise ValueError(
            "Nome do recebedor Pix não configurado. Cadastre em "
            "Configurações > WhatsApp e Pix."
        )
    city_norm = _normalize_pix_text(city, 15) or "BRASIL"
    value = Decimal(str(amount or 0)).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    if value <= 0:
        raise ValueError("Valor da parcela inválido para gerar o Pix.")

    merchant_account = _emv("00", "br.gov.bcb.pix") + _emv("01", key)
    if description:
        merchant_account += _emv("02", _normalize_pix_text(description, 40))

    payload = (
        _emv("00", "01")                      # formato do payload
        + _emv("26", merchant_account)        # conta do recebedor (Pix)
        + _emv("52", "0000")                  # categoria do comerciante
        + _emv("53", "986")                   # moeda: BRL
        + _emv("54", f"{value:.2f}")          # valor exato
        + _emv("58", "BR")                    # país
        + _emv("59", name)                    # nome do recebedor
        + _emv("60", city_norm)               # cidade do recebedor
        + _emv("62", _emv("05", sanitize_txid(txid)))  # txid
        + "6304"                              # CRC16 (preenchido abaixo)
    )
    return payload + crc16_ccitt(payload)


def pix_txid_for(loan_id, schedule_id):
    return sanitize_txid(f"PC{int(loan_id)}P{int(schedule_id)}")


# ── Telefone / wa.me ─────────────────────────────────────────────────

# DDDs brasileiros válidos (Anatel).
VALID_DDDS = frozenset(
    "11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 "
    "41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 "
    "71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split()
)


def validate_phone_br(raw):
    """Valida/normaliza telefone brasileiro para wa.me.

    Retorna (normalizado, erro): normalizado só dígitos com DDI 55
    ('' quando inválido) e erro em pt-BR ('' quando válido).
    Aceita com/sem DDI 55, com/sem 0 de tronco, máscara livre.
    Celular: DDD + 9 dígitos começando com 9. Fixo: DDD + 8 dígitos
    começando com 2-5 (aceito, mas WhatsApp costuma ser celular).
    """
    digits = re.sub(r"\D+", "", str(raw or ""))
    if not digits:
        return "", "Telefone não cadastrado."
    if digits.startswith("55") and len(digits) in (12, 13):
        digits = digits[2:]
    elif digits.startswith("0"):
        digits = digits.lstrip("0")
        if digits.startswith("55") and len(digits) in (12, 13):
            digits = digits[2:]
    if len(digits) not in (10, 11):
        return "", (
            "Telefone fora do formato brasileiro (esperado DDD + número, "
            f"ex.: (85) 99999-0000). Confira o cadastro: {raw}"
        )
    ddd, number = digits[:2], digits[2:]
    if ddd not in VALID_DDDS:
        return "", f"DDD {ddd} não é um DDD brasileiro válido. Confira o cadastro: {raw}"
    if len(number) == 9 and not number.startswith("9"):
        return "", f"Celular brasileiro tem 9 dígitos começando com 9. Confira o cadastro: {raw}"
    if len(number) == 8 and number[0] not in "2345":
        return "", (
            "Número de 8 dígitos deve ser fixo (começa com 2 a 5); "
            f"celular tem 9 dígitos começando com 9. Confira o cadastro: {raw}"
        )
    return "55" + digits, ""


def normalize_phone_br(raw):
    """Telefone normalizado para wa.me ('' quando inválido)."""
    return validate_phone_br(raw)[0]


def whatsapp_link(phone_raw, message):
    """Link wa.me com mensagem preenchida; sem telefone válido, link de compartilhar."""
    phone = normalize_phone_br(phone_raw)
    text = quote(str(message or ""))
    if phone:
        return f"https://wa.me/{phone}?text={text}"
    return f"https://wa.me/?text={text}"


def _as_date(value):
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return datetime.strptime(str(value)[:10], "%Y-%m-%d").date()
