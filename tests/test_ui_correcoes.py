"""Correções visuais da Fase 0: percentual pt-BR e fila agrupada (JS via Node)."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def run_node(script):
    node = shutil.which("node")
    if not node:
        pytest.skip("node não disponível")
    result = subprocess.run(
        [node, "-e", script], capture_output=True, text=True, cwd=ROOT, timeout=30
    )
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout.strip().splitlines()[-1])


def test_format_percent_pt_br_and_phone():
    out = run_node(r"""
        global.document = { addEventListener() {}, getElementById: () => null };
        global.App = { currencyCode: 'BRL' };
        const fs = require('fs');
        (0, eval)(fs.readFileSync('web/components.js', 'utf8') + ';global.UI = UI;');
        console.log(JSON.stringify({
            p1: UI.formatPercent(6.9), p2: UI.formatPercent(5, 2),
            p3: UI.formatPercent(25.04, 1), p4: UI.formatPercent(155.52),
            f1: UI.formatPhone('+55 85 99999-0000'),
            f2: UI.formatPhone('85999990000'),
            f3: UI.formatPhone('(85) 3232-1010'),
        }));
    """)
    assert out == {
        "p1": "6,90%", "p2": "5,00%", "p3": "25,0%", "p4": "155,52%",
        "f1": "(85) 99999-0000", "f2": "(85) 99999-0000",
        "f3": "(85) 3232-1010",
    }


def test_queue_groups_by_client_keeps_installment_actions():
    out = run_node(r"""
        global.document = { addEventListener() {}, getElementById: () => null };
        global.App = { currencyCode: 'BRL' };
        const fs = require('fs');
        (0, eval)(fs.readFileSync('web/components.js', 'utf8') + ';global.UI = UI;');
        (0, eval)(fs.readFileSync('web/collection_whatsapp.js', 'utf8') + ';global.WhatsAppCollection = WhatsAppCollection;');
        const item = (id, client, name, amount, blocked='') => ({
            schedule_id: id, client_id: client, client_name: name,
            installment_number: id, due_date: '2026-12-01', days_overdue: 15,
            situation_label: 'Atrasado', amount, blocked_reason: blocked,
        });
        const html = WhatsAppCollection.queueGroups([
            item(1, 7, 'Conchita Flores', 100), item(2, 7, 'Conchita Flores', 100),
            item(3, 7, 'Conchita Flores', 100, 'Etapa já enviada hoje.'),
            item(4, 8, 'Miguel Torres', 250),
        ]);
        console.log(JSON.stringify({
            conchitaCards: (html.match(/Conchita Flores/g) || []).length,
            cobrarButtons: (html.match(/Cobrar\s*<\/button>/g) || []).length,
            disabled: (html.match(/disabled/g) || []).length,
            totalConchita: html.includes('200,00'),
            parcelas: html.includes('3 parcela(s) na fila'),
        }));
    """)
    assert out["conchitaCards"] == 1          # um card por cliente
    assert out["cobrarButtons"] == 4          # ação por parcela preservada
    assert out["disabled"] == 1               # trava por etapa/parcela
    assert out["totalConchita"] is True       # total só das pendentes
    assert out["parcelas"] is True
