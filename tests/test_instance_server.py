"""HTTP instance: one volume, one SQLite, pywebview.api over POST /__api__."""

from __future__ import annotations

import importlib
import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROJECT_MODULES = [
    "app_config",
    "currency_utils",
    "api",
    "backup",
    "database",
    "demo_generator",
    "excel_export",
    "loan_engine",
    "logger",
    "pdf_generator",
    "instance_server",
]


def _reload_server(data_dir, monkeypatch):
    monkeypatch.setenv("PH_LENDING_DATA_DIR", str(data_dir))
    monkeypatch.delenv("PH_LENDING_DEMO_ONLY", raising=False)
    for name in PROJECT_MODULES:
        sys.modules.pop(name, None)
    return importlib.import_module("instance_server")


def _start_in_process(handler, bind="127.0.0.1"):
    import socketserver

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer((bind, 0), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd


def _http_json(url, payload=None, timeout=5):
    data = None
    headers = {}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, data=data, headers=headers)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        body = response.read().decode("utf-8")
        return response.status, json.loads(body)


def _http_text(url, timeout=5):
    with urllib.request.urlopen(url, timeout=timeout) as response:
        return response.status, response.read().decode("utf-8")


def test_polyfill_keeps_pywebview_api_name():
    instance_server = importlib.import_module("instance_server")
    assert "window.pywebview" in instance_server.POLYFILL
    assert "fetch('/__api__'" in instance_server.POLYFILL
    assert "pywebviewready" in instance_server.POLYFILL


def test_health_index_and_api_use_one_volume(tmp_path, monkeypatch):
    volume = tmp_path / "loja-a"
    instance_server = _reload_server(volume, monkeypatch)
    api = importlib.import_module("api").Api()
    handler = instance_server.make_handler(api, instance_server.WEB_DIR)
    httpd = _start_in_process(handler)
    try:
        port = httpd.server_address[1]
        base = "http://127.0.0.1:%s" % port

        status, health = _http_json(base + "/healthz")
        assert status == 200
        assert health == {"ok": True}

        status, html = _http_text(base + "/index.html")
        assert status == 200
        assert "window.pywebview" in html
        assert "fetch('/__api__'" in html

        status, auth = _http_json(
            base + "/__api__",
            {"method": "get_startup_auth_state", "args": []},
        )
        assert status == 200
        assert auth["success"] is True

        status, created = _http_json(
            base + "/__api__",
            {
                "method": "create_client",
                "args": [
                    {
                        "first_name": "Ana",
                        "last_name": "Souza",
                        "contact": "11987654321",
                        "rating": 3,
                    }
                ],
            },
        )
        assert status == 200
        assert str(created).startswith("PC-")
        db_files = list(volume.glob("*.db"))
        assert db_files
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_private_api_names_stay_closed(tmp_path, monkeypatch):
    volume = tmp_path / "loja-a"
    instance_server = _reload_server(volume, monkeypatch)
    api = importlib.import_module("api").Api()
    handler = instance_server.make_handler(api, instance_server.WEB_DIR)
    httpd = _start_in_process(handler)
    try:
        port = httpd.server_address[1]
        status, body = _http_json(
            "http://127.0.0.1:%s/__api__" % port,
            {"method": "_read_startup_security", "args": []},
        )
        assert status == 200
        assert body["success"] is False
        assert "Private" in body["error"]
    finally:
        httpd.shutdown()
        httpd.server_close()


def _free_port():
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    return port


def _wait_health(url, timeout=20):
    deadline = time.time() + timeout
    last_error = None
    while time.time() < deadline:
        try:
            status, body = _http_json(url, timeout=1)
            if status == 200 and body.get("ok") is True:
                return
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            last_error = exc
        time.sleep(0.2)
    raise AssertionError("Instance did not become ready: %s" % last_error)


def _start_subprocess(volume, port):
    env = os.environ.copy()
    env.pop("PH_LENDING_DEMO_ONLY", None)
    env["PH_LENDING_DATA_DIR"] = str(volume)
    env["PH_LENDING_BIND"] = "127.0.0.1"
    env["PH_LENDING_PORT"] = str(port)
    process = subprocess.Popen(
        [
            sys.executable,
            str(ROOT / "instance_server.py"),
            "--bind",
            "127.0.0.1",
            "--port",
            str(port),
            "--data-dir",
            str(volume),
        ],
        cwd=str(ROOT),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    return process


def test_two_volumes_do_not_share_clients(tmp_path):
    volume_a = tmp_path / "loja-a"
    volume_b = tmp_path / "loja-b"
    volume_a.mkdir()
    volume_b.mkdir()
    port_a = _free_port()
    port_b = _free_port()
    proc_a = _start_subprocess(volume_a, port_a)
    proc_b = _start_subprocess(volume_b, port_b)
    try:
        _wait_health("http://127.0.0.1:%s/healthz" % port_a)
        _wait_health("http://127.0.0.1:%s/healthz" % port_b)

        status, client_id = _http_json(
            "http://127.0.0.1:%s/__api__" % port_a,
            {
                "method": "create_client",
                "args": [
                    {
                        "first_name": "Ana",
                        "last_name": "Souza",
                        "contact": "11987654321",
                        "rating": 3,
                    }
                ],
            },
        )
        assert status == 200
        assert str(client_id).startswith("PC-")

        status, clients_b = _http_json(
            "http://127.0.0.1:%s/__api__" % port_b,
            {"method": "get_all_clients_simple", "args": []},
        )
        assert status == 200
        assert clients_b == []

        status, clients_a = _http_json(
            "http://127.0.0.1:%s/__api__" % port_a,
            {"method": "get_all_clients_simple", "args": []},
        )
        assert status == 200
        assert any(row.get("id") == client_id for row in clients_a)
        assert list(volume_a.glob("*.db"))
        assert list(volume_b.glob("*.db"))
        a_names = {path.name for path in volume_a.glob("*.db")}
        b_names = {path.name for path in volume_b.glob("*.db")}
        for name in a_names:
            a_bytes = (volume_a / name).read_bytes()
            b_path = volume_b / name
            if b_path.is_file():
                assert a_bytes != b_path.read_bytes()
    finally:
        for process in (proc_a, proc_b):
            process.terminate()
            try:
                process.wait(timeout=8)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
