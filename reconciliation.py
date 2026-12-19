"""Conciliação bancária por importação (Fase 1) — Prazo Certo.

Motor com fonte plugável: hoje a fonte é o extrato OFX/CSV exportado pelo
banco da loja; amanhã pode ser Open Finance (revendedor/Pluggy) ou webhook
de PSP, sem trocar o casamento com as parcelas.

Regras de ouro (estudo de 16/12/2026):
- Ingestão idempotente: reimportar o mesmo extrato nunca duplica.
- Nenhuma baixa acontece sozinha: o motor só sugere, a loja confirma.
- O que não casa cai na fila de revisão, nunca some.
- Casamento por txid (quando o extrato devolve), valor exato, nome do
  pagador e janela de data — nessa ordem de força.
"""

from __future__ import annotations

import csv
import hashlib
import io
import re
import unicodedata
from datetime import date, datetime, timedelta

# ── Normalização ─────────────────────────────────────────────────────────

_STOP_TOKENS = {
    "pix", "recebido", "recebida", "transferencia", "ted", "doc", "deposito",
    "pagamento", "pagto", "credito", "debito", "banco", "conta", "agencia",
    "da", "de", "do", "das", "dos", "e", "ltda", "me", "eireli", "sa",
}


def normalize_text(value) -> str:
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = re.sub(r"[^A-Za-z0-9]+", " ", text).strip().lower()
    return re.sub(r"\s+", " ", text)


def name_tokens(value) -> list:
    return [t for t in normalize_text(value).split() if t not in _STOP_TOKENS and len(t) > 1]


def extract_txid(*texts) -> str:
    """Txid da Fase 0: PC{contrato}P{parcela} (schedule_id)."""
    for text in texts:
        match = re.search(r"\bPC(\d+)P(\d+)\b", str(text or ""), re.IGNORECASE)
        if match:
            return f"PC{int(match.group(1))}P{int(match.group(2))}"
    return ""


def parse_txid(txid):
    match = re.fullmatch(r"PC(\d+)P(\d+)", str(txid or ""), re.IGNORECASE)
    if not match:
        return None
    return int(match.group(1)), int(match.group(2))


# ── Valores e datas ──────────────────────────────────────────────────────

def parse_amount(value):
    """Aceita 1.234,56 / 1,234.56 / -265.00 / (265,00) / R$ 265,00 / 265,00 C."""
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return round(float(value), 2)
    text = str(value).strip()
    if not text:
        return None
    negative = False
    if text.startswith("(") and text.endswith(")"):
        negative = True
        text = text[1:-1]
    text = re.sub(r"(?i)\bR\$|\bBRL\b", "", text).strip()
    suffix = re.search(r"(?i)\s*([CD])$", text)
    if suffix:
        if suffix.group(1).upper() == "D":
            negative = True
        text = text[: suffix.start()].strip()
    text = text.replace(" ", "").replace("+", "")
    if text.startswith("-"):
        negative = True
        text = text[1:]
    if not re.fullmatch(r"[\d.,]+", text or ""):
        return None
    if "," in text and "." in text:
        # O último separador é o decimal: 1.234,56 (pt-BR) ou 1,234.56 (en).
        if text.rfind(",") > text.rfind("."):
            text = text.replace(".", "").replace(",", ".")
        else:
            text = text.replace(",", "")
    elif "," in text:
        parts = text.split(",")
        if len(parts[-1]) == 2 or len(parts) > 2:
            text = text.replace(".", "").replace(",", ".")
        else:
            text = text.replace(",", ".")
    elif text.count(".") > 1:
        text = text.replace(".", "")
    try:
        amount = round(float(text), 2)
    except ValueError:
        return None
    return -amount if negative else amount


_DATE_FORMATS = (
    "%Y-%m-%d", "%Y/%m/%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y",
    "%d/%m/%y", "%Y%m%d", "%d%m%Y",
)


def parse_date(value):
    """Datas pt-BR primeiro (dd/mm/aaaa); ISO e OFX também. Retorna date|None."""
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    if isinstance(value, datetime):
        return value.date()
    text = str(value or "").strip()
    if not text:
        return None
    # OFX: 20261216120000[-3:BRT] / 20261216
    match = re.match(r"^(\d{4})(\d{2})(\d{2})(\d{6})?", text)
    if match and len(text) >= 8 and text[:8].isdigit():
        try:
            return date(int(match.group(1)), int(match.group(2)), int(match.group(3)))
        except ValueError:
            return None
    text = text.split("T")[0].split(" ")[0].strip()
    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            continue
    # mm/dd/yyyy só quando dd/mm é impossível (ex.: 12/25/2026).
    match = re.fullmatch(r"(\d{1,2})/(\d{1,2})/(\d{4})", text)
    if match:
        try:
            return date(int(match.group(3)), int(match.group(1)), int(match.group(2)))
        except ValueError:
            return None
    return None


def to_cents(amount) -> int:
    return int(round(float(amount or 0) * 100))


# ── Decodificação do arquivo ─────────────────────────────────────────────

def decode_statement_bytes(raw: bytes) -> str:
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return raw.decode(encoding)
        except (UnicodeDecodeError, LookupError):
            continue
    return raw.decode("latin-1", errors="replace")


def detect_format(filename: str, text: str) -> str:
    name = str(filename or "").lower()
    head = text[:4000].upper()
    if name.endswith(".ofx") or "OFXHEADER" in head or "<OFX" in head or "<STMTTRN>" in head:
        return "ofx"
    return "csv"


# ── OFX ──────────────────────────────────────────────────────────────────

def _ofx_field(block: str, tag: str) -> str:
    match = re.search(
        rf"<{tag}>\s*([^<\r\n]+)", block, re.IGNORECASE
    )
    return match.group(1).strip() if match else ""


def parse_ofx(text: str) -> list:
    """Lê STMTTRN de OFX SGML (1.x) e XML (2.x)."""
    blocks = re.split(r"<STMTTRN>", text, flags=re.IGNORECASE)[1:]
    transactions = []
    for block in blocks:
        block = re.split(r"</STMTTRN>|<STMTTRN>", block, flags=re.IGNORECASE)[0]
        amount = parse_amount(_ofx_field(block, "TRNAMT"))
        posted = parse_date(_ofx_field(block, "DTPOSTED") or _ofx_field(block, "DTUSER"))
        if amount is None or posted is None:
            continue
        name = _ofx_field(block, "NAME") or _ofx_field(block, "PAYEE")
        memo = _ofx_field(block, "MEMO")
        ref = _ofx_field(block, "REFNUM") or _ofx_field(block, "CHECKNUM")
        description = " — ".join(p for p in [memo, name] if p) or _ofx_field(block, "TRNTYPE")
        transactions.append({
            "posted_date": posted.isoformat(),
            "amount": amount,
            "description": description.strip(),
            "payer_name": name.strip(),
            "external_id": _ofx_field(block, "FITID").strip(),
            "txid": extract_txid(memo, name, ref),
            "raw_type": _ofx_field(block, "TRNTYPE").strip().upper(),
        })
    if not transactions:
        raise ValueError(
            "Nenhuma transação encontrada no arquivo OFX. "
            "Confira se é o extrato exportado pelo banco (formato OFX)."
        )
    return transactions


# ── CSV ──────────────────────────────────────────────────────────────────

_COLUMN_SYNONYMS = {
    "date": ("data", "date", "data lancamento", "data do lancamento",
             "data movimento", "data movimentacao", "lancamento data",
             "dtposted", "posted date", "data transacao", "data operacao"),
    "description": ("descricao", "description", "historico", "memo",
                    "detalhe", "detalhes", "lancamento", "transacao",
                    "descricao lancamento", "observacao", "title"),
    "amount": ("valor", "amount", "valor r", "valor rs", "montante",
               "valor transacao", "valor lancamento", "trnamt"),
    "credit": ("credito", "credit", "entrada", "entradas", "valor credito",
               "creditos", "recebido"),
    "debit": ("debito", "debit", "saida", "saidas", "valor debito",
              "debitos", "pago"),
    "payer": ("pagador", "nome", "name", "favorecido", "remetente",
              "contraparte", "nome pagador", "origem", "cliente"),
    "external_id": ("id", "identificador", "fitid", "id transacao",
                    "numero documento", "documento", "nsu", "autenticacao",
                    "id lancamento", "codigo"),
    "type": ("tipo", "type", "natureza", "d c", "dc", "tipo lancamento"),
}


def _sniff_delimiter(sample: str) -> str:
    try:
        dialect = csv.Sniffer().sniff(sample[:4096], delimiters=";,\t|")
        return dialect.delimiter
    except csv.Error:
        first = sample.splitlines()[0] if sample.splitlines() else ""
        counts = {d: first.count(d) for d in ";\t|,"}
        return max(counts, key=counts.get) if max(counts.values()) else ";"


def read_csv_rows(text: str):
    delimiter = _sniff_delimiter(text)
    reader = csv.reader(io.StringIO(text), delimiter=delimiter)
    rows = [[(cell or "").strip() for cell in row] for row in reader]
    rows = [row for row in rows if any(row)]
    return delimiter, rows


def detect_csv_mapping(header: list) -> dict:
    normalized = [normalize_text(cell) for cell in header]
    mapping = {}
    for field, synonyms in _COLUMN_SYNONYMS.items():
        for index, cell in enumerate(normalized):
            if cell in synonyms or any(
                cell == syn or cell.startswith(syn + " ") for syn in synonyms
            ):
                if index not in mapping.values():
                    mapping[field] = index
                break
    return mapping


def _looks_like_header(row: list) -> bool:
    mapping = detect_csv_mapping(row)
    return "date" in mapping and ("amount" in mapping or "credit" in mapping)


def parse_csv(text: str, mapping: dict | None = None) -> tuple:
    """Retorna (transações, info) — info traz colunas e mapeamento usado."""
    delimiter, rows = read_csv_rows(text)
    if not rows:
        raise ValueError("O arquivo CSV está vazio.")
    header = None
    data_rows = rows
    # Bancos costumam pôr linhas de título antes do cabeçalho.
    for index, row in enumerate(rows[:10]):
        if _looks_like_header(row):
            header = row
            data_rows = rows[index + 1:]
            break
    if header is None:
        header = [f"Coluna {i + 1}" for i in range(max(len(r) for r in rows))]
    detected = detect_csv_mapping(header)
    used = dict(detected)
    if mapping:
        for field, index in mapping.items():
            if index is None or index == "" or int(index) < 0:
                used.pop(field, None)
            else:
                used[field] = int(index)
    info = {
        "delimiter": delimiter,
        "columns": header,
        "detected_mapping": detected,
        "mapping": used,
        "needs_mapping": "date" not in used or (
            "amount" not in used and "credit" not in used
        ),
        "sample_rows": data_rows[:5],
        "total_rows": len(data_rows),
    }
    if info["needs_mapping"]:
        return [], info

    def cell(row, field):
        index = used.get(field)
        if index is None or index >= len(row):
            return ""
        return row[index]

    transactions = []
    skipped = 0
    for row in data_rows:
        posted = parse_date(cell(row, "date"))
        amount = None
        if "amount" in used:
            amount = parse_amount(cell(row, "amount"))
        if amount is None and ("credit" in used or "debit" in used):
            credit = parse_amount(cell(row, "credit")) or 0
            debit = parse_amount(cell(row, "debit")) or 0
            amount = round(abs(credit) - abs(debit), 2) if (credit or debit) else None
        if amount is not None and "type" in used:
            kind = normalize_text(cell(row, "type"))
            if kind in ("d", "debito", "saida", "debit") and amount > 0:
                amount = -amount
            elif kind in ("c", "credito", "entrada", "credit") and amount < 0:
                amount = abs(amount)
        if posted is None or amount is None or amount == 0:
            skipped += 1
            continue
        description = cell(row, "description")
        payer = cell(row, "payer")
        if payer and normalize_text(payer) not in normalize_text(description):
            description = " — ".join(p for p in [description, payer] if p)
        transactions.append({
            "posted_date": posted.isoformat(),
            "amount": amount,
            "description": description.strip(),
            "payer_name": payer.strip(),
            "external_id": cell(row, "external_id").strip(),
            "txid": extract_txid(description, payer, cell(row, "external_id")),
            "raw_type": cell(row, "type").strip().upper(),
        })
    info["skipped_rows"] = skipped
    if not transactions:
        raise ValueError(
            "Nenhuma linha válida no CSV com o mapeamento atual. "
            "Confira as colunas de data e valor."
        )
    return transactions, info


def parse_statement(filename: str, raw: bytes, mapping: dict | None = None) -> tuple:
    """Ponto único da fonte 'importação'. Retorna (formato, transações, info)."""
    text = decode_statement_bytes(raw)
    fmt = detect_format(filename, text)
    if fmt == "ofx":
        transactions = parse_ofx(text)
        return fmt, transactions, {"columns": [], "mapping": {}, "needs_mapping": False,
                                   "sample_rows": [], "total_rows": len(transactions)}
    transactions, info = parse_csv(text, mapping=mapping)
    return fmt, transactions, info


# ── Deduplicação ─────────────────────────────────────────────────────────

def dedup_keys(transactions: list) -> list:
    """Chave estável por transação; reimportar o mesmo arquivo não duplica.

    Com id do banco (FITID/identificador), a chave usa id+data+valor.
    Sem id, usa hash do conteúdo + ocorrência dentro do arquivo, para dois
    Pix idênticos no mesmo extrato continuarem sendo dois créditos — ao
    custo de um extrato parcial sobreposto poder duplicar um deles.
    """
    seen = {}
    keys = []
    for tx in transactions:
        cents = to_cents(tx["amount"])
        if tx.get("external_id"):
            base = f"id|{tx['external_id']}|{tx['posted_date']}|{cents}"
            keys.append(hashlib.sha256(base.encode()).hexdigest())
        else:
            base = "|".join([
                tx["posted_date"], str(cents),
                normalize_text(tx.get("description")),
                normalize_text(tx.get("payer_name")),
            ])
            occurrence = seen.get(base, 0)
            seen[base] = occurrence + 1
            keys.append(hashlib.sha256(f"{base}|{occurrence}".encode()).hexdigest())
    return keys


# ── Casamento crédito × parcela ──────────────────────────────────────────

CONFIDENCE_LABELS = {
    "exato": "Casamento exato",
    "provavel": "Provável",
    "manual": "Revisar manualmente",
}


def _name_score(client_name: str, payer_name: str, description: str):
    client_tokens = name_tokens(client_name)
    if not client_tokens:
        return 0, ""
    haystack = set(name_tokens(f"{payer_name} {description}"))
    if not haystack:
        return 0, ""
    matched = [t for t in client_tokens if t in haystack]
    if len(matched) == len(client_tokens) and len(client_tokens) >= 2:
        return 35, "nome do pagador confere com o cliente"
    if len(matched) >= 2:
        return 30, "nome e sobrenome do pagador conferem"
    if matched and matched[0] == client_tokens[0] and len(client_tokens) == 1:
        return 20, "nome do pagador confere"
    if matched:
        return 10, "primeiro nome do pagador confere"
    return 0, ""


def score_candidate(tx: dict, installment: dict):
    """Pontua um crédito contra uma parcela em aberto. (score, motivos)"""
    reasons = []
    score = 0
    cents = to_cents(tx["amount"])
    outstanding_cents = to_cents(installment["outstanding"])
    txid_parts = parse_txid(tx.get("txid"))
    txid_match = bool(txid_parts) and txid_parts[1] == int(installment["schedule_id"])
    if txid_match:
        score += 60
        reasons.append("txid do Pix aponta para esta parcela")
    if cents == outstanding_cents:
        score += 50
        reasons.append("valor exato do saldo da parcela")
    elif 0 < cents < outstanding_cents:
        score += 12
        reasons.append("valor menor que o saldo (pagamento parcial?)")
    elif cents > outstanding_cents and to_cents(installment.get("total_due") or 0) == cents:
        score += 25
        reasons.append("valor igual ao total da parcela")
    name_points, name_reason = _name_score(
        installment.get("client_name", ""), tx.get("payer_name", ""),
        tx.get("description", ""),
    )
    score += name_points
    if name_reason:
        reasons.append(name_reason)
    tx_date = parse_date(tx["posted_date"])
    due_date = parse_date(installment["due_date"])
    if tx_date and due_date:
        diff = (tx_date - due_date).days
        if -3 <= diff <= 10:
            score += 15
            reasons.append("data perto do vencimento")
        elif -10 <= diff <= 45:
            score += 8
            reasons.append("data dentro da janela do vencimento")
        elif diff < -15 and not txid_match:
            score -= 25
            reasons.append("crédito muito antes do vencimento")
        elif diff > 90:
            score += 2
            reasons.append("parcela antiga em aberto")
    return score, reasons


def match_transaction(tx: dict, installments: list) -> list:
    """Candidatas ordenadas com nível de confiança. Nunca decide sozinho."""
    scored = []
    for installment in installments:
        score, reasons = score_candidate(tx, installment)
        if score >= 40:
            scored.append({**installment, "score": score, "reasons": reasons})
    scored.sort(key=lambda item: (-item["score"], item["due_date"]))
    if not scored:
        return []
    top = scored[0]
    ambiguous = len(scored) > 1 and top["score"] - scored[1]["score"] <= 5
    cents = to_cents(tx["amount"])
    exact_amount = cents == to_cents(top["outstanding"])
    txid_parts = parse_txid(tx.get("txid"))
    txid_match = bool(txid_parts) and txid_parts[1] == int(top["schedule_id"])
    if ambiguous:
        level = "manual"
        top["reasons"] = top["reasons"] + ["mais de uma parcela parecida — confira"]
    elif (txid_match and exact_amount) or (top["score"] >= 95 and exact_amount):
        level = "exato"
    elif top["score"] >= 60:
        level = "provavel"
    else:
        level = "manual"
    for index, item in enumerate(scored):
        item["confidence"] = level if index == 0 else "manual"
        item["ambiguous"] = ambiguous
    return scored[:5]


# ── Extrato de exemplo (demonstração) ────────────────────────────────────

def build_sample_statement(installments: list, fmt: str = "ofx",
                           today: date | None = None) -> tuple:
    """Extrato fictício casando com parcelas em aberto (só p/ demonstração).

    Inclui de propósito um crédito sem parcela e um débito, para a fila de
    revisão aparecer. Retorna (nome do arquivo, conteúdo texto).
    """
    today = today or date.today()
    chosen = installments[:4]
    if not chosen:
        raise ValueError("Nenhuma parcela em aberto para montar o extrato de exemplo.")
    entries = []
    for index, item in enumerate(chosen):
        due = parse_date(item["due_date"]) or today
        posted = min(max(due, today - timedelta(days=2)), today)
        entries.append({
            "posted_date": posted.isoformat(),
            "amount": round(float(item["outstanding"]), 2),
            "description": (
                f"PIX RECEBIDO {item['client_name'].upper()} "
                f"PC{item['loan_id']}P{item['schedule_id']}"
                if index == 0 else
                f"PIX RECEBIDO {item['client_name'].upper()}"
            ),
            "payer_name": item["client_name"],
            "external_id": f"EXEMPLO{index + 1:04d}",
        })
    entries.append({
        "posted_date": today.isoformat(), "amount": 150.00,
        "description": "PIX RECEBIDO PESSOA SEM CADASTRO",
        "payer_name": "Pessoa Sem Cadastro", "external_id": "EXEMPLO9001",
    })
    entries.append({
        "posted_date": today.isoformat(), "amount": -89.90,
        "description": "TARIFA PACOTE DE SERVICOS",
        "payer_name": "", "external_id": "EXEMPLO9002",
    })
    stamp = today.strftime("%Y%m%d")
    if fmt == "csv":
        lines = ["Data;Descrição;Valor;Pagador;Identificador"]
        for entry in entries:
            d = parse_date(entry["posted_date"])
            amount = f"{entry['amount']:.2f}".replace(".", ",")
            lines.append(
                f"{d.strftime('%d/%m/%Y')};{entry['description']};{amount};"
                f"{entry['payer_name']};{entry['external_id']}"
            )
        return f"extrato-exemplo-prazo-certo-{stamp}.csv", "\n".join(lines) + "\n"
    blocks = []
    for entry in entries:
        d = parse_date(entry["posted_date"])
        kind = "CREDIT" if entry["amount"] > 0 else "DEBIT"
        blocks.append(
            "<STMTTRN>\n"
            f"<TRNTYPE>{kind}\n"
            f"<DTPOSTED>{d.strftime('%Y%m%d')}120000[-3:BRT]\n"
            f"<TRNAMT>{entry['amount']:.2f}\n"
            f"<FITID>{entry['external_id']}\n"
            f"<NAME>{entry['payer_name']}\n"
            f"<MEMO>{entry['description']}\n"
            "</STMTTRN>"
        )
    content = (
        "OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nSECURITY:NONE\n"
        "ENCODING:USASCII\nCHARSET:1252\nCOMPRESSION:NONE\n"
        "OLDFILEUID:NONE\nNEWFILEUID:NONE\n\n"
        "<OFX>\n<BANKMSGSRSV1>\n<STMTTRNRS>\n<TRNUID>EXEMPLO\n"
        "<STATUS>\n<CODE>0\n<SEVERITY>INFO\n</STATUS>\n<STMTRS>\n"
        "<CURDEF>BRL\n<BANKACCTFROM>\n<BANKID>000\n<ACCTID>EXEMPLO\n"
        "<ACCTTYPE>CHECKING\n</BANKACCTFROM>\n<BANKTRANLIST>\n"
        f"<DTSTART>{stamp}000000[-3:BRT]\n<DTEND>{stamp}235959[-3:BRT]\n"
        + "\n".join(blocks)
        + "\n</BANKTRANLIST>\n</STMTRS>\n</STMTTRNRS>\n</BANKMSGSRSV1>\n</OFX>\n"
    )
    return f"extrato-exemplo-prazo-certo-{stamp}.ofx", content
